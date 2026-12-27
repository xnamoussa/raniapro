ALTER TABLE public.products ADD COLUMN IF NOT EXISTS storefront_key text UNIQUE, ADD COLUMN IF NOT EXISTS storefront_data jsonb;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS storefront_data jsonb, ADD COLUMN IF NOT EXISTS tracking_token uuid DEFAULT gen_random_uuid(), ADD COLUMN IF NOT EXISTS owner_id uuid;
CREATE INDEX IF NOT EXISTS orders_owner_id_created_idx ON public.orders(owner_id, created_at DESC);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT SELECT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.products, public.orders, public.order_items TO service_role;

CREATE OR REPLACE FUNCTION public.papillonia_checkout(customer jsonb, cart_items jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  item jsonb; prod public.products%ROWTYPE; variant jsonb; color_index integer;
  qty integer; unit_price numeric; subtotal numeric := 0; delivery numeric := 7;
  lines jsonb := '[]'; new_id uuid := gen_random_uuid(); token uuid := gen_random_uuid();
  ref text; receipt jsonb; colors jsonb;
BEGIN
  IF jsonb_typeof(customer) IS DISTINCT FROM 'object' OR length(trim(coalesce(customer->>'name',''))) NOT BETWEEN 2 AND 100 OR length(trim(coalesce(customer->>'address',''))) NOT BETWEEN 5 AND 500 OR length(coalesce(customer->>'city','')) NOT BETWEEN 2 AND 100 OR regexp_replace(coalesce(customer->>'phone',''), '[^0-9]', '', 'g') !~ '^(216)?[0-9]{8}$' OR length(coalesce(customer->>'email','')) > 254 OR (coalesce(customer->>'email','') <> '' AND customer->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') THEN
    RAISE EXCEPTION 'Informations de livraison invalides';
  END IF;
  IF jsonb_typeof(cart_items) IS DISTINCT FROM 'array' OR jsonb_array_length(cart_items) NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Panier invalide'; END IF;
  -- Lock in a deterministic order before changing any stock.
  PERFORM id FROM public.products WHERE storefront_key IN (SELECT value->>'id' FROM jsonb_array_elements(cart_items)) ORDER BY id FOR UPDATE;
  FOR item IN SELECT value FROM jsonb_array_elements(cart_items) LOOP
    IF coalesce(item->>'quantity','') !~ '^[0-9]{1,2}$' THEN RAISE EXCEPTION 'Quantité invalide'; END IF;
    qty := (item->>'quantity')::integer;
    IF qty NOT BETWEEN 1 AND 99 THEN RAISE EXCEPTION 'Quantité invalide'; END IF;
    SELECT * INTO prod FROM public.products WHERE storefront_key = item->>'id' FOR UPDATE;
    IF NOT FOUND OR prod.storefront_data IS NULL THEN RAISE EXCEPTION 'Produit indisponible'; END IF;
    SELECT value, (ordinality-1)::integer INTO variant, color_index FROM jsonb_array_elements(prod.storefront_data->'colors') WITH ORDINALITY WHERE value->>'name'=item->>'color' LIMIT 1;
    IF variant IS NULL OR (variant->>'stock')::integer < qty THEN RAISE EXCEPTION 'Stock insuffisant'; END IF;
    unit_price := prod.price;
    subtotal := subtotal + unit_price * qty;
    lines := lines || jsonb_build_array(jsonb_build_object('productId',prod.storefront_key,'name',prod.name,'color',variant->>'name','quantity',qty,'price',unit_price));
    colors := jsonb_set(prod.storefront_data->'colors', ARRAY[color_index::text,'stock'], to_jsonb((variant->>'stock')::integer-qty));
    UPDATE public.products SET storefront_data=jsonb_set(storefront_data,'{colors}',colors), stock_quantity=stock_quantity-qty WHERE id=prod.id;
  END LOOP;
  ref := 'PBY-' || upper(substr(replace(new_id::text,'-',''),1,12));
  receipt := jsonb_build_object('id',ref,'createdAt',(extract(epoch from now())*1000)::bigint,'date',to_char(now(),'DD/MM/YYYY'),'customerName',trim(customer->>'name'),'customerEmail',customer->>'email','phone',customer->>'phone','city',customer->>'city','address',trim(customer->>'address'),'status','En attente','subtotal',subtotal,'shipping',delivery,'total',subtotal+delivery,'items',lines);
  INSERT INTO public.orders(id,customer_name,customer_email,customer_phone,customer_address,customer_city,total_amount,delivery_fee,payment_method,status,storefront_data,tracking_token,owner_id)
  VALUES(new_id,trim(customer->>'name'),coalesce(customer->>'email',''),customer->>'phone',trim(customer->>'address'),customer->>'city',subtotal+delivery,delivery,'cash_on_delivery','pending',receipt,token,auth.uid());
  INSERT INTO public.order_items(order_id,product_id,product_name,product_price,quantity,color)
  SELECT new_id,p.id,line->>'name',(line->>'price')::numeric,(line->>'quantity')::integer,line->>'color' FROM jsonb_array_elements(lines) line JOIN public.products p ON p.storefront_key=line->>'productId';
  RETURN jsonb_build_object('order',receipt,'token',token);
END $$;
REVOKE ALL ON FUNCTION public.papillonia_checkout(jsonb,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.papillonia_checkout(jsonb,jsonb) TO anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.papillonia_track_order(order_ref text, receipt_token uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT storefront_data FROM public.orders WHERE storefront_data->>'id'=order_ref AND tracking_token=receipt_token LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.papillonia_track_order(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.papillonia_track_order(text,uuid) TO anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.papillonia_update_status(order_ref text, new_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ord public.orders%ROWTYPE; line jsonb; prod public.products%ROWTYPE; color_index integer; variant jsonb;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Accès administrateur requis' USING ERRCODE='42501'; END IF;
 IF new_status NOT IN ('En attente','Confirmée','En préparation','En cours de livraison','Livrée','Annulée') THEN RAISE EXCEPTION 'Statut invalide'; END IF;
 SELECT * INTO ord FROM public.orders WHERE storefront_data->>'id'=order_ref FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Commande introuvable'; END IF;
 IF ord.storefront_data->>'status'='Annulée' AND new_status<>'Annulée' THEN RAISE EXCEPTION 'Une commande annulée ne peut pas être réactivée'; END IF;
 IF new_status='Annulée' AND ord.storefront_data->>'status'<>'Annulée' THEN
   PERFORM id FROM public.products WHERE storefront_key IN (SELECT value->>'productId' FROM jsonb_array_elements(ord.storefront_data->'items')) ORDER BY id FOR UPDATE;
   FOR line IN SELECT value FROM jsonb_array_elements(ord.storefront_data->'items') LOOP
     SELECT * INTO prod FROM public.products WHERE storefront_key=line->>'productId' FOR UPDATE;
     IF FOUND THEN
       SELECT value,(ordinality-1)::integer INTO variant,color_index FROM jsonb_array_elements(prod.storefront_data->'colors') WITH ORDINALITY WHERE value->>'name'=line->>'color' LIMIT 1;
       IF variant IS NOT NULL THEN
         UPDATE public.products SET storefront_data=jsonb_set(storefront_data,ARRAY['colors',color_index::text,'stock'],to_jsonb((variant->>'stock')::integer+(line->>'quantity')::integer)),stock_quantity=stock_quantity+(line->>'quantity')::integer WHERE id=prod.id;
       END IF;
     END IF;
   END LOOP;
 END IF;
 UPDATE public.orders SET storefront_data=jsonb_set(storefront_data,'{status}',to_jsonb(new_status)),status=CASE new_status WHEN 'En attente' THEN 'pending' WHEN 'Confirmée' THEN 'confirmed' WHEN 'En préparation' THEN 'confirmed' WHEN 'En cours de livraison' THEN 'shipped' WHEN 'Livrée' THEN 'delivered' ELSE 'cancelled' END WHERE id=ord.id;
END $$;
REVOKE ALL ON FUNCTION public.papillonia_update_status(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.papillonia_update_status(text,text) TO authenticated,service_role;