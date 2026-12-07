export type DonationTier = {
  amount: number;
  // Frase que acompanha o montante, em português de Portugal.
  phrase: string;
  featured: boolean;
};

// Montantes sugeridos e as suas frases, na moeda e no português da campanha.
export const donationTiers: Array<DonationTier> = [
  {
    amount: 20,
    phrase: "Um pequeno gesto que chega ao coração do Guilherme.",
    featured: false,
  },
  {
    amount: 35,
    phrase: "Mesmo os pequenos donativos ajudam, cada euro conta.",
    featured: false,
  },
  {
    amount: 50,
    phrase: "Ajuda a comprar medicamentos essenciais.",
    featured: false,
  },
  {
    amount: 100,
    phrase:
      "Aproxima o Guilherme de ser uma criança saudável com o tratamento recomendado.",
    featured: true,
  },
  {
    amount: 200,
    phrase: "Dá esperança e contribui para salvar vidas.",
    featured: false,
  },
  {
    amount: 300,
    phrase: "Só o anjo que salva a vida do Guilherme.",
    featured: false,
  },
];

export const campaign = {
  goal: 50_000,
  raised: 8500,
  confirmedDonors: null,
  // Pessoas já alcançadas pela campanha, número informado pela família.
  // Substituir pelo total confirmado quando os pagamentos estiverem abertos.
  donorCount: 1750,
  amounts: donationTiers.map((tier): number => tier.amount),
};

export function tierForAmount(amount: number): DonationTier | null {
  return donationTiers.find((tier): boolean => tier.amount === amount) ?? null;
}

export function featuredDonationTier(): DonationTier {
  const featured = donationTiers.find((tier): boolean => tier.featured);
  if (featured === undefined) {
    throw new Error("A campanha tem de ter um montante mais escolhido.");
  }
  return featured;
}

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

// Mensagem sentimental mostrada depois de o pagamento ser confirmado.
export const donationThankYou = {
  title: "Obrigado, do fundo do coração.",
  message:
    "O Guilherme vai ficar muito feliz quando souber. O seu donativo faz a diferença: é mais um passo para ele chegar ao tratamento que precisa.",
  blessing: "Que este gesto lhe volte em dobro.",
};
