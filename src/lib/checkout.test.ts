import { describe, expect, it } from "vitest";
import {
  checkoutSchema,
  confirmedPayment,
  futurePixExpiry,
  providerCreationSchema,
  providerInfoSchema,
  validCpf,
  verifiedPaymentStatus,
} from "./checkout";

const customer = {
  name: "Pessoa Teste",
  cpf: "52998224725",
  email: "teste@example.com",
  phone: "11999999999",
};
const address = {
  recipient: "Pessoa Teste",
  cep: "01001000",
  street: "Praça da Sé",
  number: "1",
  complement: "",
  district: "Sé",
  city: "São Paulo",
  state: "SP",
};
const base = { customer, publicSupport: false, requestId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" };

describe("Checkout Pix", () => {
  const creation = {
    success: true,
    data: {
      id: "6f9c0382a3d34aae936c129639230014",
      amount: 3000,
      payment_method: "pix",
      status: "PENDING",
      pix: {
        qr_code:
          "00020126850014br.gov.bcb.pix2563pix.onlyup.com.br/qr/v3/at/8b5f3f4a-0b04-44f3-b88e-1c534d8f33925204000053039865802BR5922W._G._C._DE_SOUZA_LTDA6008OIAPOQUE62070503***630410B0",
        expiration_date: "0001-01-01T00:00:00",
      },
    },
  };
  it("preserva o Pix real da nova adquirente sem inventar uma validade", () => {
    const parsed = providerCreationSchema.parse(creation);
    expect(parsed.data.pix.qr_code).toBe(creation.data.pix.qr_code);
    expect(parsed.data.amount).toBe(3000);
    expect(parsed.data.status).toBe("PENDING");
    expect(parsed.data.pix.expiration_date).toBeNull();
    expect(
      futurePixExpiry(parsed.data.pix.expiration_date, Date.parse("2026-12-04T20:47:25Z")),
    ).toBeNull();
  });
  it("aceita Pix sem prazo informado e preserva prazos ISO com fuso horário", () => {
    for (const pix of [
      { qr_code: creation.data.pix.qr_code },
      { qr_code: creation.data.pix.qr_code, expiration_date: null },
    ]) {
      expect(
        providerCreationSchema.parse({ ...creation, data: { ...creation.data, pix } }).data.pix
          .expiration_date,
      ).toBeNull();
    }
    const pix = { ...creation.data.pix, expiration_date: "2026-12-05T20:47:25+00:00" };
    expect(
      providerCreationSchema.parse({ ...creation, data: { ...creation.data, pix } }).data.pix
        .expiration_date,
    ).toBe("2026-12-05T20:47:25+00:00");
  });
  it("continua recusando criação sem código Pix ou de outro método", () => {
    expect(
      providerCreationSchema.safeParse({
        ...creation,
        data: { ...creation.data, pix: { ...creation.data.pix, qr_code: "" } },
      }).success,
    ).toBe(false);
    expect(
      providerCreationSchema.safeParse({
        ...creation,
        data: { ...creation.data, payment_method: "card" },
      }).success,
    ).toBe(false);
  });
  it("mantém PENDING da consulta autenticada apesar do vencimento inconsistente observado", () => {
    const info = providerInfoSchema.parse({
      success: true,
      data: {
        id: "1fdc2594d5534d2982edeb3c3cf12050",
        amount: 30,
        payment_method: "pix",
        status: "PENDING",
      },
    });
    expect(
      futurePixExpiry("2026-12-04T20:05:10.546115+00:00", Date.parse("2026-12-04T20:09:58Z")),
    ).toBeNull();
    expect(verifiedPaymentStatus(info, info.id, 3000)).toBe("PENDING");
  });
  it("só usa EXPIRED quando a KoalaPag confirma esse status", () => {
    expect(
      verifiedPaymentStatus(
        { id: "abc", amount: 3000, payment_method: "pix", status: "EXPIRED" },
        "abc",
        3000,
      ),
    ).toBe("EXPIRED");
  });
  it("recusa confirmação com id ou valor diferentes", () => {
    const info = providerInfoSchema.parse({
      success: true,
      data: { id: "abc", amount: 30, payment_method: "pix", status: "PAID" },
    });
    expect(() => verifiedPaymentStatus(info, "outro", 3000)).toThrow();
    expect(() => verifiedPaymentStatus(info, "abc", 30)).toThrow();
  });
  it("só disponibiliza uma data de validade futura e válida", () => {
    const now = Date.parse("2026-12-04T20:09:58Z");
    expect(futurePixExpiry("2026-12-05T20:09:58Z", now)).toBe("2026-12-05T20:09:58Z");
    expect(futurePixExpiry("2026-12-04T20:09:58Z", now)).toBeNull();
    expect(futurePixExpiry("inválida", now)).toBeNull();
  });
  it("converte a resposta real da consulta de R$ 30 em 3000 centavos", () => {
    const info = providerInfoSchema.parse({
      success: true,
      data: { id: "abc", amount: 30, payment_method: "pix", status: "PAID" },
    });
    expect(info.amount).toBe(3000);
    expect(confirmedPayment(info, "abc", 3000)).toBe(true);
    expect(confirmedPayment(info, "abc", 30)).toBe(false);
  });
  it("recusa CPF inválido e repetido", () => {
    expect(validCpf("11111111111")).toBe(false);
    expect(validCpf("52998224724")).toBe(false);
    expect(validCpf("529.982.247-25")).toBe(true);
    expect(
      checkoutSchema.safeParse({
        ...base,
        amount: 10,
        customer: { ...customer, cpf: "11111111111" },
      }).success,
    ).toBe(false);
  });
  it("dispensa endereço abaixo de R$ 30", () => {
    expect(checkoutSchema.safeParse({ ...base, amount: 20 }).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, amount: 20, address }).success).toBe(false);
  });
  it("preserva centavos e recusa valores impróprios antes da cobrança", () => {
    expect(checkoutSchema.safeParse({ ...base, amount: 10.5 }).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, amount: 10.555 }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, amount: 0 }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, amount: 50_000.01, address }).success).toBe(false);
  });
  it("exige endereço a partir de R$ 30 inclusive", () => {
    for (const amount of [30, 50, 60, 100]) {
      expect(checkoutSchema.safeParse({ ...base, amount }).success).toBe(false);
      expect(checkoutSchema.safeParse({ ...base, amount, address }).success).toBe(true);
    }
  });
  it("não confirma somente pela criação de Pix", () => {
    expect(
      confirmedPayment(
        { id: "abc", amount: 1000, payment_method: "pix", status: "PENDING" },
        "abc",
        1000,
      ),
    ).toBe(false);
  });
  it("só confirma PAID com id e valor correspondentes", () => {
    const paid = { id: "abc", amount: 1000, payment_method: "pix", status: "PAID" };
    expect(confirmedPayment({ ...paid, status: "PAID", payment_method: "pix" }, "abc", 1000)).toBe(
      true,
    );
    expect(
      confirmedPayment({ ...paid, status: "PAID", payment_method: "pix" }, "outro", 1000),
    ).toBe(false);
    expect(confirmedPayment({ ...paid, status: "PAID", payment_method: "pix" }, "abc", 2000)).toBe(
      false,
    );
  });
});
