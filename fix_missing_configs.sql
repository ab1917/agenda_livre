-- Script para sincronizar configurações WhatsApp faltantes
-- Execute este script no SQL Editor do Supabase

-- 1. Desabilitar RLS temporariamente
ALTER TABLE whatsapp_configs DISABLE ROW LEVEL SECURITY;

-- 2. Inserir configurações faltantes baseadas nas conexões existentes
INSERT INTO whatsapp_configs (
    professional_id,
    instance_id,
    phone_number,
    is_active,
    confirmation_enabled,
    reminder_enabled,
    confirmation_delay_minutes,
    reminder_delay_hours,
    confirmation_template,
    reminder_template,
    webhook_url,
    created_at,
    updated_at
)
SELECT 
    wc.professional_id,
    wc.instance_name as instance_id,
    wc.phone_number,
    CASE WHEN wc.status = 'connected' THEN true ELSE false END as is_active,
    true as confirmation_enabled,
    true as reminder_enabled,
    5 as confirmation_delay_minutes,
    24 as reminder_delay_hours,
    'Olá {{client_name}}! 👋

Sua consulta foi agendada com sucesso:
📅 Data: {{appointment_date}}
🕐 Horário: {{appointment_time}}
👨‍⚕️ Profissional: {{professional_name}}

Por favor, confirme sua presença respondendo:
✅ SIM - para confirmar
❌ NÃO - para cancelar

Obrigado!' as confirmation_template,
    'Olá {{client_name}}! 👋

Lembramos que você tem uma consulta agendada:
📅 Data: {{appointment_date}}
🕐 Horário: {{appointment_time}}
👨‍⚕️ Profissional: {{professional_name}}

Nos vemos em breve! 😊' as reminder_template,
    null as webhook_url,
    NOW() as created_at,
    NOW() as updated_at
FROM whatsapp_connection wc
LEFT JOIN whatsapp_configs cfg ON cfg.instance_id = wc.instance_name
WHERE cfg.instance_id IS NULL;

-- 3. Reabilitar RLS
ALTER TABLE whatsapp_configs ENABLE ROW LEVEL SECURITY;

-- 4. Verificar resultado
SELECT 
    'whatsapp_configs' as tabela, 
    count(*) as total_registros 
FROM whatsapp_configs;

SELECT 
    'whatsapp_connection' as tabela, 
    count(*) as total_registros 
FROM whatsapp_connection;

-- 5. Mostrar configurações criadas
SELECT 
    cfg.professional_id,
    cfg.instance_id,
    cfg.is_active,
    conn.status as connection_status,
    cfg.created_at
FROM whatsapp_configs cfg
JOIN whatsapp_connection conn ON conn.instance_name = cfg.instance_id
ORDER BY cfg.created_at DESC;

-- 6. Verificar se ainda há instâncias sem configuração
SELECT 
    'Instâncias sem configuração' as status,
    wc.professional_id,
    wc.instance_name,
    wc.status
FROM whatsapp_connection wc
LEFT JOIN whatsapp_configs cfg ON cfg.instance_id = wc.instance_name
WHERE cfg.instance_id IS NULL;