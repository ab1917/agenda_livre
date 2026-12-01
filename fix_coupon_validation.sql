-- Atualizar função validate_coupon para permitir validação inicial sem restrição de método de pagamento
CREATE OR REPLACE FUNCTION validate_coupon(
  p_coupon_code VARCHAR(50),
  p_service_id UUID,
  p_appointment_date DATE,
  p_payment_method VARCHAR(20)
)
RETURNS TABLE (
  is_valid BOOLEAN,
  coupon_id UUID,
  discount_type VARCHAR(20),
  discount_value DECIMAL(10,2),
  max_discount DECIMAL(10,2),
  error_message TEXT
) AS $$
DECLARE
  coupon_record RECORD;
  day_of_week INTEGER;
BEGIN
  -- Obter dia da semana (0=domingo, 1=segunda, etc.)
  day_of_week := EXTRACT(DOW FROM p_appointment_date);
  
  -- Buscar cupom
  SELECT * INTO coupon_record
  FROM public.service_coupons
  WHERE code = p_coupon_code
    AND service_id = p_service_id
    AND is_active = true;
  
  -- Verificar se cupom existe
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::UUID, NULL::VARCHAR(20), NULL::DECIMAL(10,2), NULL::DECIMAL(10,2), 'Cupom não encontrado ou inválido';
    RETURN;
  END IF;
  
  -- Verificar se cupom expirou
  IF coupon_record.expires_at IS NOT NULL AND coupon_record.expires_at < NOW() THEN
    RETURN QUERY SELECT false, NULL::UUID, NULL::VARCHAR(20), NULL::DECIMAL(10,2), NULL::DECIMAL(10,2), 'Cupom expirado';
    RETURN;
  END IF;
  
  -- Verificar limite de uso
  IF coupon_record.usage_limit IS NOT NULL AND coupon_record.usage_count >= coupon_record.usage_limit THEN
    RETURN QUERY SELECT false, NULL::UUID, NULL::VARCHAR(20), NULL::DECIMAL(10,2), NULL::DECIMAL(10,2), 'Cupom esgotado';
    RETURN;
  END IF;
  
  -- Verificar dia da semana
  IF coupon_record.valid_days IS NOT NULL AND NOT (day_of_week = ANY(coupon_record.valid_days)) THEN
    RETURN QUERY SELECT false, NULL::UUID, NULL::VARCHAR(20), NULL::DECIMAL(10,2), NULL::DECIMAL(10,2), 'Cupom não válido para este dia da semana';
    RETURN;
  END IF;
  
  -- Verificar método de pagamento apenas se não for validação inicial
  -- Se p_payment_method for 'both', pula a validação de método de pagamento
  IF p_payment_method != 'both' AND coupon_record.payment_method != 'both' AND coupon_record.payment_method != p_payment_method THEN
    RETURN QUERY SELECT false, NULL::UUID, NULL::VARCHAR(20), NULL::DECIMAL(10,2), NULL::DECIMAL(10,2), 'Cupom não válido para este método de pagamento';
    RETURN;
  END IF;
  
  -- Cupom válido
  RETURN QUERY SELECT 
    true,
    coupon_record.id,
    coupon_record.discount_type,
    coupon_record.discount_value,
    coupon_record.max_discount,
    NULL::TEXT;
END;
$$ LANGUAGE plpgsql;

-- Comentário explicativo
COMMENT ON FUNCTION validate_coupon IS 'Função para validar cupons. Use p_payment_method="both" para validação inicial sem restrição de método de pagamento';

SELECT 'Função validate_coupon atualizada com sucesso!' as status;