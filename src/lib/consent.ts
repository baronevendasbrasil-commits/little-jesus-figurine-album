import { z } from "zod";

const consentCountries = new Set(
  "AT,BE,BG,HR,CY,CZ,DK,EE,FI,FR,DE,GR,HU,IE,IT,LV,LT,LU,MT,NL,PL,PT,RO,SK,SI,ES,SE,IS,LI,NO,GB,CH,RE,GP,MQ,GF,YT,MF,AX,CA".split(
    ",",
  ),
);
const choiceSchema = z.object({ choice: z.enum(["granted", "denied"]), at: z.number() });
const privacySchema = z.object({ globalPrivacyControl: z.boolean().optional() });
const choiceKey = "cookie_consent_advertising";

export function permitsAdvertising(trace: string, hostname: string): boolean {
  const host = trace
    .match(/^h=(.+)$/mu)?.[1]
    ?.trim()
    .toLowerCase()
    .replace(/:\d+$/u, "");
  const country = trace.match(/^loc=([A-Z0-9]{2})$/mu)?.[1];
  return (
    host === hostname &&
    country !== undefined &&
    country !== "XX" &&
    country !== "T1" &&
    !consentCountries.has(country)
  );
}

export function readChoice(): "denied" | null {
  const privacy = privacySchema.safeParse(navigator);
  if (privacy.success && privacy.data.globalPrivacyControl === true) {
    return "denied";
  }
  try {
    const saved = choiceSchema.safeParse(JSON.parse(localStorage.getItem(choiceKey) ?? "null"));
    const legacy = localStorage.getItem("cookie_consent");
    return (saved.success && saved.data.choice === "denied") ||
      legacy === "denied" ||
      legacy === "rejected"
      ? "denied"
      : null;
  } catch {
    return "denied";
  }
}

export async function canTrack(): Promise<boolean> {
  if (readChoice() === "denied") {
    return false;
  }
  try {
    const response = await fetch("/cdn-cgi/trace", { signal: AbortSignal.timeout(2000) });
    if (!response.ok) {
      return false;
    }
    const allowed = permitsAdvertising(await response.text(), location.hostname);
    return allowed && readChoice() !== "denied";
  } catch {
    return false;
  }
}

export function refuseAdvertising(): void {
  localStorage.setItem(choiceKey, JSON.stringify({ choice: "denied", at: Date.now() }));
  window.location.reload();
}

export function onConsentChange(listener: () => void): () => void {
  function onStorage(event: StorageEvent): void {
    if (event.key === null || event.key === choiceKey || event.key === "cookie_consent") {
      listener();
    }
  }
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener("storage", onStorage);
  };
}
