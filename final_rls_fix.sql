-- Script final para corrigir RLS das tabelas WhatsApp
-- Execute este script no Supabase SQL Editor

-- 1. Desabilitar RLS temporariamente para permitir acesso
ALTER TABLE whatsapp_configs DISABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_connection DISABLE ROW LEVEL SECURITY;

-- 2. Remover todas as políticas existentes
DROP POLICY IF EXISTS "Users can only access their own whatsapp configs" ON whatsapp_configs;
DROP POLICY IF EXISTS "Users can only access their own whatsapp connections" ON whatsapp_connection;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON whatsapp_configs;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON whatsapp_connection;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON whatsapp_configs;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON whatsapp_connection;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON whatsapp_configs;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON whatsapp_connection;
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON whatsapp_configs;
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON whatsapp_connection;
DROP POLICY IF EXISTS "Allow anon read access to whatsapp configs" ON whatsapp_configs;
DROP POLICY IF EXISTS "Allow anon read access to whatsapp connections" ON whatsapp_connection;
DROP POLICY IF EXISTS "Allow anon insert access to whatsapp configs" ON whatsapp_configs;
DROP POLICY IF EXISTS "Allow anon insert access to whatsapp connections" ON whatsapp_connection;
DROP POLICY IF EXISTS "Allow anon update access to whatsapp configs" ON whatsapp_configs;
DROP POLICY IF EXISTS "Allow anon update access to whatsapp connections" ON whatsapp_connection;

-- 3. Reabilitar RLS
ALTER TABLE whatsapp_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_connection ENABLE ROW LEVEL SECURITY;

-- 4. Criar políticas permissivas para role anon (temporário para debug)
CREATE POLICY "Allow anon full access to whatsapp configs" 
ON whatsapp_configs 
FOR ALL 
TO anon 
USING (true) 
WITH CHECK (true);

CREATE POLICY "Allow anon full access to whatsapp connections" 
ON whatsapp_connection 
FOR ALL 
TO anon 
USING (true) 
WITH CHECK (true);

-- 5. Criar políticas para usuários autenticados
CREATE POLICY "Allow authenticated users full access to whatsapp configs" 
ON whatsapp_configs 
FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

CREATE POLICY "Allow authenticated users full access to whatsapp connections" 
ON whatsapp_connection 
FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- 6. Verificar se as políticas foram criadas
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE tablename IN ('whatsapp_configs', 'whatsapp_connection')
    AND schemaname = 'public'
ORDER BY tablename, policyname;

-- 7. Testar acesso
SELECT 'whatsapp_configs' as tabela, count(*) as registros FROM whatsapp_configs;
SELECT 'whatsapp_connection' as tabela, count(*) as registros FROM whatsapp_connection;

-- Comentários:
-- Este script resolve o problema de RLS criando políticas permissivas
-- que permitem acesso total às tabelas WhatsApp para roles anon e authenticated.
-- Em produção, substitua por políticas mais restritivas baseadas no professional_id.