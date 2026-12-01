-- ============================================================================
-- SCRIPT PARA CRIAR DADOS DE TESTE PARA O DASHBOARD
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- 1. Inserir dados de teste para appointments
DO $$
DECLARE
    test_professional_id UUID := 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';
    test_client_id UUID;
    test_service_id UUID;
    i INTEGER;
BEGIN
    -- Verificar se o profissional existe
    IF NOT EXISTS (SELECT 1 FROM professionals WHERE id = test_professional_id) THEN
        RAISE NOTICE 'Profissional de teste não encontrado. Criando...';
        
        -- Inserir profissional de teste se não existir
        INSERT INTO professionals (id, user_id, name, email, phone, created_at, updated_at)
        VALUES (
            test_professional_id,
            '652ae3c8-7343-460b-9b3f-a5f6932942c7',
            'Profissional Teste',
            'teste@agendalivre.com.br',
            '(11) 99999-9999',
            NOW(),
            NOW()
        ) ON CONFLICT (id) DO NOTHING;
    END IF;

    -- Criar cliente de teste
    INSERT INTO clients (id, user_id, name, email, phone, created_at, updated_at)
    VALUES (
        gen_random_uuid(),
        '652ae3c8-7343-460b-9b3f-a5f6932942c7',
        'Cliente Teste',
        'cliente@teste.com',
        '(11) 88888-8888',
        NOW(),
        NOW()
    ) ON CONFLICT DO NOTHING
    RETURNING id INTO test_client_id;
    
    -- Se não conseguiu inserir, buscar um existente
    IF test_client_id IS NULL THEN
        SELECT id INTO test_client_id FROM clients 
        WHERE user_id = '652ae3c8-7343-460b-9b3f-a5f6932942c7' 
        LIMIT 1;
    END IF;
    
    -- Se ainda não tem cliente, criar um com ID específico
    IF test_client_id IS NULL THEN
        test_client_id := gen_random_uuid();
        INSERT INTO clients (id, user_id, name, email, phone, created_at, updated_at)
        VALUES (
            test_client_id,
            '652ae3c8-7343-460b-9b3f-a5f6932942c7',
            'Cliente Teste',
            'cliente@teste.com',
            '(11) 88888-8888',
            NOW(),
            NOW()
        );
    END IF;

    -- Criar serviço de teste
    INSERT INTO services (id, professional_id, name, description, duration, price, created_at, updated_at)
    VALUES (
        gen_random_uuid(),
        test_professional_id,
        'Consulta Teste',
        'Serviço de teste para o dashboard',
        60,
        100.00,
        NOW(),
        NOW()
    ) ON CONFLICT DO NOTHING
    RETURNING id INTO test_service_id;
    
    -- Se não conseguiu inserir, buscar um existente
    IF test_service_id IS NULL THEN
        SELECT id INTO test_service_id FROM services 
        WHERE professional_id = test_professional_id 
        LIMIT 1;
    END IF;
    
    -- Se ainda não tem serviço, criar um com ID específico
    IF test_service_id IS NULL THEN
        test_service_id := gen_random_uuid();
        INSERT INTO services (id, professional_id, name, description, duration, price, created_at, updated_at)
        VALUES (
            test_service_id,
            test_professional_id,
            'Consulta Teste',
            'Serviço de teste para o dashboard',
            60,
            100.00,
            NOW(),
            NOW()
        );
    END IF;

    -- Inserir agendamentos de teste para o mês atual
    FOR i IN 1..15 LOOP
        INSERT INTO appointments (
            id,
            professional_id,
            client_id,
            service_id,
            date,
            time,
            status,
            price,
            client_name,
            client_email,
            client_phone,
            service_name,
            created_at,
            updated_at
        ) VALUES (
            gen_random_uuid(),
            test_professional_id,
            test_client_id,
            test_service_id,
            CURRENT_DATE + (i - 8),  -- Alguns no passado, alguns no futuro
            '10:00',
            CASE 
                WHEN i % 3 = 0 THEN 'confirmed'
                WHEN i % 3 = 1 THEN 'pending'
                ELSE 'completed'
            END,
            100.00 + (i * 10),
            'Cliente Teste ' || i,
            'cliente' || i || '@teste.com',
            '(11) 9999-' || LPAD(i::text, 4, '0'),
            'Consulta Teste',
            NOW() - (i || ' days')::interval,
            NOW()
        ) ON CONFLICT DO NOTHING;
    END LOOP;

    -- Inserir agendamentos do mês passado para comparação
    FOR i IN 1..10 LOOP
        INSERT INTO appointments (
            id,
            professional_id,
            client_id,
            service_id,
            date,
            time,
            status,
            price,
            client_name,
            client_email,
            client_phone,
            service_name,
            created_at,
            updated_at
        ) VALUES (
            gen_random_uuid(),
            test_professional_id,
            test_client_id,
            test_service_id,
            DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month' + (i || ' days')::interval,
            '14:00',
            'completed',
            80.00 + (i * 5),
            'Cliente Passado ' || i,
            'passado' || i || '@teste.com',
            '(11) 8888-' || LPAD(i::text, 4, '0'),
            'Consulta Teste',
            DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month' + (i || ' days')::interval,
            NOW()
        ) ON CONFLICT DO NOTHING;
    END LOOP;

    RAISE NOTICE 'Dados de agendamentos de teste criados com sucesso!';
END $$;

-- 2. Inserir logs de automação de teste
DO $$
DECLARE
    test_professional_id UUID := 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';
    i INTEGER;
BEGIN
    FOR i IN 1..20 LOOP
        INSERT INTO automation_logs (
            id,
            professional_id,
            event_type,
            status,
            metadata,
            created_at,
            updated_at
        ) VALUES (
            gen_random_uuid(),
            test_professional_id,
            CASE 
                WHEN i % 4 = 0 THEN 'whatsapp_message_sent'
                WHEN i % 4 = 1 THEN 'whatsapp_confirmation_sent'
                WHEN i % 4 = 2 THEN 'whatsapp_reminder_sent'
                ELSE 'appointment_confirmed'
            END,
            CASE 
                WHEN i % 5 = 0 THEN 'error'
                ELSE 'success'
            END,
            jsonb_build_object(
                'client_name', 'Cliente Teste ' || i,
                'client_phone', '(11) 9999-' || LPAD(i::text, 4, '0'),
                'appointment_date', CURRENT_DATE + (i - 10),
                'appointment_time', '10:00',
                'service_name', 'Consulta Teste',
                'confirmation_code', 'CONF' || LPAD(i::text, 4, '0')
            ),
            NOW() - (i || ' hours')::interval,
            NOW()
        ) ON CONFLICT DO NOTHING;
    END LOOP;

    RAISE NOTICE 'Logs de automação de teste criados com sucesso!';
END $$;

-- 3. Inserir configurações de WhatsApp de teste
DO $$
DECLARE
    test_professional_id UUID := 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';
BEGIN
    -- WhatsApp Connection
    INSERT INTO whatsapp_connection (
        id,
        professional_id,
        status,
        phone_number,
        qr_code,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        test_professional_id,
        'connected',
        '5511999999999',
        null,
        NOW(),
        NOW()
    ) ON CONFLICT (professional_id) DO UPDATE SET
        status = 'connected',
        updated_at = NOW();

    -- WhatsApp Configs
    INSERT INTO whatsapp_configs (
        id,
        professional_id,
        auto_confirm_enabled,
        confirmation_template,
        reminder_enabled,
        reminder_template,
        reminder_hours_before,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        test_professional_id,
        true,
        'Olá {client_name}! Seu agendamento foi confirmado para {appointment_date} às {appointment_time}.',
        true,
        'Lembrete: Você tem um agendamento amanhã às {appointment_time}.',
        24,
        NOW(),
        NOW()
    ) ON CONFLICT (professional_id) DO UPDATE SET
        auto_confirm_enabled = true,
        reminder_enabled = true,
        updated_at = NOW();

    -- Reminder Settings
    INSERT INTO reminder_settings (
        id,
        professional_id,
        enabled,
        hours_before,
        template,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        test_professional_id,
        true,
        24,
        'Lembrete do seu agendamento amanhã às {appointment_time}.',
        NOW(),
        NOW()
    ) ON CONFLICT (professional_id) DO UPDATE SET
        enabled = true,
        updated_at = NOW();

    RAISE NOTICE 'Configurações de WhatsApp de teste criadas com sucesso!';
END $$;

-- 4. Verificar dados criados
SELECT 
    'appointments' as tabela,
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE date >= DATE_TRUNC('month', CURRENT_DATE)) as mes_atual,
    COUNT(*) FILTER (WHERE date >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month' 
                     AND date < DATE_TRUNC('month', CURRENT_DATE)) as mes_passado
FROM appointments 
WHERE professional_id = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd'

UNION ALL

SELECT 
    'automation_logs' as tabela,
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE)) as mes_atual,
    COUNT(*) FILTER (WHERE event_type = 'whatsapp_message_sent') as whatsapp_messages
FROM automation_logs 
WHERE professional_id = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';

RAISE NOTICE 'Dados de teste criados com sucesso! Verifique o dashboard agora.';