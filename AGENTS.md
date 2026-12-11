<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Linting

The `lint` script runs ESLint, then Oxlint with the strict rule set in
`tools/oxlint/strict.ts`, which `oxlint.config.ts` loads. Run it after
changing code and fix each finding in the code: do not disable a rule, add an
ignore, or add a cast to make it pass. The set is stricter than a usual React
setup: no `as` casts, `any` or `console`; named imports, not `import * as`;
return types on exports; braces on every `if`; explicit conditions
(`value !== null`, not `value`). Some rules read types, so fix type errors
first. `oxlint.config.ts` turns off the rules the starter files and
`src/components/ui/` break as shipped: add nothing to those lists. Oxlint
skips the files Lovable Cloud and Lovable Auth generate under
`src/integrations/`. Both tools skip the Lovable Emails files
(`src/routes/lovable/email/`, `src/routes/email/unsubscribe.ts`,
`src/lib/email-templates/`), companion apps (`expo/`, `mobile/`, `desktop/`),
`.lovable/` and agent tooling folders. The script reports ESLint errors only;
formatting is a warning, which `bunx eslint .` shows and `bunx eslint --fix .`
applies. Oxlint runs only after ESLint passes. When Lovable reports a `lint`
build error, that is this script failing after your last edit. The rules
belong to this project, so change one only when the user asks for a different
standard. Only Oxlint loads `tools/oxlint/`, `@cloudflare/oxlint-config`,
`@oxlint/plugins` and `oxlint-tsgolint`, so keep them even when a tool reports
them unused.

## Campaign structure

- Keep the campaign as one scrolling index page with in-page navigation to preserve its existing layout.
- Keep donation amount validation and monetary formatting in the browser-safe campaign module with concrete tests, so future payment integrations share the same rules.
- Keep Broski calls in server-only helpers, with schema-validated guest inputs and hashed per-order capability tokens; private donor data must never be returned by public reads.
- Do not aggregate historical provider orders into the current currency; configured initial amounts are explicitly unverified.
- Preserve existing private historical orders without reading them in the donation draft, so migration cannot reinterpret past transactions.

## Advertising

- Let visitors enter directly without an automatic cookie banner; keep discreet cookie settings in the footer for separate analytics and advertising choices. Load attribution tags or capture identifiers only after explicit consent, honor Global Privacy Control, persistent choices and withdrawal, and never block donations.
- Report only Broski-confirmed paid donations to Utmify when advertising was permitted at donation time, and keep delivery receipts to prevent duplicates; keep Meta Pixel and CAPI disabled because the campaign reveals a child's health context, which consent does not make eligible.

## Broski payments

- Persist exact request bytes before calling Broski and reuse the same idempotency key for ambiguous outcomes, preventing duplicate charges.
- Verify raw-body HMAC signatures with Web Crypto and a five-minute timestamp window; apply events atomically with deduplication and terminal-state protection.
- Poll only local order status for MB WAY; Multibanco displays a final voucher without polling, respecting its returned expiry.
- Keep the payment API key and webhook signing secret separate and server-only; no browser calls to the provider.
- Keep new EUR donations separate from historical provider orders to prevent currency reinterpretation.
- Allow method or amount changes for known pending orders and provider-undone creations while retaining access to the old order and rechecking its status before replacement; keep ambiguous creations locked to the same request to prevent duplicate charges.
