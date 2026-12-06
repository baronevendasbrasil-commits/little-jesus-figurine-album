CREATE TABLE public.broski_donations (
 id uuid PRIMARY KEY,
 access_hash text NOT NULL UNIQUE,
 request_hash text NOT NULL,
 request_payload jsonb NOT NULL,
 donor_name text NOT NULL,
 donor_email text NOT NULL,
 amount_cents integer NOT NULL CHECK (amount_cents > 0 AND amount_cents <= 5000000),
 currency text NOT NULL DEFAULT 'EUR' CHECK (currency = 'EUR'),
 method text NOT NULL CHECK (method IN ('mbway','multibanco')),
 provider_id text UNIQUE,
 external_reference text NOT NULL UNIQUE,
 status text NOT NULL DEFAULT 'creating' CHECK (status IN ('creating','pending','awaiting_payment','paid','failed','expired','refunded')),
 multibanco jsonb,
 amount_refunded integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 confirmed_at timestamptz,
 last_event_created bigint NOT NULL DEFAULT 0
);
GRANT ALL ON public.broski_donations TO service_role;
ALTER TABLE public.broski_donations ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.broski_payment_events (
 id text PRIMARY KEY,
 donation_id uuid NOT NULL REFERENCES public.broski_donations(id),
 event_type text NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.broski_payment_events TO service_role;
ALTER TABLE public.broski_payment_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX broski_payment_events_donation_id_idx ON public.broski_payment_events(donation_id);
CREATE INDEX broski_donations_status_created_idx ON public.broski_donations(status,created_at);
CREATE FUNCTION public.apply_broski_event(p_event_id text,p_event_type text,p_event_created bigint,p_provider_id text,p_external_reference text,p_amount integer,p_currency text,p_method text,p_status text,p_paid_at timestamptz,p_amount_refunded integer)
RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE d public.broski_donations; inserted integer;
BEGIN
 SELECT * INTO d FROM public.broski_donations WHERE external_reference=p_external_reference FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown donation'; END IF;
 IF p_currency <> 'EUR' OR d.amount_cents <> p_amount OR d.method <> p_method OR (d.provider_id IS NOT NULL AND d.provider_id <> p_provider_id) OR p_amount_refunded < 0 OR p_amount_refunded > p_amount THEN RAISE EXCEPTION 'Payment mismatch'; END IF;
 INSERT INTO public.broski_payment_events(id,donation_id,event_type) VALUES(p_event_id,d.id,p_event_type) ON CONFLICT(id) DO NOTHING;
 GET DIAGNOSTICS inserted = ROW_COUNT;
 IF inserted=0 THEN RETURN d.status; END IF;
 IF p_event_created < d.last_event_created OR d.status='refunded' OR (d.status='paid' AND p_status<>'refunded') OR (d.status IN ('failed','expired') AND p_status NOT IN ('paid','refunded')) THEN RETURN d.status; END IF;
 IF p_status NOT IN ('pending','awaiting_payment','paid','failed','expired','refunded') THEN RAISE EXCEPTION 'Invalid status'; END IF;
 UPDATE public.broski_donations SET provider_id=p_provider_id,status=p_status,amount_refunded=p_amount_refunded,last_event_created=p_event_created,confirmed_at=CASE WHEN p_status='paid' THEN COALESCE(confirmed_at,p_paid_at,now()) ELSE confirmed_at END WHERE id=d.id;
 RETURN p_status;
END; $$;
REVOKE ALL ON FUNCTION public.apply_broski_event(text,text,bigint,text,text,integer,text,text,text,timestamptz,integer) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.apply_broski_event(text,text,bigint,text,text,integer,text,text,text,timestamptz,integer) TO service_role;
COMMENT ON TABLE public.broski_donations IS 'Private EUR donations; historical orders in other currencies are not reused.';