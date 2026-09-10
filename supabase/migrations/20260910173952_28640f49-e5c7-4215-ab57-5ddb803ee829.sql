CREATE POLICY "Envio publico de marca do cliente"
ON storage.objects FOR INSERT TO anon, authenticated
WITH CHECK (bucket_id = 'marcas-clientes');