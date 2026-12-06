import { createServerFn } from "@tanstack/react-start";
import { accessSchema, checkoutSchema } from "./checkout";
import { createPayment, refreshPayment } from "./payments.server";

export const startPayment = createServerFn({ method: "POST" })
  .validator(checkoutSchema)
  .handler(({ data }) => createPayment(data));
export const checkPayment = createServerFn({ method: "POST" })
  .validator(accessSchema)
  .handler(({ data }) => refreshPayment(data.token));
