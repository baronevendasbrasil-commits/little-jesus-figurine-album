import { describe, expect, it } from "vitest";
import { permitsAdvertising } from "./consent";

describe("Utmify sem aviso de consentimento", () => {
  it("permite localização brasileira confirmada no domínio correto", () => {
    expect(permitsAdvertising("h=todosporguilherme.site\nloc=BR\n", "todosporguilherme.site")).toBe(
      true,
    );
  });
  it("bloqueia regiões de consentimento", () => {
    for (const country of ["PT", "DE", "GB", "CH", "CA", "NO"]) {
      expect(
        permitsAdvertising(`h=todosporguilherme.site\nloc=${country}\n`, "todosporguilherme.site"),
      ).toBe(false);
    }
  });
  it("bloqueia localização desconhecida, resposta inválida e host divergente", () => {
    for (const trace of [
      "",
      "h=todosporguilherme.site\nloc=XX",
      "h=todosporguilherme.site\nloc=T1",
      "h=outro.site\nloc=BR",
      "<html>404</html>",
    ]) {
      expect(permitsAdvertising(trace, "todosporguilherme.site")).toBe(false);
    }
  });
});
