-- Permitir leitura pública de serviços ativos (necessário para a página de agendamento)
-- Execute no SQL Editor do Supabase

-- Verificar se já existe política de leitura pública
DROP POLICY IF EXISTS "Public can read active services" ON services;

CREATE POLICY "Public can read active services"
ON services FOR SELECT
TO public
USING (is_active = true);
