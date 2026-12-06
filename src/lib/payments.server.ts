import { createServerOnlyFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  checkoutSchema,
  paymentSchema,
  providerCreationSchema,
  providerInfoSchema,
  verifiedPaymentStatus,
} from "./checkout";
import type { CheckoutData, CheckoutResult } from "./checkout";
import { rewardFor } from "./campaign";

export const hashToken = createServerOnlyFn(async (token: string): Promise<string> => {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
});

const requestKoala = createServerOnlyFn(async (path: string, body?: string): Promise<Response> => {
  const appKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["UDC_KOALAPAG_API_KEY"];
  if (appKey === undefined || connectionKey === undefined) {
    throw new Error("A conexão de pagamentos ainda não está disponível.");
  }
  const options: RequestInit = {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Authorization: `Bearer ${appKey}`,
      "X-Connection-Api-Key": connectionKey,
      "Content-Type": "application/json",
    },
    redirect: "manual",
    signal: AbortSignal.timeout(30_000),
  };
  if (body !== undefined) {
    options.body = body;
  }
  const response = await fetch(
    `https://connector-gateway.lovable.dev/udc_koalapag${path}`,
    options,
  );
  if (!response.ok) {
    // Never expose or log customer data or raw payment-provider responses.
    throw new Error(
      `A KoalaPag não concluiu a solicitação (HTTP ${response.status}). Tente novamente mais tarde.`,
    );
  }
  return response;
});

export const createPayment = createServerOnlyFn(
  async (input: CheckoutData): Promise<CheckoutResult> => {
    const data = checkoutSchema.parse(input);
    const token = data.requestId;
    const accessHash = await hashToken(token);
    const previous = await supabaseAdmin
      .from("campaign_orders")
      .select("amount_cents,pix_code,expires_at,status")
      .eq("access_hash", accessHash)
      .maybeSingle();
    if (previous.error !== null) {
      throw new Error("Não foi possível consultar o pedido.");
    }
    if (previous.data !== null) {
      const saved = previous.data;
      if (saved.pix_code === null) {
        throw new Error("Seu pedido está em processamento. Aguarde antes de tentar novamente.");
      }
      return {
        token,
        code: saved.pix_code,
        expiresAt: saved.expires_at,
        status: paymentSchema.shape.status.parse(saved.status),
        amount: saved.amount_cents / 100,
      };
    }
    const webhookToken = crypto.randomUUID();
    const cents = Math.round(data.amount * 100);
    const inserted = await supabaseAdmin
      .from("campaign_orders")
      .insert({
        request_id: data.requestId,
        access_hash: accessHash,
        webhook_hash: await hashToken(webhookToken),
        amount_cents: cents,
        customer_name: data.customer.name,
        customer_email: data.customer.email,
        customer_phone: data.customer.phone,
        delivery: data.address ?? null,
        public_support: data.publicSupport,
      })
      .select("id")
      .single();
    if (inserted.error !== null) {
      throw new Error("Não foi possível registrar o pedido. Aguarde e tente novamente.");
    }
    const payload = {
      amount: cents,
      payment_method: "pix",
      customer: {
        name: data.customer.name,
        email: data.customer.email,
        document: { type: "cpf", number: data.customer.cpf },
        phone: `55${data.customer.phone}`,
      },
      items: [
        {
          title: data.amount < 30 ? "Contribuição para Guilherme" : rewardFor(data.amount),
          unit_price: cents,
          quantity: 1,
          tangible: data.amount >= 30,
          external_ref: inserted.data.id,
        },
      ],
      pix: { expires_in_days: 1 },
      postback_url: `https://todosporguilherme.site/api/public/koalapag?token=${encodeURIComponent(webhookToken)}`,
      metadata: { checkout_url: "https://todosporguilherme.site/" },
    };
    const result = providerCreationSchema.safeParse(
      await (await requestKoala("/v1/payment-transaction/create", JSON.stringify(payload))).json(),
    );
    if (!result.success) {
      throw new Error("A KoalaPag não retornou um Pix válido. Nenhuma doação foi contabilizada.");
    }
    const payment = result.data.data;
    const initialStatus = payment.status === "PAID" ? "PENDING" : payment.status;
    const saved = await supabaseAdmin
      .from("campaign_orders")
      .update({
        provider_id: payment.id,
        pix_code: payment.pix.qr_code,
        expires_at: payment.pix.expiration_date,
        status: initialStatus,
      })
      .eq("id", inserted.data.id);
    if (saved.error !== null) {
      throw new Error(
        "O Pix foi criado, mas não foi possível salvar o pedido. Não tente criar outra cobrança agora.",
      );
    }
    return {
      token,
      code: payment.pix.qr_code,
      expiresAt: payment.pix.expiration_date,
      status: initialStatus,
      amount: cents / 100,
    };
  },
);

export const refreshPayment = createServerOnlyFn(
  async (token: string, webhook: boolean = false): Promise<CheckoutResult> => {
    const hash = await hashToken(token);
    const lookup = await supabaseAdmin
      .from("campaign_orders")
      .select("id,provider_id,amount_cents,pix_code,expires_at")
      .eq(webhook ? "webhook_hash" : "access_hash", hash)
      .maybeSingle();
    if (lookup.error !== null || lookup.data === null) {
      throw new Error("Pedido não encontrado.");
    }
    const order = lookup.data;
    if (order.provider_id === null || order.pix_code === null) {
      throw new Error("O Pix ainda está sendo preparado.");
    }
    const payment = providerInfoSchema.parse(
      await (
        await requestKoala(`/v1/payment-transaction/info/${encodeURIComponent(order.provider_id)}`)
      ).json(),
    );
    const status = verifiedPaymentStatus(payment, order.provider_id, order.amount_cents);
    const updated = await supabaseAdmin.rpc("confirm_campaign_payment", {
      p_order_id: order.id,
      p_provider_id: order.provider_id,
      p_amount_cents: payment.amount,
      p_status: status,
    });
    if (updated.error !== null) {
      throw new Error("Não foi possível atualizar o pagamento.");
    }
    return {
      token: webhook ? "" : token,
      amount: order.amount_cents / 100,
      code: order.pix_code,
      expiresAt: order.expires_at,
      status: paymentSchema.shape.status.parse(updated.data),
    };
  },
);
