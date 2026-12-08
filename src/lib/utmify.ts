import { canTrack } from "./consent";
import { captureAttribution } from "./attribution";

let installation: Promise<void> | undefined;

async function install(): Promise<void> {
  if (
    !(await canTrack("advertising")) ||
    document.querySelector("script[data-campaign-utmify]") !== null
  ) {
    return;
  }
  captureAttribution();
  const script = document.createElement("script");
  script.src = "https://cdn.utmify.com.br/scripts/utms/latest.js";
  script.async = true;
  script.defer = true;
  script.dataset["utmifyPreventXcodSck"] = "";
  script.dataset["utmifyPreventSubids"] = "";
  script.dataset["campaignUtmify"] = "";
  document.head.append(script);
}

export function installUtmify(): Promise<void> {
  installation ??= install().finally(() => {
    installation = undefined;
  });
  return installation;
}
