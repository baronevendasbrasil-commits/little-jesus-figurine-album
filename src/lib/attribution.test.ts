import { describe, expect, it } from "vitest";
import { parseAttribution } from "./attribution";

describe("origem publicitária", () => {
  it("captura os cinco UTMs e os identificadores de clique, sem dados privados", () => {
    expect(
      parseAttribution(
        "?utm_source=facebook&utm_medium=paid_social&utm_campaign=alcance&utm_content=video-1&utm_term=solidariedade&src=origem&sck=campanha&email=privado%40exemplo.pt&fbclid=identificador",
        1_796_827_200_000,
      ),
    ).toEqual({
      utm_source: "facebook",
      utm_medium: "paid_social",
      utm_campaign: "alcance",
      utm_content: "video-1",
      utm_term: "solidariedade",
      src: "origem",
      sck: "campanha",
      fbc: "fb.1.1796827200000.identificador",
    });
  });

  it("descodifica os valores e conserva apenas os parâmetros presentes", () => {
    expect(parseAttribution("?utm_source=Instagram%20Ads&utm_campaign=Mais%20pessoas")).toEqual({
      utm_source: "Instagram Ads",
      utm_campaign: "Mais pessoas",
    });
  });

  it("não cria uma origem vazia nem aceita campos fora da configuração", () => {
    expect(parseAttribution("?utm_source=&utm_medium=%20%20")).toBeUndefined();
    expect(parseAttribution("?source=facebook&campaign=alcance")).toBeUndefined();
  });

  it("conserva o identificador da Meta sem descodificar ou alterar o clique", () => {
    expect(parseAttribution("?fbclid=AbC%2F123%3D", 1000)?.fbc).toBe("fb.1.1000.AbC/123=");
  });
});
