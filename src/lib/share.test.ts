import { describe, expect, it } from "vitest";
import { emailShareUrl, facebookShareUrl, shareMessage, whatsAppShareUrl } from "./share";

const url = "https://todosporguilherme.site/";

describe("Ligações de partilha", () => {
  it("escreve a mensagem com a endereço da campanha", () => {
    expect(shareMessage(url)).toBe(
      "Vamos juntos ajudar o Guilherme! Conheça esta corrente de amor: https://todosporguilherme.site/",
    );
  });
  it("codifica a mensagem no WhatsApp", () => {
    expect(whatsAppShareUrl(url)).toBe(
      `https://wa.me/?text=${encodeURIComponent(shareMessage(url))}`,
    );
  });
  it("codifica a endereço no Facebook", () => {
    expect(facebookShareUrl(url)).toBe(
      "https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Ftodosporguilherme.site%2F",
    );
  });
  it("prepara um e-mail com assunto e corpo", () => {
    expect(emailShareUrl(url)).toContain("subject=Todos%20pelo%20Guilherme");
    expect(emailShareUrl(url)).toContain(encodeURIComponent(shareMessage(url)));
  });
});
