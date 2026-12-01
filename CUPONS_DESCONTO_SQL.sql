-- ============================================================================
-- SISTEMA DE CUPONS DE DESCONTO
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- 1. Criar tabela de cupons de desconto
CREATE TABLE IF NOT EXISTS public.service_coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  professional_id UUID NOT NULL REFERENCES public.professionals(id) ON DELETE CASCADE,
  code VARCHAR(50) NOT NULL,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value DECIMAL(10,2) NOT NULL CHECK (discount_value > 0),
  min_amount DECIMAL(10,2) DEFAULT 0,
  max_discount DECIMAL(10,2) NULL, -- Para descontos percentuais
  valid_days INTEGER[] DEFAULT NULL, -- Array de dias da semana (0=domingo, 1=segunda, etc.)
  payment_method VARCHAR(20) DEFAULT 'cash' CHECK (payment_method IN ('cash', 'online', 'both')),
  usage_limit INTEGER DEFAULT NULL, -- Limite de uso total
  usage_count INTEGER DEFAULT 0, -- Contador de uso
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMPTZ DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Índices únicos
  UNIQUE(service_id, code),
  UNIQUE(professional_id, code)
);

-- 2. Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_service_coupons_service_id ON public.service_coupons(service_id);
CREATE INDEX IF NOT EXISTS idx_service_coupons_professional_id ON public.service_coupons(professional_id);
CREATE INDEX IF NOT EXISTS idx_service_coupons_code ON public.service_coupons(code);
CREATE INDEX IF NOT EXISTS idx_service_coupons_active ON public.service_coupons(is_active) WHERE is_active = true;

-- 3. Criar trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_service_coupons_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_service_coupons_updated_at
  BEFORE UPDATE ON public.service_coupons
  FOR EACH ROW
  EXECUTE FUNCTION update_service_coupons_updated_at();

-- 4. Criar tabela de uso de cupons (histórico)
CREATE TABLE IF NOT EXISTS public.coupon_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coupon_id UUID NOT NULL REFERENCES public.service_coupons(id) ON DELETE CASCADE,
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  original_price DECIMAL(10,2) NOT NULL,
  discount_amount DECIMAL(10,2) NOT NULL,
  final_price DECIMAL(10,2) NOT NULL,
  used_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(appointment_id) -- Um agendamento só pode usar um cupom
);

-- 5. Criar índices para a tabela de uso
CREATE INDEX IF NOT EXISTS idx_coupon_usage_coupon_id ON public.coupon_usage(coupon_id);
CREATE INDEX IF NOT EXISTS idx_coupon_usage_appointment_id ON public.coupon_usage(appointment_id);

-- 6. Adicionar campos de desconto na tabela appointments
ALTER TABLE public.appointments 
ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(50) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS original_price DECIMAL(10,2) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS final_price DECIMAL(10,2) DEFAULT NULL;

-- 7. Função para validar cupom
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
  
  -- Verificar método de pagamento
  IF coupon_record.payment_method != 'both' AND coupon_record.payment_method != p_payment_method THEN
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

-- 8. Função para aplicar cupom
CREATE OR REPLACE FUNCTION apply_coupon(
  p_coupon_id UUID,
  p_appointment_id UUID,
  p_original_price DECIMAL(10,2)
)
RETURNS TABLE (
  success BOOLEAN,
  discount_amount DECIMAL(10,2),
  final_price DECIMAL(10,2),
  error_message TEXT
) AS $$
DECLARE
  coupon_record RECORD;
  calculated_discount DECIMAL(10,2);
  calculated_final_price DECIMAL(10,2);
BEGIN
  -- Buscar cupom
  SELECT * INTO coupon_record
  FROM public.service_coupons
  WHERE id = p_coupon_id;
  
  -- Verificar valor mínimo
  IF coupon_record.min_amount > 0 AND p_original_price < coupon_record.min_amount THEN
    RETURN QUERY SELECT false, 0::DECIMAL(10,2), p_original_price, 
      'Valor mínimo de R$ ' || coupon_record.min_amount || ' não atingido';
    RETURN;
  END IF;
  
  -- Calcular desconto
  IF coupon_record.discount_type = 'percentage' THEN
    calculated_discount := (p_original_price * coupon_record.discount_value / 100);
    -- Aplicar desconto máximo se definido
    IF coupon_record.max_discount IS NOT NULL AND calculated_discount > coupon_record.max_discount THEN
      calculated_discount := coupon_record.max_discount;
    END IF;
  ELSE -- fixed
    calculated_discount := coupon_record.discount_value;
  END IF;
  
  -- Garantir que o desconto não seja maior que o preço
  IF calculated_discount > p_original_price THEN
    calculated_discount := p_original_price;
  END IF;
  
  calculated_final_price := p_original_price - calculated_discount;
  
  -- Registrar uso do cupom
  INSERT INTO public.coupon_usage (coupon_id, appointment_id, original_price, discount_amount, final_price)
  VALUES (p_coupon_id, p_appointment_id, p_original_price, calculated_discount, calculated_final_price);
  
  -- Incrementar contador de uso
  UPDATE public.service_coupons
  SET usage_count = usage_count + 1
  WHERE id = p_coupon_id;
  
  RETURN QUERY SELECT true, calculated_discount, calculated_final_price, NULL::TEXT;
END;
$$ LANGUAGE plpgsql;

-- 9. Políticas RLS (Row Level Security)
ALTER TABLE public.service_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usage ENABLE ROW LEVEL SECURITY;

-- Política para service_coupons - profissionais podem gerenciar seus próprios cupons
CREATE POLICY "Profissionais podem gerenciar seus cupons" ON public.service_coupons
FOR ALL USING (
  professional_id IN (
    SELECT id FROM public.professionals WHERE user_id = auth.uid()
  )
);

-- Política para leitura pública de cupons (para validação)
CREATE POLICY "Leitura pública de cupons ativos" ON public.service_coupons
FOR SELECT USING (is_active = true);

-- Política para coupon_usage
CREATE POLICY "Profissionais podem ver uso de seus cupons" ON public.coupon_usage
FOR SELECT USING (
  coupon_id IN (
    SELECT id FROM public.service_coupons 
    WHERE professional_id IN (
      SELECT id FROM public.professionals WHERE user_id = auth.uid()
    )
  )
);

-- Política para inserção de uso de cupons (público)
CREATE POLICY "Inserção pública de uso de cupons" ON public.coupon_usage
FOR INSERT WITH CHECK (true);

-- 10. Comentários para documentação
COMMENT ON TABLE public.service_coupons IS 'Tabela de cupons de desconto para serviços';
COMMENT ON COLUMN public.service_coupons.valid_days IS 'Array de dias da semana válidos (0=domingo, 1=segunda, etc.)';
COMMENT ON COLUMN public.service_coupons.payment_method IS 'Método de pagamento válido: cash, online ou both';
COMMENT ON COLUMN public.service_coupons.discount_type IS 'Tipo de desconto: percentage ou fixed';

COMMENT ON TABLE public.coupon_usage IS 'Histórico de uso de cupons de desconto';

-- Dados de exemplo (opcional)
-- INSERT INTO public.service_coupons (service_id, professional_id, code, discount_type, discount_value, valid_days, payment_method)
-- VALUES 
-- ('service-uuid', 'professional-uuid', 'SEGUNDA10', 'percentage', 10.00, ARRAY[1], 'cash'),
-- ('service-uuid', 'professional-uuid', 'DESCONTO20', 'fixed', 20.00, NULL, 'both');

SELECT 'Sistema de cupons de desconto criado com sucesso!' as status;