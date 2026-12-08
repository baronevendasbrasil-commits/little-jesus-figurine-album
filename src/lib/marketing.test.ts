import { describe, expect, it } from "vitest";
import {
  buildMetaPurchaseEvent,
  buildUtmifyOrder,
  canReportConfirmedDonation,
  conversionDonationSchema,
  createPurchaseEventId,
} from "./marketing";

const donation = conversionDonationSchema.parse({
  id: "6f723b8a-efcf-4bea-bff9-7fee26b9aac3",
  provider_id: "ord_paid_20",
  external_reference: "donativo-6f723b8a-efcf-4bea-bff9-7fee26b9aac3",
  request_payload: { checkout_url: "https://todosporguilherme.site/" },
  donor_name: "Doador Autorizado",
  donor_email: "DOADOR@example.pt",
  amount_cents: 2000,
  currency: "EUR",
  method: "mbway",
  status: "paid",
  tracking_allowed: true,
  created_at: "2026-12-08T18:40:17.235294Z",
  confirmed_at: "2026-12-08T18:40:54.75902Z",
  src: "origem",
  sck: "campanha",
  utm_source: "facebook",
  utm_medium: "paid_social",
  utm_campaign: "video",
  utm_content: "anuncio-1",
  utm_term: null,
  fbc: "fb.1.1796827200000.clique-real",
  fbp: "fb.1.1796827200000.123456",
  client_user_agent: "Mozilla/5.0 TestBrowser",
  client_ip_address: "203.0.113.10",
  utmify_reported_at: null,
  meta_reported_at: null,
});

describe("Conversões de donativos confirmados", () => {
  it("só permite envio depois de pago e quando a publicidade foi autorizada", () => {
    expect(canReportConfirmedDonation({ status: "paid", tracking_allowed: true })).toBe(true);
    expect(canReportConfirmedDonation({ status: "pending", tracking_allowed: true })).toBe(false);
    expect(canReportConfirmedDonation({ status: "paid", tracking_allowed: false })).toBe(false);
  });

  it("regista 20 euros pagos por MB WAY na Utmify com a origem do anúncio", () => {
    const order = buildUtmifyOrder(donation);
    expect(order.orderId).toBe("ord_paid_20");
    expect(order.status).toBe("paid");
    expect(order.paymentMethod).toBe("pix");
    expect(order.createdAt).toBe("2026-12-08 18:40:17");
    expect(order.approvedDate).toBe("2026-12-08 18:40:54");
    expect(order.commission).toEqual({
      totalPriceInCents: 2000,
      gatewayFeeInCents: 0,
      userCommissionInCents: 2000,
      currency: "EUR",
    });
    expect(order.trackingParameters.utm_campaign).toBe("video");
    expect(order.products[0]?.priceInCents).toBe(2000);
  });

  it("representa Multibanco como pagamento por referência na Utmify", () => {
    expect(buildUtmifyOrder({ ...donation, method: "multibanco" }).paymentMethod).toBe("boleto");
  });

  it("envia Purchase à Meta com valor, moeda, pedido e identificador estável", async () => {
    const event = await buildMetaPurchaseEvent(donation);
    expect(event.event_name).toBe("Purchase");
    expect(event.event_time).toBe(1_796_755_254);
    expect(event.event_id).toBe(
      "f96737a9aa5df164be48dc09bb80bdde06fad523b34eaff69de6b6f7cd2f3ea6",
    );
    expect(event.action_source).toBe("website");
    expect(event.event_source_url).toBe("https://todosporguilherme.site/");
    expect(event.custom_data).toEqual({ value: 20, currency: "EUR", order_id: "ord_paid_20" });
    expect(event.user_data.em[0]).toMatch(/^[0-9a-f]{64}$/u);
    expect(event.user_data.fbc).toBe("fb.1.1796827200000.clique-real");
  });

  it("usa o mesmo identificador no Pixel e no servidor para eliminar duplicações", async () => {
    expect(await createPurchaseEventId(donation.id)).toBe((await buildMetaPurchaseEvent(donation)).event_id);
  });

  it("não inventa navegador ou endereço de página em confirmações antigas", async () => {
    const event = await buildMetaPurchaseEvent({ ...donation, client_user_agent: null });
    expect(event.action_source).toBe("system_generated");
    expect(event).not.toHaveProperty("event_source_url");
    expect(event.user_data).not.toHaveProperty("client_user_agent");
  });
});
