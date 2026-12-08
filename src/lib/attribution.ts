import { z } from "zod";
import { readChoice } from "./consent";

const storageKey = "guilherme-ad-origin";
const trackingValue = z.string().trim().min(1).max(500).optional();

export const attributionSchema = z.strictObject({
  utm_source: z.string().trim().min(1).max(300).optional(),
  utm_medium: z.string().trim().min(1).max(300).optional(),
  utm_campaign: z.string().trim().min(1).max(300).optional(),
  utm_content: z.string().trim().min(1).max(300).optional(),
  utm_term: z.string().trim().min(1).max(300).optional(),
  src: trackingValue,
  sck: trackingValue,
  fbc: trackingValue,
  fbp: trackingValue,
});
export type Attribution = z.infer<typeof attributionSchema>;

function hasAttribution(data: Attribution): boolean {
  return Object.values(data).some((value) => value !== undefined);
}

export function parseAttribution(search: string, now = Date.now()): Attribution | undefined {
  const params = new URLSearchParams(search);
  const clickId = params.get("fbclid");
  const parsed = attributionSchema.safeParse({
    utm_source: params.get("utm_source") ?? undefined,
    utm_medium: params.get("utm_medium") ?? undefined,
    utm_campaign: params.get("utm_campaign") ?? undefined,
    utm_content: params.get("utm_content") ?? undefined,
    utm_term: params.get("utm_term") ?? undefined,
    src: params.get("src") ?? undefined,
    sck: params.get("sck") ?? undefined,
    fbc: clickId === null || clickId === "" ? undefined : `fb.1.${now}.${clickId}`,
  });
  return parsed.success && hasAttribution(parsed.data) ? parsed.data : undefined;
}

function readCookie(name: string): string | undefined {
  const prefix = `${name}=`;
  const entry = document.cookie.split(";").find((part) => part.trim().startsWith(prefix));
  const value = entry?.trim().slice(prefix.length);
  return value === undefined || value === "" ? undefined : value;
}

export function readAttribution(): Attribution | undefined {
  if (readChoice("advertising") !== "granted") {
    return undefined;
  }
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (saved === null) {
      return undefined;
    }
    const parsed = attributionSchema.safeParse(JSON.parse(saved));
    return parsed.success && hasAttribution(parsed.data) ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export function captureAttribution(): void {
  if (readAttribution() !== undefined) {
    return;
  }
  const current = parseAttribution(window.location.search);
  const parsed = attributionSchema.safeParse({
    ...current,
    fbc: current?.fbc ?? readCookie("_fbc"),
    fbp: readCookie("_fbp"),
  });
  if (!parsed.success || !hasAttribution(parsed.data)) {
    return;
  }
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(parsed.data));
  } catch {
    // O donativo continua disponível quando o navegador bloqueia o armazenamento.
  }
}
