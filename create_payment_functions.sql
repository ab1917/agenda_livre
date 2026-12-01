-- Função para buscar configurações de pagamento
CREATE OR REPLACE FUNCTION payments_get_settings(professional_id_param UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'success', true,
        'settings', json_agg(
            json_build_object(
                'id', id,
                'professional_id', professional_id,
                'provider', provider,
                'public_key', public_key,
                'is_active', is_active,
                'created_at', created_at,
                'updated_at', updated_at
            )
        )
    ) INTO result
    FROM payment_settings
    WHERE professional_id = professional_id_param
    AND is_active = true;
    
    IF result IS NULL THEN
        result := json_build_object(
            'success', false,
            'error', 'Nenhuma configuração de pagamento encontrada'
        );
    END IF;
    
    RETURN result;
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object(
            'success', false,
            'error', SQLERRM
        );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para processar pagamentos
CREATE OR REPLACE FUNCTION payments_process(
    payment_data JSON
)
RETURNS JSON AS $$
DECLARE
    result JSON;
    payment_id UUID;
    professional_id_param UUID;
    amount_param DECIMAL;
    description_param TEXT;
    client_name_param TEXT;
    client_email_param TEXT;
    client_phone_param TEXT;
    booking_id_param UUID;
    payment_method_param TEXT;
    installments_param INTEGER;
    payment_settings_record RECORD;
BEGIN
    -- Extrair dados do JSON
    professional_id_param := (payment_data->>'professionalId')::UUID;
    amount_param := (payment_data->>'amount')::DECIMAL;
    description_param := payment_data->>'description';
    client_name_param := payment_data->>'clientName';
    client_email_param := payment_data->>'clientEmail';
    client_phone_param := payment_data->>'clientPhone';
    booking_id_param := (payment_data->>'bookingId')::UUID;
    payment_method_param := payment_data->>'paymentMethod';
    installments_param := COALESCE((payment_data->>'installments')::INTEGER, 1);
    
    -- Buscar configurações de pagamento
    SELECT * INTO payment_settings_record
    FROM payment_settings
    WHERE professional_id = professional_id_param
    AND is_active = true
    AND provider = 'mercadopago'
    LIMIT 1;
    
    IF NOT FOUND THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Configuração de pagamento não encontrada'
        );
    END IF;
    
    -- Gerar ID do pagamento
    payment_id := gen_random_uuid();
    
    -- Inserir registro de pagamento
    INSERT INTO payments (
        id,
        professional_id,
        booking_id,
        amount,
        description,
        client_name,
        client_email,
        client_phone,
        payment_method,
        installments,
        status,
        provider,
        created_at
    ) VALUES (
        payment_id,
        professional_id_param,
        booking_id_param,
        amount_param,
        description_param,
        client_name_param,
        client_email_param,
        client_phone_param,
        payment_method_param,
        installments_param,
        'pending',
        'mercadopago',
        NOW()
    );
    
    -- Retornar sucesso (aqui seria onde integraria com a API do Mercado Pago)
    RETURN json_build_object(
        'success', true,
        'paymentId', payment_id,
        'status', 'pending',
        'message', 'Pagamento processado com sucesso'
    );
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object(
            'success', false,
            'error', SQLERRM
        );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION payments_get_settings(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION payments_process(JSON) TO anon, authenticated;