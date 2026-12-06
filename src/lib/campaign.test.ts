import { describe, expect, it } from "vitest";
import { campaign, donorCountLabel, formatMoney, progressPercent, rewardFor } from "./campaign";

describe("Regras da campanha", () => {
  it("preserva os centavos do valor escolhido", () => {
    expect(formatMoney(75.5)).toBe("R$\u00A075,50");
  });
  it("define meta de R$ 50.000", () => {
    expect(campaign.goal).toBe(50_000);
  });
  it("começa com R$ 8.500 configurados", () => {
    expect(campaign.raised).toBe(8500);
    expect(progressPercent(campaign.raised, campaign.goal)).toBe(17);
  });
  it("oferece os seis valores solicitados", () => {
    expect(campaign.amounts).toEqual([10, 20, 30, 50, 60, 100]);
  });
  it("oferece Jesus a partir de R$ 30", () => {
    expect(rewardFor(29)).toBe("Seu gesto de solidariedade");
    expect(rewardFor(30)).toBe("Bonequinho de Jesus");
  });
  it("oferece Jesus e Maria a partir de R$ 60", () => {
    expect(rewardFor(59)).toBe("Bonequinho de Jesus");
    expect(rewardFor(60)).toBe("Bonequinhos de Jesus e Maria");
  });
  it("inclui álbum a partir de R$ 100", () => {
    expect(rewardFor(99)).toBe("Bonequinhos de Jesus e Maria");
    expect(rewardFor(100)).toBe("Bonequinhos de Jesus e Maria + Álbum da Fé");
  });
  it("não inventa colaboradores confirmados", () => {
    expect(campaign.confirmedDonors).toBeNull();
  });
  it("informa mais de 1.750 pessoas doando", () => {
    expect(campaign.donorCount).toBe(1750);
    expect(donorCountLabel(campaign.donorCount)).toBe(
      "Mais de 1.750 pessoas já fizeram sua doação",
    );
  });
});
