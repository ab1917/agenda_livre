-- Script para corrigir as políticas RLS da tabela payment_settings
-- Permitir que usuários autenticados vejam configurações de pagamento ativas

-- Verificar políticas existentes
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'payment_settings';

-- Criar política para permitir SELECT de configurações ativas
CREATE POLICY "Allow authenticated users to read active payment settings" 
ON payment_settings 
FOR SELECT 
TO authenticated 
USING (is_active = true);

-- Criar política para permitir SELECT de configurações ativas para usuários anônimos (se necessário)
CREATE POLICY "Allow anon users to read active payment settings" 
ON payment_settings 
FOR SELECT 
TO anon 
USING (is_active = true);

-- Verificar se as políticas foram criadas
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'payment_settings';