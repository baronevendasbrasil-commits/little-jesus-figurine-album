import { z } from "zod";
import { useEffect, useRef, useState } from "react";
import type { SubmitEvent, ReactElement } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toDataURL } from "qrcode";
import { ArrowLeft, ArrowRight, Check, Copy, Heart, LoaderCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  addressSchema,
  customerSchema,
  futurePixExpiry,
  maskCpf,
  paymentLabel,
} from "@/lib/checkout";
import type { CheckoutInput, CheckoutResult } from "@/lib/checkout";
import { startPayment, checkPayment } from "@/lib/payments.functions";
import { campaign, formatMoney, rewardFor } from "@/lib/campaign";
import jesus from "@/assets/boneco-jesus.asset.json";
import duo from "@/assets/jesus-maria.asset.json";
import album from "@/assets/album-fe.asset.json";

type Props = { amount: number; open: boolean; onOpenChange: (open: boolean) => void };
type Customer = { name: string; cpf: string; email: string; phone: string };
type Address = {
  recipient: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
};

function text(form: FormData, name: string): string {
  const value = form.get(name);
  const parsed = z.string().safeParse(value);
  return parsed.success ? parsed.data : "";
}

function Field({
  name,
  label,
  defaultValue = "",
  maxLength = 150,
  type = "text",
  required = true,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  maxLength?: number;
  type?: string;
  required?: boolean;
}): ReactElement {
  return (
    <label className="grid gap-1.5 text-xs font-semibold">
      <span>{label}</span>
      <Input
        name={name}
        defaultValue={defaultValue}
        type={type}
        required={required}
        maxLength={maxLength}
        className="h-11"
      />
    </label>
  );
}

export function DonationCheckout({
  amount: initialAmount,
  open,
  onOpenChange,
}: Props): ReactElement {
  const [amount, setAmount] = useState(initialAmount);
  const [step, setStep] = useState("customer");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [cpf, setCpf] = useState("");
  const [publicSupport, setPublicSupport] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [payment, setPayment] = useState<CheckoutResult | null>(null);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [expiry, setExpiry] = useState<string | null>(null);
  const requestId = useRef<string | null>(null);
  const create = useServerFn(startPayment);
  const check = useServerFn(checkPayment);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (payment === null) {
      setAmount(initialAmount);
    }
  }, [initialAmount, payment]);

  useEffect(() => {
    let cancelled = false;
    if (payment !== null) {
      setExpiry(futurePixExpiry(payment.expiresAt, Date.now()));
      void toDataURL(payment.code, { width: 240, margin: 2, errorCorrectionLevel: "M" })
        .then((url) => {
          if (!cancelled) {
            setQr(url);
          }
          return null;
        })
        .catch(() => {
          if (!cancelled) {
            setError("Não foi possível exibir o QR Code. Use o código copia e cola.");
          }
        });
    }
    return () => {
      cancelled = true;
    };
  }, [payment?.code, payment?.expiresAt]);

  useEffect(() => {
    let active = true;
    let running = false;
    let timer = 0;
    if (payment !== null && payment.status === "PENDING" && open) {
      timer = window.setInterval(() => {
        if (running || document.visibilityState !== "visible") {
          return;
        }
        running = true;
        void check({ data: { token: payment.token } })
          .then((updated) => {
            if (active) {
              setPayment(updated);
              setError("");
              if (updated.status === "PAID") {
                void queryClient.invalidateQueries({ queryKey: ["payment-summary"] });
              }
            }
            return null;
          })
          .catch(() => {
            if (active) {
              setError("Ainda não foi possível consultar o pagamento. Vamos tentar novamente.");
            }
          })
          .finally(() => {
            running = false;
          });
      }, 30_000);
    }
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [payment?.token, payment?.status, open, check, queryClient]);

  async function submitPayment(person: Customer, address?: Address): Promise<void> {
    setBusy(true);
    setError("");
    requestId.current ??= crypto.randomUUID();
    try {
      const input: CheckoutInput = {
        amount,
        customer: person,
        publicSupport,
        requestId: requestId.current,
      };
      if (address !== undefined) {
        input.address = address;
      }
      const result = await create({ data: input });
      setPayment(result);
      setStep("payment");
    } catch (error_) {
      setError(
        error_ instanceof Error ? error_.message : "Não foi possível gerar o Pix. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }

  function submitCustomer(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = customerSchema.safeParse({
      name: text(form, "name"),
      cpf,
      email: text(form, "email"),
      phone: text(form, "phone"),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Confira seus dados.");
      return;
    }
    setCustomer(parsed.data);
    setError("");
    if (amount >= 30) {
      setStep("address");
    } else {
      void submitPayment(parsed.data);
    }
  }

  function submitAddress(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (customer === null) {
      return;
    }
    const form = new FormData(event.currentTarget);
    const parsed = addressSchema.safeParse({
      recipient: text(form, "recipient"),
      cep: text(form, "cep"),
      street: text(form, "street"),
      number: text(form, "number"),
      complement: text(form, "complement"),
      district: text(form, "district"),
      city: text(form, "city"),
      state: text(form, "state").toUpperCase(),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Confira o endereço.");
      return;
    }
    void submitPayment(customer, parsed.data);
  }

  async function copyPix(): Promise<void> {
    if (payment === null) {
      return;
    }
    try {
      await navigator.clipboard.writeText(payment.code);
      setCopied(true);
    } catch {
      setError("Selecione o código Pix abaixo e copie manualmente.");
    }
  }

  const rewardImage = amount >= 60 ? duo.url : jesus.url;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-[calc(100%-24px)] max-h-[90dvh] overflow-y-auto rounded-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="text-primary" size={20} />{" "}
            {payment === null ? "Seu gesto faz a diferença" : "Sua contribuição por Pix"}
          </DialogTitle>
          <DialogDescription>
            {payment === null
              ? step === "address"
                ? "Entrega da sua lembrança"
                : "Dados para sua contribuição"
              : paymentLabel(payment.status)}
          </DialogDescription>
        </DialogHeader>
        {payment === null ? (
          <>
            {step === "customer" ? (
              <div className="grid grid-cols-3 gap-2">
                {campaign.amounts.map((value) => (
                  <Button
                    key={value}
                    variant={amount === value ? "amountSelected" : "amount"}
                    disabled={busy || requestId.current !== null}
                    onClick={() => {
                      setAmount(value);
                    }}
                  >
                    {formatMoney(value)}
                  </Button>
                ))}
              </div>
            ) : null}
            <div className="flex items-center gap-3 bg-secondary rounded-md p-3">
              {amount >= 30 ? (
                <img
                  src={rewardImage}
                  alt={rewardFor(amount)}
                  className="h-16 w-16 object-cover rounded-md shrink-0"
                />
              ) : null}
              {amount >= 100 ? (
                <img
                  src={album.url}
                  alt="Álbum da Fé"
                  className="h-16 w-16 object-cover rounded-md shrink-0"
                />
              ) : null}
              <div>
                <p className="text-xl font-bold text-primary">{formatMoney(amount)}</p>
                <p className="text-xs mt-1">{rewardFor(amount)}</p>
              </div>
            </div>
            {step === "customer" ? (
              <form onSubmit={submitCustomer} className="grid gap-3">
                <Field
                  name="name"
                  label="Nome completo"
                  defaultValue={customer?.name ?? ""}
                  maxLength={100}
                />
                <label className="grid gap-1.5 text-xs font-semibold">
                  CPF
                  <Input
                    name="cpf"
                    required
                    inputMode="numeric"
                    value={cpf}
                    onChange={(event) => {
                      setCpf(maskCpf(event.target.value));
                    }}
                    maxLength={14}
                    placeholder="000.000.000-00"
                    className="h-11"
                  />
                </label>
                <Field
                  name="email"
                  label="E-mail"
                  type="email"
                  defaultValue={customer?.email ?? ""}
                  maxLength={254}
                />
                <Field
                  name="phone"
                  label="Celular com DDD"
                  type="tel"
                  defaultValue={customer?.phone ?? ""}
                  maxLength={20}
                />
                <label className="flex items-start gap-2 text-xs leading-relaxed">
                  <Checkbox
                    checked={publicSupport}
                    onCheckedChange={(value) => {
                      setPublicSupport(value === true);
                    }}
                  />
                  <span>
                    Autorizo exibir meu nome e valor no mural após a confirmação da doação.
                  </span>
                </label>
                <p className="text-[11px] text-muted-foreground">
                  Seus dados são usados para o pagamento e, quando houver brinde, para a entrega.
                  Seu CPF não é armazenado nesta página.
                </p>
                <Button type="submit" variant="donate" disabled={busy}>
                  {busy ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
                  {busy
                    ? "Preparando seu Pix…"
                    : amount >= 30
                      ? "Continuar para entrega"
                      : "Gerar Pix"}
                </Button>
              </form>
            ) : (
              <form onSubmit={submitAddress} className="grid gap-3">
                <Field
                  name="recipient"
                  label="Destinatário"
                  defaultValue={customer?.name ?? ""}
                  maxLength={100}
                />
                <Field name="cep" label="CEP" maxLength={9} />
                <Field name="street" label="Rua" />
                <div className="grid grid-cols-2 gap-3">
                  <Field name="number" label="Número" maxLength={20} />
                  <Field
                    name="complement"
                    label="Complemento (opcional)"
                    maxLength={100}
                    required={false}
                  />
                </div>
                <Field name="district" label="Bairro" maxLength={100} />
                <div className="grid grid-cols-[1fr_80px] gap-3">
                  <Field name="city" label="Cidade" maxLength={100} />
                  <Field name="state" label="Estado (UF)" maxLength={2} />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Sua lembrança será preparada com carinho e enviada para o endereço informado. O
                  prazo de entrega é de até 10 dias úteis após a confirmação do pagamento e
                  validação dos dados de entrega.
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setStep("customer");
                      setError("");
                    }}
                  >
                    <ArrowLeft /> Voltar
                  </Button>
                  <Button variant="donate" type="submit" className="flex-1" disabled={busy}>
                    {busy ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
                    {busy ? "Preparando…" : "Gerar Pix"}
                  </Button>
                </div>
              </form>
            )}
          </>
        ) : (
          <div className="grid gap-4 text-center">
            <p className="text-3xl font-bold text-primary">{formatMoney(payment.amount)}</p>
            <div
              role="status"
              className="flex justify-center items-center gap-2 text-sm font-semibold text-primary"
            >
              {payment.status === "PAID" ? (
                <Check />
              ) : payment.status === "PENDING" ? (
                <LoaderCircle className="animate-spin" size={16} />
              ) : null}
              {paymentLabel(payment.status)}
            </div>
            {payment.status === "PENDING" ? (
              <>
                {qr === "" ? null : (
                  <img
                    src={qr}
                    alt="QR Code Pix da sua contribuição"
                    className="h-60 w-60 mx-auto"
                  />
                )}
                <p className="text-xs text-muted-foreground">
                  {expiry === null
                    ? "Confira a validade da cobrança no aplicativo do seu banco."
                    : `Válido até ${new Date(expiry).toLocaleString("pt-BR")}`}
                </p>
                <label className="text-left text-xs grid gap-2">
                  Código Pix copia e cola
                  <textarea
                    readOnly
                    value={payment.code}
                    rows={3}
                    className="w-full min-w-0 break-all border rounded-md p-2 text-xs bg-muted"
                    onFocus={(event) => {
                      event.target.select();
                    }}
                  />
                </label>
                <Button
                  onClick={() => {
                    void copyPix();
                  }}
                >
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Código copiado" : "Copiar código Pix"}
                </Button>
              </>
            ) : payment.status === "PAID" ? (
              <p className="text-sm leading-relaxed">
                Obrigado por fazer parte dessa corrente de amor pelo Guilherme.
                {payment.amount >= 30
                  ? " Sua lembrança será preparada para o endereço informado."
                  : ""}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Esta cobrança não está disponível para pagamento. Nenhuma doação pendente entra na
                arrecadação.
              </p>
            )}
            {payment.status === "PENDING" ? null : (
              <Button
                onClick={() => {
                  requestId.current = null;
                  setPayment(null);
                  setStep("customer");
                  setCustomer(null);
                  setCpf("");
                  setError("");
                  setCopied(false);
                  setPublicSupport(false);
                }}
              >
                Nova contribuição
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => {
                onOpenChange(false);
              }}
            >
              Fechar
            </Button>
          </div>
        )}
        {error === "" ? null : (
          <p role="alert" className="text-xs text-destructive leading-relaxed">
            {error}
          </p>
        )}
        <p className="flex justify-center gap-1.5 text-[10px] text-muted-foreground">
          <ShieldCheck size={12} /> Pagamento processado pela KoalaPag
        </p>
      </DialogContent>
    </Dialog>
  );
}
