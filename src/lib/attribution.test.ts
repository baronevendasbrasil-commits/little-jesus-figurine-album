import { describe, expect, it } from "vitest";
import { parseAttribution } from "./attribution";

describe("origem publicitária", () => {
  it("captura exatamente os cinco parâmetros UTM pedidos", () => {
    expect(
      parseAttribution(
        "?utm_source=facebook&utm_medium=paid_social&utm_campaign=alcance&utm_content=video-1&utm_term=solidariedade&email=privado%40exemplo.pt&fbclid=identificador",
      ),
    ).toEqual({
      utm_source: "facebook",
      utm_medium: "paid_social",
      utm_campaign: "alcance",
      utm_content: "video-1",
      utm_term: "solidariedade",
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
});
