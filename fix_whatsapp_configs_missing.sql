-- Fix missing WhatsApp configurations
-- Este script cria configurações padrão para profissionais que têm conexão ativa mas não têm configuração

-- Inserir configurações padrão para profissionais com conexão ativa
INSERT INTO whatsapp_configs (
    professional_id,
    instance_id,
    is_active,
    confirmation_enabled,
    reminder_enabled,
    confirmation_delay_minutes,
    reminder_delay_hours,
    confirmation_template,
    reminder_template,
    created_at,
    updated_at
)
SELECT 
    wc.professional_id,
    wc.instance_name,
    true as is_active,
    true as confirmation_enabled,
    true as reminder_enabled,
    5 as confirmation_delay_minutes,
    24 as reminder_delay_hours,
    'Olá {clientName}! 👋

Confirmamos seu agendamento:
📅 Data: {date}
⏰ Horário: {time}
💼 Serviço: {serviceName}
👨‍⚕️ Profissional: {professionalName}
📍 Endereço: {professionalAddress}

Responda SIM para confirmar ou NÃO para cancelar.' as confirmation_template,
    'Oi {clientName}! ⏰

Lembramos que você tem um agendamento amanhã:
📅 {date} às {time}
💼 {serviceName}

Confirme sua presença respondendo SIM.
Para cancelar, responda NÃO.' as reminder_template,
    NOW() as created_at,
    NOW() as updated_at
FROM whatsapp_connection wc
WHERE wc.status = 'connected'
AND NOT EXISTS (
    SELECT 1 FROM whatsapp_configs wconf 
    WHERE wconf.professional_id = wc.professional_id
);
-
- Verificar se as configurações foram inseridas
SELECT 
    wc.professional_name,
    wc.instance_name,
    wc.status as connection_status,
    wconf.is_active,
    wconf.confirmation_enabled,
    wconf.reminder_enabled
FROM whatsapp_connection wc
LEFT JOIN whatsapp_configs wconf ON wc.professional_id = wconf.professional_id
WHERE wc.status = 'connected'
ORDER BY wc.professional_name;

-- Comentário explicativo
COMMENT ON TABLE whatsapp_configs IS 'Configurações de automação WhatsApp por profissional';