import { createServerOnlyFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import {
  donationSchema,
  buildBroskiPayload,
  canRetryDonationCreation,
  matchesOrder,
  orderSchema,
  statusSchema,
  voucherSchema,
} from "./broski";
import type { DonationInput, DonationOutcome, DonationResult } from "./broski";

export const hashDonationToken = createServerOnlyFn(async (token: string): Promise<string> => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
});

export const broskiReady = createServerOnlyFn((): boolean => {
  const key = process.env["BROSKI_SECRET_KEY"];
  return key !== undefined && process.env["BROSKI_WEBHOOK_SECRET"] !== undefined;
});

const savedSchema = z.object({
  amount_cents: z.number(),
  method: z.enum(["mbway", "multibanco"]),
  status: statusSchema,
  multibanco: voucherSchema.nullable(),
  created_at: z.string(),
  creation_error: z.string().nullable(),
});

export const readDonation = createServerOnlyFn(async (token: string): Promise<DonationResult> => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin
    .from("broski_donations")
    .select("amount_cents,method,status,multibanco,created_at,creation_error")
    .eq("access_hash", await hashDonationToken(token))
    .maybeSingle();
  if (result.error !== null || result.data === null) {
    throw new Error("Não foi possível consultar este donativo.");
  }
  const saved = savedSchema.parse(result.data);
  return {
    token,
    amount: saved.amount_cents / 100,
    method: saved.method,
    status: saved.status,
    voucher: saved.multibanco,
    createdAt: saved.created_at,
    creationError: saved.creation_error,
  };
});

const errorSchema = z.object({
  error: z.object({ code: z.string(), retry_after_seconds: z.number().nonnegative().optional() }),
});
function paymentError(code: string): string {
  switch (code) {
    case "mbway_not_active_for_phone":
      return "Este número não tem MB WAY ativo. Corrija o número ou escolha Multibanco.";
    case "mbway_pending_for_phone":
      return "Já existe um pagamento MB WAY pendente para este número. Confirme ou recuse o pedido na aplicação antes de tentar novamente.";
    case "mbway_temporarily_blocked":
      return "Não é possível iniciar um pagamento MB WAY com este número neste momento. Aguarde ou escolha Multibanco.";
    case "payment_method_unavailable":
      return "Este método de pagamento não está disponível. Escolha outro método.";
    case "amount_above_limit":
      return "O montante ultrapassa o limite por pedido da conta. Escolha um montante inferior.";
    case "amount_below_fee":
      return "O montante é inferior ao mínimo aceite para este pagamento. Escolha um montante superior.";
    case "rate_limited":
      return "Existem muitos pedidos neste momento. Aguarde antes de tentar novamente.";
    case "payment_failed":
      return "Não foi possível iniciar o pagamento. Aguarde alguns instantes e tente novamente.";
    default:
      return "Não foi possível iniciar o pagamento. Verifique os dados ou escolha outro método.";
  }
}

export const createDonation = createServerOnlyFn(
  async (input: DonationInput): Promise<DonationOutcome> => {
    const data = donationSchema.parse(input);
    const request = getRequest();
    const trackingAllowed = data.tracking_allowed;
    const key = process.env["BROSKI_SECRET_KEY"];
    if (key === undefined || !broskiReady()) {
      return {
        ok: false,
        message: "Os pagamentos estão em configuração. Não foi efetuada qualquer cobrança.",
        retryAfter: 0,
        retrySame: false,
      };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const accessHash = await hashDonationToken(data.token);
    const requestHash = await hashDonationToken(JSON.stringify(data));
    const previous = await supabaseAdmin
      .from("broski_donations")
      .select(
        "request_hash,request_payload,request_body,provider_id,created_at,retry_until,creation_error,creation_retryable,creation_attempts",
      )
      .eq("access_hash", accessHash)
      .maybeSingle();
    if (previous.error !== null) {
      throw new Error("Não foi possível consultar o donativo.");
    }
    let payload: string;
    if (previous.data === null) {
      const reference = `donativo-${data.token}`;
      const requestPayload = buildBroskiPayload(data, new URL("/", request.url).href);
      payload = JSON.stringify(requestPayload);
      const inserted = await supabaseAdmin.from("broski_donations").insert({
        id: data.token,
        access_hash: accessHash,
        request_hash: requestHash,
        request_payload: requestPayload,
        request_body: payload,
        donor_name: data.name,
        donor_email: data.email,
        amount_cents: Math.round(data.amount * 100),
        method: data.method,
        external_reference: reference,
        utm_source: trackingAllowed ? (data.attribution?.utm_source ?? null) : null,
        utm_medium: trackingAllowed ? (data.attribution?.utm_medium ?? null) : null,
        utm_campaign: trackingAllowed ? (data.attribution?.utm_campaign ?? null) : null,
        utm_content: trackingAllowed ? (data.attribution?.utm_content ?? null) : null,
        utm_term: trackingAllowed ? (data.attribution?.utm_term ?? null) : null,
        src: trackingAllowed ? (data.attribution?.src ?? null) : null,
        sck: trackingAllowed ? (data.attribution?.sck ?? null) : null,
        fbc: trackingAllowed ? (data.attribution?.fbc ?? null) : null,
        fbp: trackingAllowed ? (data.attribution?.fbp ?? null) : null,
        tracking_allowed: trackingAllowed,
        client_user_agent: trackingAllowed
          ? (request.headers.get("user-agent")?.slice(0, 500) ?? null)
          : null,
        client_ip_address: trackingAllowed
          ? (request.headers.get("cf-connecting-ip")?.slice(0, 64) ?? null)
          : null,
      });
      if (inserted.error !== null) {
        return {
          ok: false,
          message: "O pedido está a ser preparado. Aguarde antes de tentar novamente.",
          retryAfter: 3,
          retrySame: true,
        };
      }
    } else {
      if (previous.data.request_hash !== requestHash) {
        throw new Error("Este pedido já foi utilizado com outros dados. Inicie um novo donativo.");
      }
      if (previous.data.provider_id !== null) {
        return { ok: true, donation: await readDonation(data.token) };
      }
      const remaining =
        previous.data.retry_until === null
          ? 0
          : Math.max(0, Math.ceil((Date.parse(previous.data.retry_until) - Date.now()) / 1000));
      const retryable =
        previous.data.creation_retryable ||
        canRetryDonationCreation(previous.data.creation_error ?? "unknown", 0);
      if (!retryable || remaining > 0) {
        return {
          ok: false,
          message: paymentError(previous.data.creation_error ?? "unknown"),
          retryAfter: remaining,
          retrySame: retryable,
          creationError: previous.data.creation_error,
        };
      }
      if (Date.now() - Date.parse(previous.data.created_at) > 23 * 60 * 60 * 1000) {
        return {
          ok: false,
          message:
            "Este pedido necessita de verificação antes de uma nova tentativa. Não crie outra cobrança.",
          retryAfter: 0,
          retrySame: true,
        };
      }
      payload = previous.data.request_body ?? JSON.stringify(previous.data.request_payload);
    }
    const attempts = (previous.data?.creation_attempts ?? 0) + 1;
    const attempting = await supabaseAdmin
      .from("broski_donations")
      .update({ creation_attempts: attempts })
      .eq("access_hash", accessHash);
    if (attempting.error !== null) {
      throw new Error("Não foi possível preparar o pagamento.");
    }
    let response: Response;
    try {
      response = await fetch("https://api.broski.pt/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json; charset=utf-8",
          "Idempotency-Key": `donativo-${data.token}`,
        },
        body: payload,
        redirect: "manual",
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      return {
        ok: false,
        message:
          "Ainda não foi possível obter a resposta. Tente consultar o mesmo pedido; não crie outra cobrança.",
        retryAfter: 5,
        retrySame: true,
      };
    }
    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const error = errorSchema.safeParse(json);
      const code = error.success ? error.data.error.code : "unknown";
      const retrySame = canRetryDonationCreation(code, response.status);
      const retryAfter = error.success
        ? (error.data.error.retry_after_seconds ??
          (response.status === 429
            ? Math.min(300, 5 * 2 ** attempts)
            : code === "payment_failed"
              ? 5
              : 0))
        : 5;
      const rejected = await supabaseAdmin
        .from("broski_donations")
        .update({
          creation_error: code,
          creation_retryable: retrySame,
          retry_until: new Date(Date.now() + retryAfter * 1000).toISOString(),
        })
        .eq("access_hash", accessHash);
      if (rejected.error !== null) {
        throw new Error("O pedido necessita de verificação. Não inicie outra cobrança.");
      }
      return {
        ok: false,
        message: paymentError(code),
        retryAfter,
        retrySame,
        creationError: code,
      };
    }
    const parsed = orderSchema.safeParse(json);
    if (
      !parsed.success ||
      !matchesOrder(
        parsed.data,
        Math.round(data.amount * 100),
        data.method,
        `donativo-${data.token}`,
      )
    ) {
      return {
        ok: false,
        message: "A resposta do pagamento necessita de verificação. Não crie outra cobrança.",
        retryAfter: 5,
        retrySame: true,
      };
    }
    const order = parsed.data;
    const updated = await supabaseAdmin
      .from("broski_donations")
      .update({
        provider_id: order.id,
        multibanco: order.multibanco ?? null,
        creation_error: null,
        creation_retryable: true,
        retry_until: null,
      })
      .eq("access_hash", accessHash);
    if (updated.error !== null) {
      throw new Error(
        "O pagamento foi iniciado, mas ainda não foi possível guardar as instruções. Não crie outra cobrança.",
      );
    }
    const pending = await supabaseAdmin
      .from("broski_donations")
      .update({ status: data.method === "mbway" ? "pending" : "awaiting_payment" })
      .eq("access_hash", accessHash)
      .eq("status", "creating");
    if (pending.error !== null) {
      throw new Error("Não foi possível atualizar o pedido.");
    }
    return { ok: true, donation: await readDonation(data.token) };
  },
);

export const resumeDonation = createServerOnlyFn(
  async (token: string): Promise<DonationOutcome> => {
    const current = await readDonation(token);
    if (current.status !== "creating") {
      return { ok: true, donation: current };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin
      .from("broski_donations")
      .select(
        "request_payload,utm_source,utm_medium,utm_campaign,utm_content,utm_term,src,sck,fbc,fbp,tracking_allowed",
      )
      .eq("access_hash", await hashDonationToken(token))
      .single();
    if (result.error !== null) {
      throw new Error("Não foi possível recuperar este pedido.");
    }
    const saved = z
      .object({
        request_payload: z.object({
          amount: z.number(),
          method: z.enum(["mbway", "multibanco"]),
          phone: z.string().optional(),
          customer: z.object({ name: z.string(), email: z.string() }),
        }),
        utm_source: z.string().nullable(),
        utm_medium: z.string().nullable(),
        utm_campaign: z.string().nullable(),
        utm_content: z.string().nullable(),
        utm_term: z.string().nullable(),
        src: z.string().nullable(),
        sck: z.string().nullable(),
        fbc: z.string().nullable(),
        fbp: z.string().nullable(),
        tracking_allowed: z.boolean(),
      })
      .parse(result.data);
    const payload = saved.request_payload;
    const input: DonationInput = {
      token,
      amount: payload.amount / 100,
      name: payload.customer.name,
      email: payload.customer.email,
      method: payload.method,
      tracking_allowed: saved.tracking_allowed,
    };
    if (payload.phone !== undefined) {
      input.phone = payload.phone;
    }
    const attribution: NonNullable<DonationInput["attribution"]> = {};
    if (saved.tracking_allowed) {
      if (saved.utm_source !== null) {
        attribution.utm_source = saved.utm_source;
      }
      if (saved.utm_medium !== null) {
        attribution.utm_medium = saved.utm_medium;
      }
      if (saved.utm_campaign !== null) {
        attribution.utm_campaign = saved.utm_campaign;
      }
      if (saved.utm_content !== null) {
        attribution.utm_content = saved.utm_content;
      }
      if (saved.utm_term !== null) {
        attribution.utm_term = saved.utm_term;
      }
      if (saved.src !== null) {
        attribution.src = saved.src;
      }
      if (saved.sck !== null) {
        attribution.sck = saved.sck;
      }
      if (saved.fbc !== null) {
        attribution.fbc = saved.fbc;
      }
      if (saved.fbp !== null) {
        attribution.fbp = saved.fbp;
      }
    }
    if (Object.keys(attribution).length > 0) {
      input.attribution = attribution;
    }
    return createDonation(donationSchema.parse(input));
  },
);
