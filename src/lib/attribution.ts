import { z } from "zod";
import { readChoice } from "./consent";

const storageKey = "guilherme-ad-origin";

export const attributionSchema = z.strictObject({
  utm_source: z.string().trim().min(1).max(300).optional(),
  utm_medium: z.string().trim().min(1).max(300).optional(),
  utm_campaign: z.string().trim().min(1).max(300).optional(),
  utm_content: z.string().trim().min(1).max(300).optional(),
  utm_term: z.string().trim().min(1).max(300).optional(),
});
export type Attribution = z.infer<typeof attributionSchema>;

function hasAttribution(data: Attribution): boolean {
  return (
    data.utm_source !== undefined ||
    data.utm_medium !== undefined ||
    data.utm_campaign !== undefined ||
    data.utm_content !== undefined ||
    data.utm_term !== undefined
  );
}

export function parseAttribution(search: string): Attribution | undefined {
  const params = new URLSearchParams(search);
  const parsed = attributionSchema.safeParse({
    utm_source: params.get("utm_source") ?? undefined,
    utm_medium: params.get("utm_medium") ?? undefined,
    utm_campaign: params.get("utm_campaign") ?? undefined,
    utm_content: params.get("utm_content") ?? undefined,
    utm_term: params.get("utm_term") ?? undefined,
  });
  return parsed.success && hasAttribution(parsed.data) ? parsed.data : undefined;
}

export function readAttribution(): Attribution | undefined {
  if (readChoice() === "denied") {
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
  if (current === undefined) {
    return;
  }
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(current));
  } catch {
    // O donativo continua disponível quando o navegador bloqueia o armazenamento.
  }
}
