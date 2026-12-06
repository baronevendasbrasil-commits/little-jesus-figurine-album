import { z } from "zod";

export function digits(value: string): string {
  return value.replaceAll(/\D/gu, "");
}

export function validCpf(value: string): boolean {
  const cpf = digits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/u.test(cpf)) {
    return false;
  }
  for (const length of [9, 10]) {
    let sum = 0;
    for (let index = 0; index < length; index += 1) {
      sum += Number(cpf[index]) * (length + 1 - index);
    }
    const check = (sum * 10) % 11;
    if ((check === 10 ? 0 : check) !== Number(cpf[length])) {
      return false;
    }
  }
  return true;
}

export function maskCpf(value: string): string {
  return digits(value)
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/u, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/u, "$1.$2.$3")
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/u, "$1.$2.$3-$4");
}

export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Informe seu nome completo.")
    .max(100)
    .refine((name) => name.includes(" "), "Informe nome e sobrenome."),
  cpf: z.string().max(14).refine(validCpf, "Informe um CPF válido.").transform(digits),
  email: z.email("Informe um e-mail válido.").max(254),
  phone: z
    .string()
    .max(20)
    .transform(digits)
    .pipe(z.string().regex(/^[1-9]{2}9\d{8}$/u, "Informe celular com DDD (11 dígitos).")),
});

export const addressSchema = z.object({
  recipient: z.string().trim().min(3, "Informe o destinatário.").max(100),
  cep: z.string().max(9).transform(digits).pipe(z.string().length(8, "Informe um CEP válido.")),
  street: z.string().trim().min(2, "Informe a rua.").max(150),
  number: z.string().trim().min(1, "Informe o número.").max(20),
  complement: z.string().trim().max(100),
  district: z.string().trim().min(2, "Informe o bairro.").max(100),
  city: z.string().trim().min(2, "Informe a cidade.").max(100),
  state: z
    .string()
    .regex(
      /^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/u,
      "Informe a sigla do estado.",
    ),
});

export const checkoutSchema = z
  .object({
    amount: z
      .number()
      .positive()
      .max(50_000)
      .refine(
        (amount) => Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001,
        "Use até dois centavos decimais.",
      ),
    customer: customerSchema,
    address: addressSchema.optional(),
    publicSupport: z.boolean(),
    requestId: z.uuid(),
  })
  .superRefine((input, context) => {
    if (input.amount >= 30 && input.address === undefined) {
      context.addIssue({
        code: "custom",
        path: ["address"],
        message: "Informe o endereço para receber sua lembrança.",
      });
    }
    if (input.amount < 30 && input.address !== undefined) {
      context.addIssue({
        code: "custom",
        path: ["address"],
        message: "Esta contribuição não exige endereço.",
      });
    }
  });

export const accessSchema = z.object({ token: z.uuid() });
export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

export const paymentSchema = z.object({
  id: z.string().min(1).max(100),
  amount: z.number().int().nonnegative(),
  payment_method: z.literal("pix"),
  status: z.enum([
    "PENDING",
    "PAID",
    "REFUNDED",
    "REFUSED",
    "CHARGEBACK",
    "PRECHARGEBACK",
    "EXPIRED",
    "ERROR",
    "FAILED",
  ]),
});
export type PaymentStatus = z.infer<typeof paymentSchema>["status"];
// The new acquirer can return a year-0001 placeholder instead of a deadline.
// Expiration is optional metadata; a valid Pix must remain usable without it.
export const providerCreationSchema = z.object({
  success: z.literal(true),
  data: paymentSchema.extend({
    amount: z.number().nonnegative(),
    pix: z.object({
      qr_code: z.string().min(20).max(4096),
      expiration_date: z
        .string()
        .nullish()
        .transform((value) => {
          const parsed = z.iso.datetime({ offset: true }).safeParse(value);
          return parsed.success ? parsed.data : null;
        }),
    }),
  }),
});
// The live info endpoint wraps data and returns BRL (observed on a R$30
// charge), despite the docs labelling this field as cents. Normalize at I/O.
export const providerInfoSchema = z
  .object({
    data: paymentSchema.extend({
      amount: z
        .number()
        .nonnegative()
        .transform((reais) => Math.round(reais * 100)),
    }),
    success: z.literal(true),
  })
  .transform((response) => response.data);
export type CheckoutResult = {
  token: string;
  code: string;
  expiresAt: string | null;
  status: PaymentStatus;
  amount: number;
};

export function confirmedPayment(
  payment: z.infer<typeof paymentSchema>,
  id: string,
  cents: number,
): boolean {
  return (
    payment.id === id &&
    payment.amount === cents &&
    payment.payment_method === "pix" &&
    payment.status === "PAID"
  );
}

export function verifiedPaymentStatus(
  payment: z.infer<typeof paymentSchema>,
  id: string,
  cents: number,
): PaymentStatus {
  if (payment.id !== id || payment.amount !== cents) {
    throw new Error("A confirmação do pagamento não corresponde ao pedido.");
  }
  // The provider's authenticated status is authoritative. Its expiry timestamp
  // has been observed equal to creation time even while the charge is PENDING.
  return payment.status;
}

export function futurePixExpiry(expiresAt: string | null, now: number): string | null {
  if (expiresAt === null) {
    return null;
  }
  const timestamp = Date.parse(expiresAt);
  return Number.isFinite(timestamp) && timestamp > now ? expiresAt : null;
}

export function paymentLabel(status: PaymentStatus): string {
  if (status === "PAID") {
    return "Pagamento aprovado";
  }
  if (status === "EXPIRED") {
    return "Pagamento expirado";
  }
  if (status === "PENDING") {
    return "Aguardando pagamento";
  }
  if (status === "REFUNDED") {
    return "Pagamento estornado";
  }
  return "Pagamento recusado";
}
