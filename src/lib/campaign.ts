export const campaign = {
  goal: 50_000,
  raised: 8500,
  confirmedDonors: null,
  // Pessoas já alcançadas pela campanha, número informado pela família.
  // Substituir pelo total confirmado quando os pagamentos estiverem abertos.
  donorCount: 1750,
  amounts: [10, 20, 30, 50, 60, 100],
};

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function validDonationAmount(amount: number): boolean {
  return (
    Number.isFinite(amount) &&
    amount > 0 &&
    amount <= campaign.goal &&
    Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001
  );
}

export function progressPercent(raised: number, goal: number): number {
  if (goal <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round((raised / goal) * 100)));
}

// Falta para o objetivo, a partir dos montantes configurados.
// Nunca negativo: se a meta for ultrapassada, mostra 0,00 €.
export function remainingAmount(raised: number, goal: number): number {
  return Math.max(0, goal - raised);
}

export function donorCountLabel(count: number): string {
  const formatted = new Intl.NumberFormat("pt-PT").format(count);
  return `Mais de ${formatted} pessoas já fizeram o seu donativo`;
}
