-- Script para permitir acesso público às configurações de pagamento ativas
-- Execute este script no Supabase Dashboard → SQL Editor

-- Verificar políticas existentes
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'payment_settings';

-- Remover política pública existente se houver
DROP POLICY IF EXISTS "Allow anon users to read active payment settings" ON payment_settings;
DROP POLICY IF EXISTS "Acesso público para Edge Functions" ON payment_settings;

-- Criar política para permitir acesso público às configurações ativas
CREATE POLICY "public_read_active_payment_settings" 
ON payment_settings 
FOR SELECT 
TO public 
USING (is_active = true);

-- Verificar se a política foi criada
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'payment_settings' AND policyname = 'public_read_active_payment_settings';

-- Testar a política com uma consulta
SELECT id, professional_id, provider, is_active 
FROM payment_settings 
WHERE is_active = true 
LIMIT 5;