import { useEffect, useRef, useState } from "react";
import type { ReactElement, SubmitEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Heart, ArrowRight, ArrowLeft, Check, Copy, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { donationThankYou, donationTiers, formatMoney, tierForAmount } from "@/lib/campaign";
import { readAttribution } from "@/lib/attribution";
import { trackConfirmedPurchase, trackInitiateCheckout } from "@/lib/meta-pixel";
import { canTrack, onConsentChange } from "@/lib/consent";
import {
  canChangeDonationMethod,
  canReplaceDonationSelection,
  donationSchema,
  donationStatusLabel,
  normalizePhone,
} from "@/lib/broski";
import type { DonationInput, DonationResult } from "@/lib/broski";
import {
  checkDonation,
  paymentConfiguration,
  startDonation,
  retryDonation,
} from "@/lib/broski.functions";
import mbway from "@/assets/mbway.asset.json";
import multibanco from "@/assets/multibanco.asset.json";

type Props = {
  amount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAmountChange: (amount: number) => void;
};
const storageKey = "guilherme-broski-donation";

export function DonationDialog({ amount, open, onOpenChange, onAmountChange }: Props): ReactElement {
  const [method, setMethod] = useState<"mbway" | "multibanco">("mbway");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [donation, setDonation] = useState<DonationResult | null>(null);
  const [changingMethod, setChangingMethod] = useState(false);
  const [now, setNow] = useState(0);
  const [retryAt, setRetryAt] = useState(0);
  const [copied, setCopied] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [trackingAllowed, setTrackingAllowed] = useState(false);
  const pendingInput = useRef<DonationInput | null>(null);
  const checkoutEventSent = useRef(false);
  const create = useServerFn(startDonation);
  const check = useServerFn(checkDonation);
  const configuration = useServerFn(paymentConfiguration);
  const retry = useServerFn(retryDonation);

  useEffect((): (() => void) | undefined => {
    if (!open) {
      checkoutEventSent.current = false;
      return undefined;
    }
    if (!checkoutEventSent.current) {
      checkoutEventSent.current = true;
      void trackInitiateCheckout();
    }
    let active = true;
    setNow(Date.now());
    setTrackingAllowed(false);
    const updateTracking = (): void => {
      void canTrack("advertising").then((allowed) => {
        if (active) {
          setTrackingAllowed(allowed);
        }
        return null;
      });
    };
    updateTracking();
    const unsubscribeConsent = onConsentChange(updateTracking);
    void configuration()
      .then((config) => {
        if (active) {
          setReady(config.ready);
        }
        return null;
      })
      .catch(() => {
        if (active) {
          setReady(false);
        }
      });
    const token = sessionStorage.getItem(storageKey);
    if (token !== null) {
      setRecovering(true);
      void check({ data: { token } })
        .then((saved) => {
          if (active) {
            setDonation(saved);
            setChangingMethod(false);
            setMethod(saved.method);
            setRecovering(false);
          }
          return null;
        })
        .catch(() => {
          if (active) {
            setError(
              "Não foi possível recuperar o pedido anterior. Aguarde antes de iniciar outro pagamento.",
            );
          }
        });
    }
    return () => {
      active = false;
      unsubscribeConsent();
    };
  }, [open, configuration, check]);

  useEffect((): (() => void) | undefined => {
    if (!open) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [open]);

  const timedOut =
    donation !== null &&
    donation.method === "mbway" &&
    now - Date.parse(donation.createdAt) >= 5 * 60 * 1000;
  useEffect((): (() => void) | undefined => {
    if (
      !open ||
      donation === null ||
      donation.method !== "mbway" ||
      donation.status !== "pending" ||
      timedOut
    ) {
      return undefined;
    }
    let active = true;
    let running = false;
    const timer = window.setInterval(() => {
      if (running || document.visibilityState !== "visible") {
        return;
      }
      running = true;
      void check({ data: { token: donation.token } })
        .then((saved) => {
          if (active) {
            setDonation(saved);
            setError("");
          }
          return null;
        })
        .catch(() => {
          if (active) {
            setError("Ainda não foi possível consultar a confirmação. Vamos tentar novamente.");
          }
        })
        .finally(() => {
          running = false;
        });
    }, 2500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [donation?.token, donation?.method, donation?.status, open, timedOut, check]);

  async function send(input: DonationInput): Promise<void> {
    setBusy(true);
    setError("");
    try {
      sessionStorage.setItem(storageKey, input.token);
      const result = await create({ data: input });
      if (result.ok) {
        setDonation(result.donation);
        setChangingMethod(false);
        sessionStorage.setItem(storageKey, result.donation.token);
        pendingInput.current = null;
      } else {
        setError(result.message);
        setRetryAt(Date.now() + result.retryAfter * 1000);
        if (result.creationError === "payment_failed") {
          const saved = await check({ data: { token: input.token } });
          setDonation(saved);
          setChangingMethod(false);
          pendingInput.current = null;
        } else if (!result.retrySame) {
          pendingInput.current = null;
          if (changingMethod && donation !== null) {
            sessionStorage.setItem(storageKey, donation.token);
          } else {
            sessionStorage.removeItem(storageKey);
          }
        }
      }
    } catch {
      setError(
        "Não foi possível obter a resposta. Consulte o mesmo pedido antes de iniciar outra cobrança.",
      );
      setRetryAt(Date.now() + 5000);
    } finally {
      setBusy(false);
    }
  }

  async function changeAndSend(input: DonationInput, previous: DonationResult): Promise<void> {
    setBusy(true);
    setError("");
    try {
      const saved = await check({ data: { token: previous.token } });
      setDonation(saved);
      if (!canReplaceDonationSelection(saved, input.amount, input.method)) {
        setChangingMethod(false);
        return;
      }
      pendingInput.current = input;
      await send(input);
    } catch {
      setError(
        "Não foi possível consultar o pedido anterior. Tente novamente antes de mudar o método ou o montante.",
      );
    } finally {
      setBusy(false);
    }
  }

  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (busy || recovering || !ready || Date.now() < retryAt) {
      return;
    }
    if (pendingInput.current !== null) {
      void send(pendingInput.current);
      return;
    }
    if (changingMethod && donation !== null && !canReplaceDonationSelection(donation, amount, method)) {
      return;
    }
    const input: DonationInput = {
      token: crypto.randomUUID(),
      amount,
      name,
      email,
      method,
      tracking_allowed: trackingAllowed,
    };
    if (method === "mbway") {
      input.phone = normalizePhone(phone);
    }
    const attribution = readAttribution();
    if (attribution !== undefined) {
      input.attribution = attribution;
    }
    const parsed = donationSchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Verifique os dados.");
      return;
    }
    if (changingMethod && donation !== null) {
      void changeAndSend(parsed.data, donation);
    } else {
      pendingInput.current = parsed.data;
      void send(parsed.data);
    }
  }

  async function refresh(): Promise<void> {
    if (donation === null) {
      return;
    }
    setBusy(true);
    try {
      setDonation(await check({ data: { token: donation.token } }));
      setError("");
    } catch {
      setError("Não foi possível consultar o pagamento. Tente novamente mais tarde.");
    } finally {
      setBusy(false);
    }
  }

  async function resume(): Promise<void> {
    if (donation === null) {
      return;
    }
    setBusy(true);
    try {
      const outcome = await retry({ data: { token: donation.token } });
      if (outcome.ok) {
        setDonation(outcome.donation);
        setError("");
      } else {
        setError(outcome.message);
        setRetryAt(Date.now() + outcome.retryAfter * 1000);
        if (outcome.creationError !== undefined) {
          setDonation({ ...donation, creationError: outcome.creationError });
        }
        if (!outcome.retrySame) {
          sessionStorage.removeItem(storageKey);
          pendingInput.current = null;
          setDonation(null);
          setChangingMethod(false);
          setRecovering(false);
        }
      }
    } catch {
      setError("Aguarde antes de tentar recuperar o mesmo pedido.");
    } finally {
      setBusy(false);
    }
  }

  function restart(): void {
    sessionStorage.removeItem(storageKey);
    setDonation(null);
    pendingInput.current = null;
    setError("");
    setCopied(false);
    setRetryAt(0);
    setChangingMethod(false);
    setRecovering(false);
  }

  const voucher = donation?.voucher ?? null;
  const choosingMethod =
    changingMethod &&
    donation !== null &&
    canChangeDonationMethod(donation.status, donation.creationError);
  const displayedAmount = choosingMethod ? amount : (donation?.amount ?? amount);
  const selectedTier = tierForAmount(displayedAmount);
  const voucherExpired = voucher !== null && now >= Date.parse(voucher.expires_at);
  const terminal =
    donation !== null && ["paid", "failed", "expired", "refunded"].includes(donation.status);

  useEffect(() => {
    if (donation !== null && donation.status === "paid") {
      void trackConfirmedPurchase(donation);
    }
  }, [donation?.status, donation?.token, donation?.amount]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-[calc(100%-24px)] max-h-[90dvh] overflow-y-auto rounded-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-4">
            <Heart className="text-primary shrink-0" size={20} /> O seu gesto faz a diferença
          </DialogTitle>
          <DialogDescription>
            {donation === null || choosingMethod
              ? "Um donativo para apoiar o Guilherme."
              : donation.creationError === "payment_failed"
                ? "Pagamento não iniciado"
                : donationStatusLabel(donation.status)}
          </DialogDescription>
        </DialogHeader>
        <p className="text-3xl font-bold text-primary">{formatMoney(displayedAmount)}</p>
        {selectedTier === null ? null : (
          <p className="text-xs text-muted-foreground -mt-1">{selectedTier.phrase}</p>
        )}
        {donation === null || choosingMethod ? (
          <form onSubmit={submit} className="grid gap-4">
            {choosingMethod && donation !== null ? (
              <div className="grid gap-2">
                <p role="status" className="text-xs text-muted-foreground">
                  {donation.creationError === "payment_failed"
                    ? "A tentativa anterior não gerou pagamento nem efetuou qualquer cobrança. Pode mudar o método e o montante."
                    : donation.method === "mbway"
                      ? "O pedido anterior não foi cancelado. Antes de mudar o método ou o montante, recuse esse pedido na aplicação MB WAY. Pague apenas o novo pedido."
                      : "A referência anterior não foi cancelada. Se mudar o método ou o montante, não pague a referência anterior. Pague apenas o novo pedido."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy || pendingInput.current !== null}
                  onClick={() => {
                    setChangingMethod(false);
                    setError("");
                    setRetryAt(0);
                  }}
                >
                  <ArrowLeft size={16} /> Voltar ao pedido anterior
                </Button>
              </div>
            ) : null}
            <fieldset
              disabled={busy || recovering || pendingInput.current !== null}
              className="grid gap-4"
            >
              <fieldset className="grid gap-2">
                <legend className="text-xs font-semibold mb-2">Montante do donativo</legend>
                <div className="grid grid-cols-3 gap-2">
                  {donationTiers.map((tier) => (
                    <Button
                      key={tier.amount}
                      type="button"
                      variant={amount === tier.amount ? "amountSelected" : "amount"}
                      aria-pressed={amount === tier.amount}
                      aria-label={`Escolher ${tier.amount} euros`}
                      onClick={() => {
                        onAmountChange(tier.amount);
                        setError("");
                      }}
                    >
                      {formatMoney(tier.amount)}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Pode mudar o montante e escolher novamente o método de pagamento antes de confirmar.
                </p>
              </fieldset>
              <label className="grid gap-1.5 text-xs font-semibold">
                Nome
                <Input
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                  }}
                  required
                  maxLength={100}
                  autoComplete="name"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold">
                Endereço de e-mail
                <Input
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                  }}
                  required
                  maxLength={254}
                  type="email"
                  autoComplete="email"
                />
              </label>
              <fieldset className="grid gap-2">
                <legend className="text-xs font-semibold mb-2">Método de pagamento</legend>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={method === "mbway" ? "amountSelected" : "amount"}
                    aria-pressed={method === "mbway"}
                    aria-label="MB WAY"
                    className="h-20 flex-col gap-1"
                    onClick={() => {
                      setMethod("mbway");
                      setError("");
                    }}
                  >
                    <img src={mbway.url} alt="" className="h-7 w-auto max-w-full" />
                    MB WAY
                  </Button>
                  <Button
                    type="button"
                    variant={method === "multibanco" ? "amountSelected" : "amount"}
                    aria-pressed={method === "multibanco"}
                    aria-label="Multibanco"
                    className="h-20 flex-col gap-1"
                    onClick={() => {
                      setMethod("multibanco");
                      setError("");
                    }}
                  >
                    <img src={multibanco.url} alt="" className="h-9 w-auto max-w-full" />
                    Multibanco
                  </Button>
                </div>
              </fieldset>
              {method === "mbway" ? (
                <label className="grid gap-1.5 text-xs font-semibold">
                  Telemóvel português
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">+351</span>
                    <Input
                      value={phone}
                      onChange={(event) => {
                        setPhone(event.target.value);
                      }}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="912 345 678"
                      maxLength={16}
                      required
                      aria-label="Telemóvel português"
                    />
                  </div>
                </label>
              ) : null}
            </fieldset>
            <p className="text-[11px] text-muted-foreground">
              O nome e o e-mail são utilizados para processar o donativo. Não serão publicados no
              mural.
            </p>
            {ready ? null : (
              <p role="status" className="text-sm text-muted-foreground">
                Os pagamentos estão em configuração. Não foi efetuada qualquer cobrança.
              </p>
            )}
            <Button
              variant="donate"
              type="submit"
              disabled={
                busy ||
                recovering ||
                !ready ||
                now < retryAt ||
                (choosingMethod && pendingInput.current === null && donation !== null &&
                  !canReplaceDonationSelection(donation, amount, method))
              }
            >
              {busy ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
              {busy
                ? "A preparar o pagamento…"
                : pendingInput.current === null
                  ? "Confirmar donativo"
                  : "Consultar o mesmo pedido"}
            </Button>
            {retryAt > now ? (
              <p className="text-xs text-muted-foreground">
                Pode tentar novamente dentro de {Math.ceil((retryAt - now) / 1000)} segundos.
              </p>
            ) : null}
          </form>
        ) : donation.status === "creating" ? (
          <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
              {donation.creationError === "payment_failed"
                ? "A tentativa anterior não gerou um pagamento. Pode tentar novamente ou mudar o método e o montante."
                : "Este pedido está a ser preparado. Recupere o mesmo pedido antes de iniciar outro pagamento."}
            </p>
            <Button
              disabled={busy || now < retryAt}
              onClick={() => {
                void resume();
              }}
            >
              <RefreshCw size={16} />
              Recuperar o mesmo pedido
            </Button>
          </div>
        ) : donation.status === "paid" ? (
          <div role="status" className="donation-thanks grid gap-3 text-center">
            <div className="donation-thanks__badge mx-auto">
              <Heart className="text-primary" size={26} />
            </div>
            <h3 className="text-lg font-bold text-primary">{donationThankYou.title}</h3>
            <p className="text-sm leading-relaxed text-foreground">{donationThankYou.message}</p>
            <p className="text-sm font-semibold text-primary">{donationThankYou.blessing}</p>
          </div>
        ) : terminal || voucherExpired ? (
          <p role="status" className="text-sm text-muted-foreground">
            {donation.status === "refunded"
              ? "Este pagamento foi reembolsado."
              : "O pagamento não foi confirmado ou o prazo terminou. Pode iniciar um novo pedido."}
          </p>
        ) : donation.method === "multibanco" && voucher !== null ? (
          <div className="grid gap-4">
            <p className="text-sm font-semibold">Guarde estes dados para pagar por Multibanco.</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 text-sm border-y py-4">
              <dt className="text-muted-foreground">Entidade</dt>
              <dd className="text-right font-bold">{voucher.entity}</dd>
              <dt className="text-muted-foreground">Referência</dt>
              <dd className="text-right font-bold">{voucher.reference}</dd>
              <dt className="text-muted-foreground">Montante</dt>
              <dd className="text-right font-bold">{formatMoney(voucher.amount / 100)}</dd>
              <dt className="text-muted-foreground">Validade</dt>
              <dd className="text-right">
                {new Date(voucher.expires_at).toLocaleString("pt-PT", {
                  timeZone: "Europe/Lisbon",
                })}
              </dd>
            </dl>
            <Button
              onClick={() => {
                void navigator.clipboard
                  .writeText(
                    `Entidade: ${voucher.entity}\nReferência: ${voucher.reference}\nMontante: ${formatMoney(voucher.amount / 100)}\nValidade: ${new Date(voucher.expires_at).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" })}`,
                  )
                  .then(() => {
                    setCopied(true);
                    return null;
                  })
                  .catch(() => {
                    setError("Não foi possível copiar. Guarde os dados apresentados.");
                  });
              }}
            >
              {copied ? <Check /> : <Copy />}
              {copied ? "Dados copiados" : "Copiar dados de pagamento"}
            </Button>
            <p className="text-xs text-muted-foreground">
              O donativo só será confirmado após o pagamento. Pode fechar esta janela e pagar no seu
              banco até à data indicada.
            </p>
          </div>
        ) : (
          <div role="status" className="grid gap-3 text-center">
            {timedOut ? null : (
              <LoaderCircle className="animate-spin text-primary mx-auto" size={28} />
            )}
            <p className="font-semibold text-sm">
              {timedOut
                ? "Pagamento ainda não confirmado"
                : "Confirme o pagamento na aplicação MB WAY do seu telemóvel."}
            </p>
            <p className="text-xs text-muted-foreground">
              {timedOut
                ? "Verifique a aplicação e consulte o estado antes de iniciar outro pedido."
                : "A confirmação aparecerá aqui automaticamente. Não é necessário iniciar outro pagamento."}
            </p>
          </div>
        )}
        {error === "" ? null : (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        {donation !== null &&
        canChangeDonationMethod(donation.status, donation.creationError) &&
        !choosingMethod ? (
          <Button
            variant="outline"
            disabled={busy || recovering}
            onClick={() => {
              setMethod(donation.method);
              onAmountChange(donation.amount);
              setChangingMethod(true);
              pendingInput.current = null;
              setError("");
              setRetryAt(0);
            }}
          >
            <RefreshCw size={16} /> Alterar método ou montante
          </Button>
        ) : null}
        {donation !== null && (timedOut || terminal || voucherExpired) ? (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              void refresh();
            }}
          >
            <RefreshCw size={16} />
            Consultar estado
          </Button>
        ) : null}
        {donation !== null && (terminal || voucherExpired) ? (
          <Button onClick={restart}>Novo donativo</Button>
        ) : null}
        <Button
          variant="outline"
          onClick={() => {
            onOpenChange(false);
          }}
        >
          Voltar à campanha
        </Button>
      </DialogContent>
    </Dialog>
  );
}
