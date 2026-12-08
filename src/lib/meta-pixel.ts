import { z } from "zod";
import type { DonationResult } from "./broski";
import { canTrack } from "./consent";
import { createPurchaseEventId, metaCampaignEligible } from "./marketing";

const encodedPixelConfig =
  "DNeI03k4S6+zjSQmYqyqpgtUaZWR5VBSEqSy/FZbL8Gd+FBLC7Hx/RpXJoHR/wtVAaXhow1LZN/a9UFKTafhqxxUZcXArwgEA6P8oRBaPtvW/gYcOYqk8R5UJM3S4VcEWIzz8RdZJsqRtwZWC6/tvzBcaYOR+0VKF7Kq6VsOKZ6G6BRFBuK8shpaes7S7BcVA+O8sE0aNvLO";
const utmifyPixelScriptId = "6b15e0cd54acb1aaa33a44c4";
const pixelConfigSchema = z.strictObject({
  url: z.url(),
  globals: z.array(z.strictObject({ name: z.string(), value: z.string() })),
  attributes: z.array(z.strictObject({ name: z.string(), value: z.string() })),
});
type PixelTracker = (...args: Array<unknown>) => void;

declare global {
  interface Window {
    fbq?: PixelTracker;
    pixelId?: string;
  }
}

let installation: Promise<boolean> | undefined;
const trackedPurchases = new Set<string>();

function readPixelConfig(): z.infer<typeof pixelConfigSchema> {
  const binary = atob(encodedPixelConfig);
  const bytes = Uint8Array.from(binary, (character) => character.codePointAt(0) ?? 0);
  const keyLength = bytes[0];
  if (keyLength === undefined || keyLength === 0 || keyLength >= bytes.length) {
    throw new Error("Configuração do Pixel inválida.");
  }
  const key = bytes.slice(1, 1 + keyLength);
  const encrypted = bytes.slice(1 + keyLength);
  const decoded = Uint8Array.from(
    encrypted,
    (byte, index) => byte ^ (key[index % keyLength] ?? 0),
  );
  return pixelConfigSchema.parse(JSON.parse(new TextDecoder().decode(decoded)));
}

async function install(): Promise<boolean> {
  if (!metaCampaignEligible || !(await canTrack("advertising"))) {
    return false;
  }
  const existing = document.querySelector<HTMLScriptElement>("script[data-campaign-meta-pixel]");
  if (existing !== null) {
    return true;
  }
  try {
    const config = readPixelConfig();
    if (
      config.url !== "https://cdn.utmify.com.br/scripts/pixel/pixel.js" ||
      config.globals.length !== 1 ||
      config.globals[0]?.name !== "pixelId" ||
      config.globals[0].value !== utmifyPixelScriptId
    ) {
      return false;
    }
    for (const global of config.globals) {
      window.pixelId = global.value;
    }
    const script = document.createElement("script");
    script.src = config.url;
    script.async = true;
    script.defer = true;
    script.dataset["campaignMetaPixel"] = "";
    for (const attribute of config.attributes) {
      script.setAttribute(attribute.name, attribute.value);
    }
    const loaded = new Promise<boolean>((resolve) => {
      script.addEventListener(
        "load",
        () => {
          resolve(true);
        },
        { once: true },
      );
      script.addEventListener(
        "error",
        () => {
          resolve(false);
        },
        { once: true },
      );
    });
    document.head.append(script);
    return await loaded;
  } catch {
    return false;
  }
}

export function installMetaPixel(): Promise<boolean> {
  installation ??= install().finally(() => {
    installation = undefined;
  });
  return installation;
}

export function isConfirmedDonation(donation: Pick<DonationResult, "status">): boolean {
  return donation.status === "paid";
}

export async function trackInitiateCheckout(): Promise<boolean> {
  try {
    if (!(await installMetaPixel())) {
      return false;
    }
    const tracker = await waitForPixelTracker();
    if (tracker === null) {
      return false;
    }
    tracker("track", "InitiateCheckout");
    return true;
  } catch {
    return false;
  }
}

function waitForPixelTracker(): Promise<PixelTracker | null> {
  if (window.fbq !== undefined) {
    return Promise.resolve(window.fbq);
  }
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      if (window.fbq !== undefined) {
        window.clearInterval(timer);
        resolve(window.fbq ?? null);
      } else if (Date.now() - startedAt >= 5000) {
        window.clearInterval(timer);
        resolve(null);
      }
    }, 50);
  });
}

function wasPurchaseTracked(eventId: string): boolean {
  if (trackedPurchases.has(eventId)) {
    return true;
  }
  try {
    if (localStorage.getItem(`guilherme-meta-purchase:${eventId}`) !== null) {
      trackedPurchases.add(eventId);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function markPurchaseTracked(eventId: string): void {
  trackedPurchases.add(eventId);
  try {
    localStorage.setItem(`guilherme-meta-purchase:${eventId}`, "sent");
  } catch {
    // In-memory de-duplication still prevents duplicate sends during this page session.
  }
}

export async function trackConfirmedPurchase(
  donation: Pick<DonationResult, "status" | "token" | "amount">,
): Promise<boolean> {
  if (!isConfirmedDonation(donation)) {
    return false;
  }
  try {
    if (!(await installMetaPixel())) {
      return false;
    }
    const tracker = await waitForPixelTracker();
    if (tracker === null) {
      return false;
    }
    const eventId = await createPurchaseEventId(donation.token);
    if (wasPurchaseTracked(eventId)) {
      return false;
    }
    tracker(
      "track",
      "Purchase",
      { value: donation.amount, currency: "EUR" },
      { eventID: eventId },
    );
    markPurchaseTracked(eventId);
    return true;
  } catch {
    return false;
  }
}
