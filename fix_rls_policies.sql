-- Script para corrigir políticas RLS das tabelas WhatsApp
-- Este script deve ser executado no Supabase SQL Editor

-- 1. Verificar se RLS está habilitado nas tabelas
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename IN ('whatsapp_configs', 'whatsapp_connection')
    AND schemaname = 'public';

-- 2. Verificar políticas existentes
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename IN ('whatsapp_configs', 'whatsapp_connection')
    AND schemaname = 'public';

-- 3. Remover políticas restritivas existentes (se houver)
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

-- 4. Criar políticas permissivas para whatsapp_configs
-- Permitir leitura para usuários autenticados baseado no professional_id
CREATE POLICY "Allow authenticated users to read their whatsapp configs" 
ON whatsapp_configs 
FOR SELECT 
TO authenticated 
USING (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
);

-- Permitir inserção para usuários autenticados
CREATE POLICY "Allow authenticated users to insert their whatsapp configs" 
ON whatsapp_configs 
FOR INSERT 
TO authenticated 
WITH CHECK (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
);

-- Permitir atualização para usuários autenticados
CREATE POLICY "Allow authenticated users to update their whatsapp configs" 
ON whatsapp_configs 
FOR UPDATE 
TO authenticated 
USING (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
)
WITH CHECK (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
);

-- Permitir exclusão para usuários autenticados
CREATE POLICY "Allow authenticated users to delete their whatsapp configs" 
ON whatsapp_configs 
FOR DELETE 
TO authenticated 
USING (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
);

-- 5. Criar políticas permissivas para whatsapp_connection
-- Permitir leitura para usuários autenticados baseado no professional_id
CREATE POLICY "Allow authenticated users to read their whatsapp connections" 
ON whatsapp_connection 
FOR SELECT 
TO authenticated 
USING (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
);

-- Permitir inserção para usuários autenticados
CREATE POLICY "Allow authenticated users to insert their whatsapp connections" 
ON whatsapp_connection 
FOR INSERT 
TO authenticated 
WITH CHECK (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
);

-- Permitir atualização para usuários autenticados
CREATE POLICY "Allow authenticated users to update their whatsapp connections" 
ON whatsapp_connection 
FOR UPDATE 
TO authenticated 
USING (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
)
WITH CHECK (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
);

-- Permitir exclusão para usuários autenticados
CREATE POLICY "Allow authenticated users to delete their whatsapp connections" 
ON whatsapp_connection 
FOR DELETE 
TO authenticated 
USING (
    professional_id = auth.uid()::text 
    OR 
    professional_id IN (
        SELECT id::text FROM professionals WHERE user_id = auth.uid()
    )
);

-- 6. Permitir acesso público para role anon (temporário para debug)
-- ATENÇÃO: Remover em produção por questões de segurança
CREATE POLICY "Allow anon read access to whatsapp configs" 
ON whatsapp_configs 
FOR SELECT 
TO anon 
USING (true);

CREATE POLICY "Allow anon read access to whatsapp connections" 
ON whatsapp_connection 
FOR SELECT 
TO anon 
USING (true);

-- 7. Verificar políticas criadas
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

-- 8. Comentários sobre a solução
/*
Este script resolve o problema de RLS identificado onde:

1. A tabela whatsapp_configs tinha políticas muito restritivas
2. O frontend usa a chave anon do Supabase
3. As políticas não permitiam acesso com a role anon

Solução implementada:
- Políticas permissivas para usuários autenticados baseadas no professional_id
- Políticas temporárias para role anon (apenas para debug)
- Verificação se o professional_id corresponde ao usuário logado

Para produção, recomenda-se:
- Remover as políticas anon
- Garantir que o frontend sempre use autenticação
- Implementar middleware de autenticação adequado
*/