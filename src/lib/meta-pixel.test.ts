import { describe, expect, it } from "vitest";
import type { DonationStatus } from "./broski";
import { isConfirmedDonation } from "./meta-pixel";
import { metaCampaignEligible } from "./marketing";

describe("Meta Pixel purchase gate", () => {
  it("mantém a Meta desativada numa campanha com contexto de saúde infantil, mesmo havendo consentimento", () => {
    expect(metaCampaignEligible).toBe(false);
  });

  it("only accepts a donation marked paid by the server", () => {
    expect(isConfirmedDonation({ status: "paid" })).toBe(true);
    const unconfirmedStatuses: Array<DonationStatus> = [
      "creating",
      "pending",
      "awaiting_payment",
      "failed",
      "expired",
      "refunded",
    ];
    for (const status of unconfirmedStatuses) {
      expect(isConfirmedDonation({ status })).toBe(false);
    }
  });
});
