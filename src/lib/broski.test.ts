import { describe, expect, it } from "vitest";
import {
  donationSchema,
  canChangeDonationMethod,
  canRetryDonationCreation,
  canReplaceDonationSelection,
  buildBroskiPayload,
  matchesOrder,
  matchesBroskiEventStatus,
  normalizePhone,
  orderSchema,
  verifyBroskiSignature,
} from "./broski";

const base = {
  token: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  amount: 10,
  name: "Pessoa Teste",
  email: "teste@example.invalid",
  method: "multibanco",
};
const mbway = { ...base, method: "mbway", phone: "912345678" };
const pendingDonation = {
  token: base.token,
  amount: 100,
  method: donationSchema.parse(base).method,
  status: orderSchema.shape.status.parse("awaiting_payment"),
  voucher: null,
  createdAt: "2026-12-11T01:25:22Z",
  creationError: null,
};

describe("Donativos Broski", () => {
  it("permite mudar de 100 para 20 euros mantendo Multibanco, sem repetir a mesma seleção", () => {
    expect(canReplaceDonationSelection(pendingDonation, 20, "multibanco")).toBe(true);
    expect(canReplaceDonationSelection(pendingDonation, 100, "multibanco")).toBe(false);
  });
  it("permite trocar de Multibanco para MB WAY mantendo 100 euros", () => {
    expect(canReplaceDonationSelection(pendingDonation, 100, "mbway")).toBe(true);
  });
  it("não muda montante nem método de um pedido incerto ou pago", () => {
    expect(canReplaceDonationSelection({ ...pendingDonation, status: "creating" }, 35, "mbway")).toBe(false);
    expect(canReplaceDonationSelection({ ...pendingDonation, status: "paid" }, 50, "mbway")).toBe(false);
  });
  it("permite trocar MB WAY pendente ou referência Multibanco por outro método", () => {
    expect(canChangeDonationMethod("pending")).toBe(true);
    expect(canChangeDonationMethod("awaiting_payment")).toBe(true);
  });
  it("permite trocar de método depois de uma criação desfeita pela Broski", () => {
    expect(canChangeDonationMethod("creating", "payment_failed")).toBe(true);
  });
  it("não abandona pedidos em criação nem troca pagamentos já concluídos", () => {
    expect(canChangeDonationMethod("creating")).toBe(false);
    expect(canChangeDonationMethod("creating", "unknown")).toBe(false);
    expect(canChangeDonationMethod("paid")).toBe(false);
    expect(canChangeDonationMethod("refunded")).toBe(false);
    expect(canChangeDonationMethod("failed")).toBe(false);
    expect(canChangeDonationMethod("expired")).toBe(false);
  });
  it("permite repetir um pedido desfeito pela Broski sem repetir erros de dados", () => {
    expect(canRetryDonationCreation("payment_failed", 402)).toBe(true);
    expect(canRetryDonationCreation("rate_limited", 429)).toBe(true);
    expect(canRetryDonationCreation("mbway_not_active_for_phone", 402)).toBe(false);
    expect(canRetryDonationCreation("amount_above_limit", 400)).toBe(false);
    expect(canRetryDonationCreation("unknown", 500)).toBe(true);
  });
  it("envia 10 euros como 1000 cêntimos, EUR, e-mail e URL de checkout", () => {
    const payload = buildBroskiPayload(donationSchema.parse(base), "https://example.invalid/");
    expect(payload.amount).toBe(1000);
    expect(payload.currency).toBe("EUR");
    expect(payload.checkout_url).toBe("https://example.invalid/");
    expect(payload.customer.email).toBe("teste@example.invalid");
    expect(payload.external_reference).toBe("donativo-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    expect(payload).not.toHaveProperty("phone");
    expect(buildBroskiPayload(donationSchema.parse(mbway), "https://example.invalid/").phone).toBe(
      "+351912345678",
    );
  });
  it("bloqueia o envio publicitário por omissão e conserva uma autorização explícita", () => {
    expect(donationSchema.parse(base).tracking_allowed).toBe(false);
    expect(donationSchema.parse({ ...base, tracking_allowed: true }).tracking_allowed).toBe(true);
  });
  it("exige nome e e-mail, sem CPF, NIF ou morada", () => {
    expect(donationSchema.safeParse(base).success).toBe(true);
    expect(donationSchema.safeParse({ ...base, name: "" }).success).toBe(false);
    expect(donationSchema.safeParse({ ...base, email: "inválido" }).success).toBe(false);
    for (const extra of [{ cpf: "123" }, { nif: "123" }, { address: "Rua" }]) {
      expect(donationSchema.safeParse({ ...base, ...extra }).success).toBe(false);
    }
  });
  it("dispensa telemóvel no Multibanco e exige número português no MB WAY", () => {
    expect(donationSchema.safeParse(base).success).toBe(true);
    expect(donationSchema.safeParse({ ...base, phone: "912345678" }).success).toBe(false);
    expect(donationSchema.safeParse(mbway).success).toBe(true);
    expect(donationSchema.safeParse({ ...mbway, phone: "" }).success).toBe(false);
    expect(donationSchema.safeParse({ ...mbway, phone: "+5511999999999" }).success).toBe(false);
    expect(donationSchema.safeParse({ ...mbway, phone: "942345678" }).success).toBe(false);
    expect(normalizePhone("912 345 678")).toBe("+351912345678");
    expect(normalizePhone("+351 912 345 678")).toBe("+351912345678");
  });
  it("aplica os limites documentados de MB WAY", () => {
    expect(donationSchema.safeParse({ ...mbway, amount: 0.49 }).success).toBe(false);
    expect(donationSchema.safeParse({ ...mbway, amount: 0.5 }).success).toBe(true);
    expect(donationSchema.safeParse({ ...mbway, amount: 5000 }).success).toBe(true);
    expect(donationSchema.safeParse({ ...mbway, amount: 5000.01 }).success).toBe(false);
  });
  it("recusa frações de cêntimo e confirma 10 euros como 1000 cêntimos", () => {
    expect(donationSchema.safeParse({ ...base, amount: 10.555 }).success).toBe(false);
    const order = orderSchema.parse({
      id: "ord_test",
      amount: 1000,
      currency: "EUR",
      method: "mbway",
      status: "pending",
      external_reference: "donativo-test",
      livemode: true,
    });
    expect(matchesOrder(order, 1000, "mbway", "donativo-test")).toBe(true);
    expect(matchesOrder(order, 10, "mbway", "donativo-test")).toBe(false);
    expect(matchesOrder(order, 1000, "multibanco", "donativo-test")).toBe(false);
    expect(matchesOrder(order, 1000, "mbway", "outro-pedido")).toBe(false);
    expect(matchesOrder({ ...order, livemode: false }, 1000, "mbway", "donativo-test")).toBe(false);
    expect(order.status).toBe("pending");
  });
  it("preserva a entidade, referência, valor e validade devolvidos pela Broski", () => {
    const order = orderSchema.parse({
      id: "ord_mb",
      amount: 1000,
      currency: "EUR",
      method: "multibanco",
      status: "awaiting_payment",
      external_reference: "donativo-mb",
      livemode: true,
      multibanco: {
        entity: "11249",
        reference: "123 456 789",
        amount: 1000,
        expires_at: "2026-12-10T12:00:00Z",
      },
    });
    expect(order.multibanco?.entity).toBe("11249");
    expect(order.multibanco?.reference).toBe("123 456 789");
    expect(order.multibanco?.expires_at).toBe("2026-12-10T12:00:00Z");
    expect(matchesOrder(order, 1000, "multibanco", "donativo-mb")).toBe(true);
    expect(
      matchesOrder(
        {
          ...order,
          multibanco: {
            entity: "11249",
            reference: "123 456 789",
            amount: 10,
            expires_at: "2026-12-10T12:00:00Z",
          },
        },
        1000,
        "multibanco",
        "donativo-mb",
      ),
    ).toBe(false);
  });
  it("aceita estados pendentes, expirados e recusados sem os transformar em pagos", () => {
    for (const status of ["pending", "awaiting_payment", "expired", "failed"]) {
      expect(
        orderSchema.parse({
          id: "ord_test",
          amount: 1000,
          currency: "EUR",
          method: "mbway",
          status,
          external_reference: "test",
          livemode: true,
        }).status,
      ).toBe(status);
    }
  });
});

describe("Assinatura oficial Broski", () => {
  // Public, non-production test vector from https://docs.broski.pt/.
  const key = "whbroski_vetor_de_teste_nao_usar_em_producao";
  const body =
    '{"id":"evt_teste123","type":"order.paid","created":1750000000,"data":{"object":{"id":"ord_teste123","status":"paid"}}}';
  const header = "t=1750000000,v1=5fb448226598b14dea45ff94ee317c2c1edd464f87cd720b0d8673ea89731d4c";
  const now = 1_750_000_000_000;
  it("reproduz o vetor HMAC-SHA256 da documentação", async () => {
    expect(await verifyBroskiSignature(header, new TextEncoder().encode(body), key, now)).toBe(
      true,
    );
  });
  it("recusa corpo alterado, assinatura ausente e notificações com mais de cinco minutos", async () => {
    expect(
      await verifyBroskiSignature(header, new TextEncoder().encode(`${body} `), key, now),
    ).toBe(false);
    expect(await verifyBroskiSignature(null, new TextEncoder().encode(body), key, now)).toBe(false);
    expect(
      await verifyBroskiSignature(header, new TextEncoder().encode(body), key, now + 301_000),
    ).toBe(false);
  });
});

describe("Estados do webhook Broski", () => {
  it("só aceita estado que corresponde ao tipo de evento assinado", () => {
    expect(matchesBroskiEventStatus("order.paid", "paid")).toBe(true);
    expect(matchesBroskiEventStatus("order.paid", "pending")).toBe(false);
    expect(matchesBroskiEventStatus("order.failed", "paid")).toBe(false);
    expect(matchesBroskiEventStatus("order.awaiting_payment", "awaiting_payment")).toBe(true);
  });
});
