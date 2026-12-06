import { describe, expect, it } from "vitest";
import {
  campaign,
  formatMoney,
  progressPercent,
  remainingAmount,
  validDonationAmount,
} from "./campaign";

describe("Regras dos donativos", () => {
  it("apresenta euros com a formatação de Portugal", () => {
    expect(formatMoney(75.5)).toBe("75,50\u00A0€");
    expect(formatMoney(10)).toBe("10,00\u00A0€");
  });
  it("mantém os seis montantes em euros", () => {
    expect(campaign.amounts).toEqual([10, 20, 30, 50, 60, 100]);
  });
  it("aceita montantes livres sem escalões de recompensas", () => {
    for (const amount of [0.01, 10.5, 29, 30, 59, 60, 99, 100, 50_000]) {
      expect(validDonationAmount(amount)).toBe(true);
    }
  });
  it("recusa montantes inválidos ou frações de cêntimo", () => {
    for (const amount of [0, -1, 10.555, 50_000.01, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(validDonationAmount(amount)).toBe(false);
    }
  });
  it("não inventa donativos confirmados", () => {
    expect(campaign.confirmedDonors).toBeNull();
  });
  it("mantém os montantes configurados sem os apresentar como pagamentos confirmados", () => {
    expect(campaign.goal).toBe(50_000);
    expect(campaign.raised).toBe(8500);
    expect(progressPercent(campaign.raised, campaign.goal)).toBe(17);
  });
  it("mostra quanto falta para o objetivo sem valores negativos", () => {
    expect(remainingAmount(8500, 50_000)).toBe(41_500);
    expect(remainingAmount(50_000, 50_000)).toBe(0);
    expect(remainingAmount(60_000, 50_000)).toBe(0);
  });
});
