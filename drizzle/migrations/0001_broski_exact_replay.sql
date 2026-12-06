ALTER TABLE public.broski_donations ADD COLUMN request_body text;
CREATE OR REPLACE FUNCTION public.apply_broski_event(p_event_id text,p_event_type text,p_event_created bigint,p_provider_id text,p_external_reference text,p_amount integer,p_currency text,p_method text,p_status text,p_paid_at timestamptz,p_amount_refunded integer)
RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE d public.broski_donations; inserted integer;
BEGIN
 SELECT * INTO d FROM public.broski_donations WHERE external_reference=p_external_reference FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown donation'; END IF;
 IF p_currency <> 'EUR' OR d.amount_cents <> p_amount OR d.method <> p_method OR (d.provider_id IS NOT NULL AND d.provider_id <> p_provider_id) OR p_amount_refunded < 0 OR p_amount_refunded > p_amount THEN RAISE EXCEPTION 'Payment mismatch'; END IF;
 INSERT INTO public.broski_payment_events(id,donation_id,event_type) VALUES(p_event_id,d.id,p_event_type) ON CONFLICT(id) DO NOTHING;
 GET DIAGNOSTICS inserted = ROW_COUNT;
 IF inserted=0 THEN RETURN d.status; END IF;
 IF p_event_created < d.last_event_created OR d.status IN ('refunded','failed','expired') OR (d.status='paid' AND p_status<>'refunded') THEN RETURN d.status; END IF;
 IF p_status NOT IN ('pending','awaiting_payment','paid','failed','expired','refunded') THEN RAISE EXCEPTION 'Invalid status'; END IF;
 UPDATE public.broski_donations SET provider_id=p_provider_id,status=p_status,amount_refunded=p_amount_refunded,last_event_created=p_event_created,confirmed_at=CASE WHEN p_status='paid' THEN COALESCE(confirmed_at,p_paid_at,now()) ELSE confirmed_at END WHERE id=d.id;
 RETURN p_status;
END; $$;
REVOKE ALL ON FUNCTION public.apply_broski_event(text,text,bigint,text,text,integer,text,text,text,timestamptz,integer) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.apply_broski_event(text,text,bigint,text,text,integer,text,text,text,timestamptz,integer) TO service_role;