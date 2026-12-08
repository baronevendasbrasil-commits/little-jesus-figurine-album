ALTER TABLE public.broski_donations
  ADD COLUMN src TEXT,
  ADD COLUMN sck TEXT,
  ADD COLUMN fbc TEXT,
  ADD COLUMN fbp TEXT,
  ADD COLUMN tracking_allowed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN client_user_agent TEXT,
  ADD COLUMN client_ip_address TEXT,
  ADD COLUMN utmify_reported_at TIMESTAMPTZ,
  ADD COLUMN meta_reported_at TIMESTAMPTZ,
  ADD COLUMN utmify_report_error TEXT,
  ADD COLUMN meta_report_error TEXT;

UPDATE public.broski_donations
SET tracking_allowed = true
WHERE utm_source IS NOT NULL
   OR utm_medium IS NOT NULL
   OR utm_campaign IS NOT NULL
   OR utm_content IS NOT NULL
   OR utm_term IS NOT NULL;