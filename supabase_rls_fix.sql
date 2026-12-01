-- Script SQL para resolver definitivamente o problema de RLS do WhatsApp
-- Execute este script no Supabase Dashboard > SQL Editor

-- 1. Verificar status atual do RLS
SELECT 
    schemaname,
    tablename,
    rowsecurity,
    hasrls
FROM pg_tables 
WHERE tablename = 'whatsapp_configs';

-- 2. Listar políticas existentes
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
WHERE tablename = 'whatsapp_configs';

-- 3. Remover todas as políticas existentes
DROP POLICY IF EXISTS "whatsapp_configs_select_policy" ON whatsapp_configs;
DROP POLICY IF EXISTS "whatsapp_configs_insert_policy" ON whatsapp_configs;
DROP POLICY IF EXISTS "whatsapp_configs_update_policy" ON whatsapp_configs;
DROP POLICY IF EXISTS "whatsapp_configs_delete_policy" ON whatsapp_configs;
DROP POLICY IF EXISTS "whatsapp_configs_anon_select" ON whatsapp_configs;
DROP POLICY IF EXISTS "whatsapp_configs_anon_insert" ON whatsapp_configs;
DROP POLICY IF EXISTS "whatsapp_configs_anon_update" ON whatsapp_configs;
DROP POLICY IF EXISTS "whatsapp_configs_anon_delete" ON whatsapp_configs;

-- 4. Opção A: Desabilitar RLS completamente (RECOMENDADO para desenvolvimento)
ALTER TABLE whatsapp_configs DISABLE ROW LEVEL SECURITY;

-- 5. Opção B: Manter RLS mas criar políticas permissivas (descomente se preferir)
-- ALTER TABLE whatsapp_configs ENABLE ROW LEVEL SECURITY;
-- 
-- -- Política permissiva para SELECT (permite acesso anônimo)
-- CREATE POLICY "whatsapp_configs_public_select" ON whatsapp_configs
--     FOR SELECT USING (true);
-- 
-- -- Política permissiva para INSERT (permite acesso anônimo)
-- CREATE POLICY "whatsapp_configs_public_insert" ON whatsapp_configs
--     FOR INSERT WITH CHECK (true);
-- 
-- -- Política permissiva para UPDATE (permite acesso anônimo)
-- CREATE POLICY "whatsapp_configs_public_update" ON whatsapp_configs
--     FOR UPDATE USING (true) WITH CHECK (true);
-- 
-- -- Política permissiva para DELETE (permite acesso anônimo)
-- CREATE POLICY "whatsapp_configs_public_delete" ON whatsapp_configs
--     FOR DELETE USING (true);

-- 6. Verificar resultado final
SELECT 
    schemaname,
    tablename,
    rowsecurity,
    hasrls
FROM pg_tables 
WHERE tablename = 'whatsapp_configs';

-- 7. Testar acesso (deve funcionar após executar o script)
-- SELECT * FROM whatsapp_configs LIMIT 1;

-- 8. Criar uma configuração de teste se necessário
-- INSERT INTO whatsapp_configs (
--     professional_id,
--     instance_id,
--     is_active,
--     confirmation_enabled,
--     reminder_enabled,
--     confirmation_delay_minutes,
--     reminder_delay_hours,
--     confirmation_template,
--     reminder_template
-- ) VALUES (
--     '87aebc36-62b9-4481-bb3b-4b997b8149b2',
--     'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47',
--     true,
--     true,
--     true,
--     5,
--     24,
--     'Olá {cliente_nome}! Sua consulta está confirmada para {data_agendamento} às {hora_agendamento}. Aguardamos você!',
--     'Lembrete: Você tem uma consulta amanhã ({data_agendamento}) às {hora_agendamento}. Confirme sua presença!'
-- ) ON CONFLICT (professional_id) DO UPDATE SET
--     instance_id = EXCLUDED.instance_id,
--     is_active = EXCLUDED.is_active,
--     confirmation_enabled = EXCLUDED.confirmation_enabled,
--     reminder_enabled = EXCLUDED.reminder_enabled,
--     confirmation_delay_minutes = EXCLUDED.confirmation_delay_minutes,
--     reminder_delay_hours = EXCLUDED.reminder_delay_hours,
--     confirmation_template = EXCLUDED.confirmation_template,
--     reminder_template = EXCLUDED.reminder_template;

-- INSTRUÇÕES:
-- 1. Copie todo este script
-- 2. Acesse o Supabase Dashboard
-- 3. Vá em SQL Editor
-- 4. Cole o script e execute
-- 5. Verifique se não há erros
-- 6. Teste o frontend novamente