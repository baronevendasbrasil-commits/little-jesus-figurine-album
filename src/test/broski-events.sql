-- Each test runs in a nested transaction rolled back by the sentinel exception.
-- No synthetic donation or event remains in production data.
DO $$
DECLARE token uuid := gen_random_uuid(); ref text; result text; count_events integer;
BEGIN
  ref := 'integration-test-' || token::text;
  BEGIN
    INSERT INTO public.broski_donations(id,access_hash,request_hash,request_payload,donor_name,donor_email,amount_cents,method,external_reference,status)
    VALUES(token,token::text,token::text,'{}','Teste técnico','teste@example.invalid',1000,'mbway',ref,'pending');
    SELECT public.apply_broski_event('evt-'||token,'order.paid',100,'ord-'||token,ref,1000,'EUR','mbway','paid',now(),0) INTO result;
    IF result <> 'paid' THEN RAISE EXCEPTION 'paid event not applied'; END IF;
    SELECT public.apply_broski_event('evt-'||token,'order.paid',100,'ord-'||token,ref,1000,'EUR','mbway','paid',now(),0) INTO result;
    SELECT count(*) INTO count_events FROM public.broski_payment_events WHERE donation_id=token;
    IF count_events <> 1 THEN RAISE EXCEPTION 'duplicate event recorded'; END IF;
    SELECT public.apply_broski_event('evt-late-'||token,'order.failed',101,'ord-'||token,ref,1000,'EUR','mbway','failed',now(),0) INTO result;
    IF result <> 'paid' THEN RAISE EXCEPTION 'paid status regressed'; END IF;
    BEGIN
      PERFORM public.apply_broski_event('evt-wrong-'||token,'order.paid',102,'ord-'||token,ref,10,'EUR','mbway','paid',now(),0);
      RAISE EXCEPTION 'mismatch accepted';
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM <> 'Payment mismatch' THEN RAISE; END IF;
    END;
    SELECT public.apply_broski_event('evt-refund-'||token,'order.refunded',103,'ord-'||token,ref,1000,'EUR','mbway','refunded',now(),1000) INTO result;
    IF result <> 'refunded' THEN RAISE EXCEPTION 'refund not applied'; END IF;
    RAISE EXCEPTION 'test_rollback';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'test_rollback' THEN RAISE; END IF;
  END;
  IF EXISTS(SELECT 1 FROM public.broski_donations WHERE id=token) THEN RAISE EXCEPTION 'test leaked data'; END IF;
END $$;

DO $$
DECLARE token uuid := gen_random_uuid(); ref text; result text; terminal text;
BEGIN
  FOREACH terminal IN ARRAY ARRAY['failed','expired'] LOOP
    token := gen_random_uuid(); ref := 'integration-test-' || token::text;
    BEGIN
      INSERT INTO public.broski_donations(id,access_hash,request_hash,request_payload,donor_name,donor_email,amount_cents,method,external_reference,status)
      VALUES(token,token::text,token::text,'{}','Teste técnico','teste@example.invalid',1000,'multibanco',ref,'awaiting_payment');
      SELECT public.apply_broski_event('evt-'||token,'order.'||terminal,100,'ord-'||token,ref,1000,'EUR','multibanco',terminal,now(),0) INTO result;
      IF result <> terminal THEN RAISE EXCEPTION 'terminal event not applied'; END IF;
      SELECT public.apply_broski_event('evt-late-'||token,'order.awaiting_payment',101,'ord-'||token,ref,1000,'EUR','multibanco','awaiting_payment',now(),0) INTO result;
      IF result <> terminal THEN RAISE EXCEPTION 'terminal status regressed'; END IF;
      RAISE EXCEPTION 'test_rollback';
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM <> 'test_rollback' THEN RAISE; END IF;
    END;
    IF EXISTS(SELECT 1 FROM public.broski_donations WHERE id=token) THEN RAISE EXCEPTION 'test leaked data'; END IF;
  END LOOP;
END $$;