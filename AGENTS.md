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

- Keep the campaign as one scrolling index page with in-page navigation because the requested experience is a single fundraising landing page.
- Keep amounts and reward thresholds in browser-safe modules with tests; checkout validates them server-side before creating a charge.
- Do not record or simulate donations in the visual draft; only confirmed payment data may populate the donor feed.

## Payments

- Load the uploaded Utmify UTMs tag once after hydration and a fail-closed advertising region/privacy check; the attribution tag is not proof of a paid sale and must not replace authenticated payment confirmation.

- Keep guest checkout in a focused dialog and use server functions for charge creation and status checks, so payment credentials never enter the browser.
- Keep orders and delivery details private; public totals and opted-in names come only from the narrow aggregate RPC.
- Verify per-order capability hashes before reading payment details and confirm provider id, amount and Pix method through the authenticated provider API; webhook bodies are never payment evidence.
- Keep CPF transient and send it only to the payment provider; do not persist it in application orders.
- Reuse the checkout request capability for idempotency and never repeat a charge creation after an ambiguous provider response.
- Normalize the live KoalaPag info response's BRL amount to cents at the boundary; the observed response differs from its docs, so keep this conversion covered by a concrete test.
- Use the authenticated KoalaPag status for expiration, never infer EXPIRED from its timestamp; observed pending charges carry creation-time expiry, so show a deadline only when it is in the future.
- Treat Pix expiration as nullable metadata across creation, saved-order retrieval and status/webhook checks; the acquirer's missing or invalid deadline must not discard a valid QR code or prevent payment verification.
