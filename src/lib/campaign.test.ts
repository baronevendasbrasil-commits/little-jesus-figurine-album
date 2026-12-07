import { describe, expect, it } from "vitest";
import {
  campaign,
  donationThankYou,
  donationTiers,
  featuredDonationTier,
  formatMoney,
  progressPercent,
  remainingAmount,
  tierForAmount,
  validDonationAmount,
} from "./campaign";

describe("Regras dos donativos", () => {
  it("apresenta euros com a formatação de Portugal", () => {
    expect(formatMoney(75.5)).toBe("75,50\u00A0€");
    expect(formatMoney(10)).toBe("10,00\u00A0€");
  });
  it("mantém os seis montantes em euros, por ordem crescente", () => {
    expect(campaign.amounts).toEqual([20, 35, 50, 100, 200, 300]);
  });
  it("acompanha cada montante com a frase escolhida pela família", () => {
    expect(tierForAmount(20)?.phrase).toBe(
      "Um pequeno gesto que chega ao coração do Guilherme.",
    );
    expect(tierForAmount(35)?.phrase).toBe(
      "Mesmo os pequenos donativos ajudam, cada euro conta.",
    );
    expect(tierForAmount(50)?.phrase).toBe("Ajuda a comprar medicamentos essenciais.");
    expect(tierForAmount(100)?.phrase).toBe(
      "Aproxima o Guilherme de ser uma criança saudável com o tratamento recomendado.",
    );
    expect(tierForAmount(200)?.phrase).toBe("Dá esperança e contribui para salvar vidas.");
    expect(tierForAmount(300)?.phrase).toBe("Só o anjo que salva a vida do Guilherme.");
    expect(tierForAmount(75)).toBeNull();
  });
  it("marca 100,00 € como o montante mais escolhido", () => {
    expect(donationTiers.filter((tier): boolean => tier.featured).map((tier): number => tier.amount)).toEqual([100]);
    expect(featuredDonationTier().amount).toBe(100);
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
  it("agradece com uma mensagem sentimental após o pagamento", () => {
    expect(donationThankYou.title).toBe("Obrigado, do fundo do coração.");
    expect(donationThankYou.message).toContain("O Guilherme vai ficar muito feliz");
    expect(donationThankYou.message).toContain("faz a diferença");
    expect(donationThankYou.blessing).toBe("Que este gesto lhe volte em dobro.");
  });
});
