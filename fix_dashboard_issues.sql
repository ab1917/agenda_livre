-- ============================================================================
-- SCRIPT PARA CORRIGIR PROBLEMAS DO DASHBOARD
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- 1. Verificar se a tabela payment_settings existe e tem as colunas necessárias
DO $$
BEGIN
    -- Verificar se a tabela existe
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'payment_settings') THEN
        RAISE NOTICE 'Tabela payment_settings não existe. Criando...';
        
        CREATE TABLE payment_settings (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
            provider TEXT NOT NULL CHECK (provider IN ('pagbank', 'mercadopago', 'pix')),
            access_token TEXT,
            public_key TEXT,
            webhook_url TEXT,
            accepts_credit_card BOOLEAN DEFAULT true,
            accepts_pix BOOLEAN DEFAULT true,
            accepts_boleto BOOLEAN DEFAULT false,
            is_active BOOLEAN DEFAULT false,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        
        -- Criar índices
        CREATE INDEX idx_payment_settings_professional_id ON payment_settings(professional_id);
        CREATE INDEX idx_payment_settings_active ON payment_settings(professional_id, is_active);
        
        -- Habilitar RLS
        ALTER TABLE payment_settings ENABLE ROW LEVEL SECURITY;
        
        -- Política RLS para permitir acesso aos próprios dados
        CREATE POLICY "Users can view their own payment settings" ON payment_settings
            FOR SELECT USING (
                professional_id IN (
                    SELECT id FROM professionals WHERE user_id = auth.uid()
                )
            );
            
        CREATE POLICY "Users can insert their own payment settings" ON payment_settings
            FOR INSERT WITH CHECK (
                professional_id IN (
                    SELECT id FROM professionals WHERE user_id = auth.uid()
                )
            );
            
        CREATE POLICY "Users can update their own payment settings" ON payment_settings
            FOR UPDATE USING (
                professional_id IN (
                    SELECT id FROM professionals WHERE user_id = auth.uid()
                )
            );
            
        CREATE POLICY "Users can delete their own payment settings" ON payment_settings
            FOR DELETE USING (
                professional_id IN (
                    SELECT id FROM professionals WHERE user_id = auth.uid()
                )
            );
    ELSE
        RAISE NOTICE 'Tabela payment_settings já existe.';
    END IF;
    
    -- Verificar e adicionar colunas que podem estar faltando
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'payment_settings' AND column_name = 'accepts_pix') THEN
        ALTER TABLE payment_settings ADD COLUMN accepts_pix BOOLEAN DEFAULT true;
        RAISE NOTICE 'Coluna accepts_pix adicionada.';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'payment_settings' AND column_name = 'accepts_boleto') THEN
        ALTER TABLE payment_settings ADD COLUMN accepts_boleto BOOLEAN DEFAULT false;
        RAISE NOTICE 'Coluna accepts_boleto adicionada.';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'payment_settings' AND column_name = 'accepts_credit_card') THEN
        ALTER TABLE payment_settings ADD COLUMN accepts_credit_card BOOLEAN DEFAULT true;
        RAISE NOTICE 'Coluna accepts_credit_card adicionada.';
    END IF;
END $$;

-- 2. Verificar se a função get_user_plan_limits existe
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_proc WHERE proname = 'get_user_plan_limits') THEN
        RAISE NOTICE 'Função get_user_plan_limits não existe. Criando...';
        
        CREATE OR REPLACE FUNCTION get_user_plan_limits(p_user_id UUID)
RETURNS TABLE (
    appointments_limit INTEGER,
    appointments_used INTEGER,
    appointments_remaining INTEGER,
    whatsapp_messages_limit INTEGER,
    whatsapp_messages_used INTEGER,
    whatsapp_messages_remaining INTEGER,
    current_period_end TIMESTAMP WITH TIME ZONE,
    days_remaining INTEGER
) AS $$
DECLARE
    user_subscription RECORD;
    current_date TIMESTAMP WITH TIME ZONE := NOW();
    period_start TIMESTAMP WITH TIME ZONE;
    period_end TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Buscar assinatura ativa do usuário
    SELECT s.*, p.code as plan_code, p.appointments_limit as plan_appointments_limit, 
           p.whatsapp_messages_limit as plan_whatsapp_limit
    INTO user_subscription
    FROM subscriptions s
    JOIN plans p ON s.plan_id = p.id
    WHERE s.user_id = p_user_id 
    AND s.status = 'active'
    ORDER BY s.created_at DESC
    LIMIT 1;
    
    -- Se não há assinatura ativa, usar limites do plano gratuito
    IF user_subscription IS NULL THEN
        SELECT 100 as appointments_limit, 50 as whatsapp_messages_limit,
               (current_date + INTERVAL '1 month') as current_period_end
        INTO appointments_limit, whatsapp_messages_limit, current_period_end;
        
        period_start := DATE_TRUNC('month', current_date);
        period_end := current_period_end;
    ELSE
        appointments_limit := user_subscription.plan_appointments_limit;
        whatsapp_messages_limit := user_subscription.plan_whatsapp_limit;
        current_period_end := user_subscription.current_period_end;
        
        -- Calcular início do período atual
        period_start := current_period_end - INTERVAL '1 month';
        period_end := current_period_end;
    END IF;
    
    -- Calcular uso atual no período
    SELECT COUNT(*)::INTEGER
    INTO appointments_used
    FROM appointments a
    JOIN professionals pr ON a.professional_id = pr.id
    WHERE pr.user_id = p_user_id
    AND a.created_at >= period_start
    AND a.created_at <= period_end;
    
    SELECT COUNT(*)::INTEGER
    INTO whatsapp_messages_used
    FROM automation_logs al
    JOIN professionals pr ON al.professional_id = pr.id
    WHERE pr.user_id = p_user_id
    AND al.event_type = 'whatsapp_message_sent'
    AND al.created_at >= period_start
    AND al.created_at <= period_end;
    
    -- Calcular valores restantes
    appointments_remaining := GREATEST(0, appointments_limit - COALESCE(appointments_used, 0));
    whatsapp_messages_remaining := GREATEST(0, whatsapp_messages_limit - COALESCE(whatsapp_messages_used, 0));
    days_remaining := GREATEST(0, EXTRACT(DAY FROM (period_end - current_date))::INTEGER);
    
    RETURN NEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
        
        RAISE NOTICE 'Função get_user_plan_limits criada.';
    ELSE
        RAISE NOTICE 'Função get_user_plan_limits já existe.';
    END IF;
END $$;

-- 3. Verificar estrutura da tabela subscriptions
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'current_period_end') THEN
        ALTER TABLE subscriptions ADD COLUMN current_period_end TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE 'Coluna current_period_end adicionada à tabela subscriptions.';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'cancel_at_period_end') THEN
        ALTER TABLE subscriptions ADD COLUMN cancel_at_period_end BOOLEAN DEFAULT false;
        RAISE NOTICE 'Coluna cancel_at_period_end adicionada à tabela subscriptions.';
    END IF;
END $$;

-- 4. Atualizar dados de teste se necessário
DO $$
DECLARE
    test_user_id UUID;
    test_professional_id UUID;
BEGIN
    -- Buscar usuário de teste
    SELECT id INTO test_user_id FROM auth.users WHERE email = '652ae3c8-7343-460b-9b3f-a5f6932942c7@example.com' LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Buscar profissional associado
        SELECT id INTO test_professional_id FROM professionals WHERE user_id = test_user_id LIMIT 1;
        
        IF test_professional_id IS NOT NULL THEN
            -- Atualizar ou inserir assinatura de teste
            INSERT INTO subscriptions (
                user_id, 
                plan_id, 
                status, 
                current_period_end,
                cancel_at_period_end,
                created_at,
                updated_at
            ) 
            SELECT 
                test_user_id,
                (SELECT id FROM plans WHERE code = 'BASIC' LIMIT 1),
                'active',
                NOW() + INTERVAL '1 month',
                false,
                NOW(),
                NOW()
            WHERE NOT EXISTS (
                SELECT 1 FROM subscriptions 
                WHERE user_id = test_user_id AND status = 'active'
            );
            
            RAISE NOTICE 'Dados de teste atualizados para usuário %.', test_user_id;
        END IF;
    END IF;
END $$;

-- 5. Verificar e corrigir permissões RLS
DO $$
BEGIN
    -- Verificar se as políticas RLS existem para payment_settings
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'payment_settings' 
        AND policyname = 'Users can view their own payment settings'
    ) THEN
        CREATE POLICY "Users can view their own payment settings" ON payment_settings
            FOR SELECT USING (
                professional_id IN (
                    SELECT id FROM professionals WHERE user_id = auth.uid()
                )
            );
        RAISE NOTICE 'Política RLS SELECT criada para payment_settings.';
    END IF;
END $$;

-- Verificar estrutura final
SELECT 
    'payment_settings' as tabela,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
ORDER BY ordinal_position;