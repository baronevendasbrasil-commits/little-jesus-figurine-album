ALTER TABLE public.broski_donations
  ADD COLUMN utm_source text,
  ADD COLUMN utm_medium text,
  ADD COLUMN utm_campaign text,
  ADD COLUMN utm_content text,
  ADD COLUMN utm_term text;

COMMENT ON COLUMN public.broski_donations.utm_source IS 'Origem publicitária autorizada; apenas gestão interna, sem envio à Meta.';
COMMENT ON COLUMN public.broski_donations.utm_medium IS 'Meio publicitário autorizado; apenas gestão interna, sem envio à Meta.';
COMMENT ON COLUMN public.broski_donations.utm_campaign IS 'Campanha publicitária autorizada; apenas gestão interna, sem envio à Meta.';
COMMENT ON COLUMN public.broski_donations.utm_content IS 'Conteúdo publicitário autorizado; apenas gestão interna, sem envio à Meta.';
COMMENT ON COLUMN public.broski_donations.utm_term IS 'Termo publicitário autorizado; apenas gestão interna, sem envio à Meta.';