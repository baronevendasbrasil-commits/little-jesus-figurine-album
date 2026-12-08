import { beforeEach, describe, expect, it } from "vitest";
import { canTrack, needsAnswer, readChoice, saveChoices } from "./consent";

beforeEach(() => {
  localStorage.clear();
  window.consentAskEverywhere = true;
});

describe("consentimento de cookies", () => {
  it("bloqueia análise e publicidade antes da primeira escolha", async () => {
    expect(await needsAnswer(["analytics", "advertising"])).toBe(true);
    expect(await canTrack("analytics")).toBe(false);
    expect(await canTrack("advertising")).toBe(false);
  });

  it("aceitar publicidade não substitui uma escolha separada de análise", async () => {
    saveChoices({ advertising: "granted" });
    expect(readChoice("advertising")).toBe("granted");
    expect(readChoice("analytics")).toBeNull();
    expect(await canTrack("advertising")).toBe(true);
    expect(await canTrack("analytics")).toBe(false);
    expect(await needsAnswer(["analytics", "advertising"])).toBe(true);
  });

  it("guarda aceitação explícita e deixa de mostrar o aviso inicial", async () => {
    saveChoices({ analytics: "granted", advertising: "granted" });
    expect(await needsAnswer(["analytics", "advertising"])).toBe(false);
    expect(localStorage.getItem("cookie_consent_advertising")).toContain('"choice":"granted"');
    expect(localStorage.getItem("cookie_consent_advertising")).toContain('"notice":"2026-12-08"');
    expect(localStorage.getItem("cookie_consent_analytics")).toContain('"choice":"granted"');
  });

  it("recusar tudo mantém os dois fins desativados", async () => {
    saveChoices({ analytics: "denied", advertising: "denied" });
    expect(await canTrack("analytics")).toBe(false);
    expect(await canTrack("advertising")).toBe(false);
    expect(await needsAnswer(["analytics", "advertising"])).toBe(false);
  });

  it("uma retirada posterior bloqueia imediatamente a publicidade", async () => {
    saveChoices({ analytics: "granted", advertising: "granted" });
    saveChoices({ advertising: "denied" });
    expect(await canTrack("advertising")).toBe(false);
    expect(await canTrack("analytics")).toBe(true);
  });
});
