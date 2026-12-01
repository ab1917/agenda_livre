-- ============================================================
-- Criar bucket service-images e configurar políticas RLS
-- Execute este script no SQL Editor do Supabase Dashboard
-- ============================================================

-- 1. Criar o bucket (público para leitura)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'service-images',
  'service-images',
  true,
  5242880, -- 5MB
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

-- 2. Remover políticas antigas se existirem
DROP POLICY IF EXISTS "Users can upload service images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update service images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete service images" ON storage.objects;
DROP POLICY IF EXISTS "Public read service images" ON storage.objects;

-- 3. Política: leitura pública
CREATE POLICY "Public read service images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'service-images');

-- 4. Política: upload autenticado (pasta = auth.uid())
CREATE POLICY "Users can upload service images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'service-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 5. Política: update autenticado (pasta = auth.uid())
CREATE POLICY "Users can update service images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'service-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 6. Política: delete autenticado (pasta = auth.uid())
CREATE POLICY "Users can delete service images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'service-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
