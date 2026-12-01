import pg from 'pg';
const { Client } = pg;

const client = new Client({
  connectionString: 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres'
});

await client.connect();

const sql = `
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'professional-avatars public read'
  ) THEN
    CREATE POLICY "professional-avatars public read"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'professional-avatars');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'professional-avatars authenticated upload'
  ) THEN
    CREATE POLICY "professional-avatars authenticated upload"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'professional-avatars');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'professional-avatars authenticated update'
  ) THEN
    CREATE POLICY "professional-avatars authenticated update"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'professional-avatars');
  END IF;
END $$;
`;

try {
  await client.query(sql);
  console.log('✅ Políticas RLS criadas para professional-avatars');
} catch (e) {
  console.error('❌ Erro:', e.message);
} finally {
  await client.end();
}
