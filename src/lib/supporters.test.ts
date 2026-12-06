import { describe, expect, it } from "vitest";
import {
  demonstrationSupporters,
  familySupporters,
  hasConfirmedAmount,
  supportMessageAt,
  supporterAt,
  supporterHeadline,
  supporterInitials,
  supporterTotal,
  supporters,
  supportMessages,
} from "./supporters";
import type { Supporter } from "./supporters";

const people: Array<Supporter> = [
  { name: "Ana Beatriz Souza", amount: 30, message: "Fiz a minha parte." },
  { name: "Carlos Henrique", amount: null, message: null },
  { name: "Dona Marta", amount: 100, message: "De coração." },
];

const authorizedMessages: Array<string> = [
  "Que Deus abençoe o Guilherme e dê muita força a ele e a toda a sua família. Estamos em oração! ❤️",
  "Todas as crianças merecem viver com saúde e esperança. Que esta corrente de solidariedade alcance o seu objetivo!",
  "Que Jesus esteja sempre ao lado do Guilherme, a trazer força, proteção e dias melhores. 🙏",
  "A minha contribuição é de coração. Desejo muita força a esta família neste caminho!",
];

describe("Mural de apoio", () => {
  it("traz os quatro nomes informados pela família", () => {
    expect(familySupporters.map((person: Supporter) => person.name)).toEqual([
      "Gabriel",
      "Matheus",
      "Luana",
      "Roberta",
    ]);
  });
  it("traz os quatro nomes de demonstração na ordem informada", () => {
    expect(demonstrationSupporters.map((person: Supporter) => person.name)).toEqual([
      "Maria Eduarda",
      "João Pedro",
      "Ana Carolina",
      "Carlos Henrique",
    ]);
  });
  it("dá a cada demonstração a frase autorizada, uma para cada nome", () => {
    expect(demonstrationSupporters.map((person: Supporter) => person.message)).toEqual(
      authorizedMessages,
    );
    expect(demonstrationSupporters.length).toBe(4);
  });
  it("mostra no mural só quem tem frase autorizada", () => {
    expect(demonstrationSupporters.length).toBe(4);
    for (const person of demonstrationSupporters) {
      expect(person.message).not.toBeNull();
      expect(person.amount).toBeNull();
    }
  });
  it("mantém os quatro nomes da família só nos avisos, sem frase", () => {
    const muralNames = demonstrationSupporters.map((person: Supporter) => person.name);
    for (const person of familySupporters) {
      expect(person.message).toBeNull();
      expect(muralNames).not.toContain(person.name);
    }
    expect(supporters.length).toBe(8);
    expect(hasConfirmedAmount(supporters)).toBe(false);
  });
  it("não avisa doação quando ainda não há ninguém confirmado", () => {
    expect(supporterAt(0, [])).toBeNull();
    expect(supporterAt(7, [])).toBeNull();
  });
  it("volta ao primeiro quando a lista termina", () => {
    expect(supporterAt(0, people)?.name).toBe("Ana Beatriz Souza");
    expect(supporterAt(3, people)?.name).toBe("Ana Beatriz Souza");
    expect(supporterAt(-1, people)?.name).toBe("Dona Marta");
  });
  it("soma apenas valores confirmados", () => {
    expect(supporterTotal(people)).toBe(130);
    expect(supporterTotal([])).toBe(0);
    expect(hasConfirmedAmount(people)).toBe(true);
  });
  it("diz faz parte desta corrente quando não há valor", () => {
    expect(
      supporterHeadline(people[1] ?? { name: "", amount: null, message: null }, "60,00 €"),
    ).toBe("Carlos Henrique faz parte desta corrente");
    expect(
      supporterHeadline(people[0] ?? { name: "", amount: null, message: null }, "30,00 €"),
    ).toBe("Ana Beatriz Souza doou 30,00 €");
  });
  it("reaproveita as frases de apoio em ordem", () => {
    expect(supportMessageAt(0)).toBe(supportMessages[0]);
    expect(supportMessageAt(supportMessages.length)).toBe(supportMessages[0]);
    expect(supportMessageAt(2).length).toBeGreaterThan(10);
  });
  it("forma iniciais para o retrato de quem ajudou", () => {
    expect(supporterInitials("Ana Beatriz Souza")).toBe("AS");
    expect(supporterInitials("Carlos")).toBe("C");
    expect(supporterInitials("   ")).toBe("?");
  });
});
