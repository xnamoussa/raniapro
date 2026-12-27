DO $$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.papillonia_checkout(jsonb,jsonb)'::regprocedure) INTO definition;
 definition := replace(definition, 'ref text; receipt jsonb; colors jsonb;', 'ref text; receipt jsonb; updated_colors jsonb;');
 definition := replace(definition, 'colors := jsonb_set', 'updated_colors := jsonb_set');
 definition := replace(definition, '''{colors}'',colors)', '''{colors}'',updated_colors)');
 EXECUTE definition;
END $$;