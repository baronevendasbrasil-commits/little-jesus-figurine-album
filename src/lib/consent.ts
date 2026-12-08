import { z } from "zod";

const REFUSAL_DAYS = 183;
const CONSENT_NOTICE_VERSION = "2026-12-08";

export type Purpose = "analytics" | "advertising";
export type Choice = "granted" | "denied";

const PURPOSES: Record<Purpose, Array<string>> = {
  analytics: ["analytics_storage"],
  advertising: ["ad_storage", "ad_user_data", "ad_personalization"],
};
const PURPOSE_NAMES: Array<Purpose> = ["analytics", "advertising"];
const LEGACY_KEY = "cookie_consent";
const MAX_AGE_DAYS: Record<Choice, number> = { denied: REFUSAL_DAYS, granted: 365 };
const DAY_MS = 86_400_000;
const CHANGE_EVENT = "consent-change";
const CONSENT_COUNTRIES =
  "AT,BE,BG,HR,CY,CZ,DK,EE,FI,FR,DE,GR,HU,IE,IT,LV,LT,LU,MT,NL,PL,PT,RO,SK,SI,ES,SE,IS,LI,NO,GB,CH,RE,GP,MQ,GF,YT,MF,AX,CA".split(
    ",",
  );
const storedSchema = z.object({
  choice: z.enum(["granted", "denied"]),
  at: z.number(),
});
const privacySchema = z.object({ globalPrivacyControl: z.boolean().optional() });
const unsaved = new Map<Purpose, Choice>();
let consentRegion: Promise<boolean> | undefined;

declare global {
  interface Window {
    consentAskEverywhere?: boolean;
    gtag?: (...args: Array<unknown>) => void;
  }
}

function keyOf(purpose: Purpose): string {
  return `cookie_consent_${purpose}`;
}

function gtag(...args: Array<unknown>): void {
  window.gtag?.(...args);
}

function askEverywhere(): boolean {
  return typeof window !== "undefined" && window.consentAskEverywhere === true;
}

function isConsentRequiredRegion(): Promise<boolean> {
  consentRegion ??= askEverywhere() ? Promise.resolve(true) : lookupConsentRegion();
  return consentRegion;
}

async function lookupConsentRegion(): Promise<boolean> {
  try {
    const response = await fetch("/cdn-cgi/trace", { signal: AbortSignal.timeout(2000) });
    if (!response.ok) {
      return true;
    }
    const trace = await response.text();
    const host = trace
      .match(/^h=(.+)$/mu)?.[1]
      ?.trim()
      .toLowerCase()
      .replace(/:\d+$/u, "");
    if (host !== location.hostname) {
      return true;
    }
    const country = trace.match(/^loc=([A-Z0-9]{2})$/mu)?.[1];
    if (country === undefined || country === "XX" || country === "T1") {
      return true;
    }
    return CONSENT_COUNTRIES.includes(country);
  } catch {
    return true;
  }
}

function storedAnswer(purpose: Purpose): { choice: Choice; stale: boolean } | null {
  const pending = unsaved.get(purpose);
  if (pending !== undefined) {
    return { choice: pending, stale: false };
  }
  try {
    const parsed = storedSchema.safeParse(JSON.parse(localStorage.getItem(keyOf(purpose)) ?? "null"));
    if (!parsed.success) {
      return null;
    }
    return {
      choice: parsed.data.choice,
      stale: Date.now() - parsed.data.at >= MAX_AGE_DAYS[parsed.data.choice] * DAY_MS,
    };
  } catch {
    return null;
  }
}

function storedChoice(purpose: Purpose): Choice | null {
  const answer = storedAnswer(purpose);
  if (answer === null || (answer.stale && answer.choice === "granted")) {
    return null;
  }
  return answer.choice;
}

function globalPrivacyControl(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }
  const privacy = privacySchema.safeParse(navigator);
  return privacy.success && privacy.data.globalPrivacyControl === true;
}

export function readChoice(purpose: Purpose): Choice | null {
  return globalPrivacyControl() ? "denied" : storedChoice(purpose);
}

export async function canTrack(purpose: Purpose): Promise<boolean> {
  const choice = readChoice(purpose);
  if (choice !== null) {
    return choice === "granted";
  }
  const required = await isConsentRequiredRegion();
  const latest = readChoice(purpose);
  if (latest === null) {
    return !required;
  }
  return latest === "granted";
}

export function applySignals(purpose: Purpose, choice: Choice): void {
  const effectiveChoice = globalPrivacyControl() ? "denied" : choice;
  if (purpose === "advertising" && effectiveChoice === "denied") {
    gtag("set", "user_data", null);
  }
  gtag(
    "consent",
    "update",
    Object.fromEntries(PURPOSES[purpose].map((signal) => [signal, effectiveChoice])),
  );
}

function restoreChoices(purposes: Array<Purpose>): void {
  for (const purpose of purposes) {
    const choice = readChoice(purpose);
    if (choice !== null) {
      applySignals(purpose, choice);
      continue;
    }
    void isConsentRequiredRegion().then((required) => {
      if (readChoice(purpose) === null) {
        applySignals(purpose, required ? "denied" : "granted");
      }
      return null;
    });
  }
}

export function saveChoices(choices: Partial<Record<Purpose, Choice>>): void {
  for (const purpose of PURPOSE_NAMES) {
    const choice = choices[purpose];
    if (choice === undefined) {
      continue;
    }
    try {
      localStorage.setItem(
        keyOf(purpose),
        JSON.stringify({
          choice,
          at: Date.now(),
          notice: CONSENT_NOTICE_VERSION,
          region: "everywhere",
          shown: PURPOSE_NAMES,
        }),
      );
      if (choice === "denied" && localStorage.getItem(LEGACY_KEY) !== null) {
        localStorage.setItem(LEGACY_KEY, "denied");
      }
      unsaved.delete(purpose);
    } catch {
      unsaved.set(purpose, choice);
    }
    applySignals(purpose, readChoice(purpose) ?? choice);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export async function needsAnswer(purposes: Array<Purpose>): Promise<boolean> {
  const required = await isConsentRequiredRegion();
  return (
    required &&
    !globalPrivacyControl() &&
    purposes.some((purpose) => storedAnswer(purpose)?.stale ?? true)
  );
}

export function onConsentChange(listener: () => void): () => void {
  function onStorage(event: StorageEvent): void {
    const changed = PURPOSE_NAMES.filter(
      (purpose) => event.key === null || keyOf(purpose) === event.key,
    );
    if (changed.length === 0) {
      return;
    }
    for (const purpose of changed) {
      unsaved.delete(purpose);
    }
    restoreChoices(changed);
    listener();
  }
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
