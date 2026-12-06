import { createServerFn } from "@tanstack/react-start";
import { donationAccessSchema, donationSchema } from "./broski";
import { broskiReady, createDonation, readDonation } from "./broski.server";

export const paymentConfiguration = createServerFn({ method: "GET" }).handler(() => ({ ready: broskiReady() }));
export const startDonation = createServerFn({ method: "POST" }).inputValidator(donationSchema).handler(({ data }) => createDonation(data));
export const checkDonation = createServerFn({ method: "POST" }).inputValidator(donationAccessSchema).handler(({ data }) => readDonation(data.token));