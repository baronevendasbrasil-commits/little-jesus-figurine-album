import { createServerFn } from "@tanstack/react-start";
import { donationAccessSchema, donationSchema } from "./broski";
import { broskiReady, createDonation, readDonation, resumeDonation } from "./broski.server";

export const paymentConfiguration = createServerFn({ method: "GET" }).handler(() => ({
  ready: broskiReady(),
}));
export const startDonation = createServerFn({ method: "POST" })
  .validator(donationSchema)
  .handler(({ data }) => createDonation(data));
export const checkDonation = createServerFn({ method: "POST" })
  .validator(donationAccessSchema)
  .handler(({ data }) => readDonation(data.token));
export const retryDonation = createServerFn({ method: "POST" })
  .validator(donationAccessSchema)
  .handler(({ data }) => resumeDonation(data.token));
