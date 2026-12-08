import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { needsAnswer, onConsentChange, readChoice, saveChoices } from "@/lib/consent";
import type { Purpose } from "@/lib/consent";

const purposes: Array<Purpose> = ["analytics", "advertising"];

function globalPrivacyControl(): boolean {
  return "globalPrivacyControl" in navigator && navigator.globalPrivacyControl === true;
}

export function CookieConsent(): ReactElement {
  const pathname = useLocation({ select: (location) => location.pathname });
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const policyOpen = pathname === "/privacidade";
  const blocking = open && !policyOpen;
  const privacySignal = globalPrivacyControl();

  useEffect(() => {
    let active = true;
    void needsAnswer(purposes).then((needed) => {
      if (active && needed) {
        setOpen(true);
      }
      return null;
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return onConsentChange(() => {
      if (readChoice("advertising") === "denied") {
        setAdvertising(false);
      }
      if (readChoice("analytics") === "denied") {
        setAnalytics(false);
      }
    });
  }, []);

  useEffect(() => {
    const content = document.querySelector("#site-content");
    const previousOverflow = document.body.style.overflow;
    if (blocking) {
      content?.setAttribute("inert", "");
      footerRef.current?.setAttribute("inert", "");
      document.body.style.overflow = "hidden";
    } else {
      content?.removeAttribute("inert");
      footerRef.current?.removeAttribute("inert");
    }
    return () => {
      content?.removeAttribute("inert");
      footerRef.current?.removeAttribute("inert");
      document.body.style.overflow = previousOverflow;
    };
  }, [blocking]);

  useEffect(() => {
    const panel = dialogRef.current;
    let observer: ResizeObserver | undefined;
    if (open && policyOpen && panel !== null) {
      const updatePadding = (): void => {
        document.body.style.paddingBottom = `${panel.getBoundingClientRect().height}px`;
      };
      updatePadding();
      observer = new ResizeObserver(updatePadding);
      observer.observe(panel);
    } else {
      document.body.style.paddingBottom = "";
    }
    return () => {
      observer?.disconnect();
      document.body.style.paddingBottom = "";
    };
  }, [open, policyOpen, settings]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const focusable = (): Array<HTMLElement> =>
      dialog === null
        ? []
        : Array.from(
            dialog.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          );
    function keepFocus(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const elements = focusable();
      const first = elements.at(0);
      const last = elements.at(-1);
      if (first === undefined || last === undefined) {
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    if (blocking && dialog !== null) {
      focusable().at(0)?.focus();
      document.addEventListener("keydown", keepFocus, true);
    }
    return () => {
      document.removeEventListener("keydown", keepFocus, true);
    };
  }, [blocking, settings]);

  function showSettings(): void {
    setAnalytics(readChoice("analytics") === "granted");
    setAdvertising(readChoice("advertising") === "granted");
    setSettings(true);
    setOpen(true);
  }

  function answer(choice: "granted" | "denied"): void {
    saveChoices({ analytics: choice, advertising: choice });
    setOpen(false);
    setSettings(false);
  }

  function saveSettings(): void {
    saveChoices({
      analytics: privacySignal ? "denied" : analytics ? "granted" : "denied",
      advertising: privacySignal ? "denied" : advertising ? "granted" : "denied",
    });
    setOpen(false);
    setSettings(false);
  }

  return (
    <>
      <div ref={footerRef} className="container-campaign py-6 pb-24 text-center text-xs text-muted-foreground">
        <Link to="/privacidade" className="underline">
          Privacidade e publicidade
        </Link>
        <span aria-hidden="true"> · </span>
        <button type="button" className="underline" onClick={showSettings}>
          Definições de cookies
        </button>
      </div>
      {open ? (
        <>
          {blocking ? <div className="consent-backdrop" aria-hidden="true" /> : null}
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal={blocking ? true : undefined}
            aria-labelledby="cookie-consent-title"
            aria-describedby="cookie-consent-description"
            className={policyOpen ? "consent-dialog consent-dialog--policy" : "consent-dialog"}
          >
            <div className="consent-dialog__heading">
              <span className="consent-dialog__icon" aria-hidden="true">
                <ShieldCheck size={22} />
              </span>
              <div>
                <h2 id="cookie-consent-title">
                  {settings ? "Definições de cookies" : "A sua privacidade"}
                </h2>
                <p>Escolha o que autoriza neste navegador.</p>
              </div>
            </div>
            {settings ? (
              <div className="consent-settings">
                {privacySignal ? (
                  <p role="status" className="consent-settings__notice">
                    O sinal de privacidade do seu navegador está ativo. As escolhas de medição e
                    publicidade permanecem desativadas.
                  </p>
                ) : null}
                <div className="consent-setting">
                  <div>
                    <strong>Necessários</strong>
                    <span>Sempre ativos</span>
                    <p>Incluem o cookie de alojamento que mantém a versão da página durante a visita.</p>
                  </div>
                </div>
                <div className="consent-setting">
                  <div>
                    <strong>Análise, fornecida pela Lovable</strong>
                    <p>Mede visitas, cliques e outras ações para ajudar a melhorar o site.</p>
                  </div>
                  <Switch
                    aria-label="Permitir análise"
                    checked={!privacySignal && analytics}
                    disabled={privacySignal}
                    onCheckedChange={setAnalytics}
                  />
                </div>
                <div className="consent-setting">
                  <div>
                    <strong>Publicidade, fornecida pela Utmify</strong>
                    <p>
                      Usa cookies e identificadores para relacionar visitas e donativos confirmados
                      com a divulgação da campanha.
                    </p>
                  </div>
                  <Switch
                    aria-label="Permitir publicidade"
                    checked={!privacySignal && advertising}
                    disabled={privacySignal}
                    onCheckedChange={setAdvertising}
                  />
                </div>
                <p className="consent-settings__refusal">
                  Se recusar a análise, continuamos a contar visitas sem identificar quem nos visita.
                </p>
                <button type="button" className="consent-button consent-button--save" onClick={saveSettings}>
                  Guardar escolhas
                </button>
              </div>
            ) : (
              <div id="cookie-consent-description" className="consent-copy">
                <p>
                  Contamos as visitas sem identificar quem nos visita. Se aceitar, também medimos
                  cliques e outras ações.
                </p>
                <p>
                  Com a sua autorização, a publicidade utiliza cookies e identificadores para medir
                  a origem das visitas e os donativos confirmados, e para avaliar e otimizar a
                  divulgação da campanha.
                </p>
                <p>
                  Pode alterar ou retirar a autorização em Definições de cookies. Consulte a{" "}
                  <Link to="/privacidade" className="underline">
                    política de privacidade
                  </Link>
                  .
                </p>
                <p>Isto ajuda-nos a melhorar o site e a medir a nossa publicidade.</p>
                <div className="consent-actions">
                  <button
                    type="button"
                    className="consent-button"
                    onClick={() => {
                      answer("denied");
                    }}
                  >
                    Recusar tudo
                  </button>
                  <button
                    type="button"
                    className="consent-button"
                    onClick={() => {
                      answer("granted");
                    }}
                  >
                    Aceitar tudo
                  </button>
                </div>
                <button type="button" className="consent-settings-button" onClick={showSettings}>
                  Definições de cookies
                </button>
              </div>
            )}
          </div>
        </>
      ) : null}
    </>
  );
}
