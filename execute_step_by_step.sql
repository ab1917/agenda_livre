-- ============================================================================
-- PASSO 1: CRIAR FUNÇÃO PARA CALCULAR PRÓXIMA DATA DE COBRANÇA
-- ============================================================================
-- Execute este bloco primeiro no Supabase SQL Editor

CREATE OR REPLACE FUNCTION calculate_next_billing_date(
  last_payment_date TIMESTAMP WITH TIME ZONE,
  billing_period TEXT DEFAULT 'monthly'
)
RETURNS TIMESTAMP WITH TIME ZONE AS $$
DECLARE
  payment_day INTEGER;
  next_billing TIMESTAMP WITH TIME ZONE;
  target_month INTEGER;
  target_year INTEGER;
  last_day_of_month INTEGER;
  adjusted_day INTEGER;
BEGIN
  -- Extrair o dia do último pagamento
  payment_day := EXTRACT(DAY FROM last_payment_date);
  
  -- Calcular próxima data baseada no período
  IF billing_period = 'yearly' THEN
    next_billing := last_payment_date + INTERVAL '1 year';
  ELSE
    next_billing := last_payment_date + INTERVAL '1 month';
  END IF;
  
  -- Ajustar para o mesmo dia do mês (lidar com meses com diferentes números de dias)
  target_month := EXTRACT(MONTH FROM next_billing);
  target_year := EXTRACT(YEAR FROM next_billing);
  
  -- Encontrar o último dia do mês de destino
  last_day_of_month := EXTRACT(DAY FROM (DATE_TRUNC('month', next_billing) + INTERVAL '1 month - 1 day'));
  
  -- Ajustar o dia se necessário (ex: 31 de janeiro → 28 de fevereiro)
  adjusted_day := LEAST(payment_day, last_day_of_month);
  
  -- Construir a data final
  next_billing := MAKE_DATE(target_year, target_month, adjusted_day)::TIMESTAMP WITH TIME ZONE;
  
  RETURN next_billing;
END;
$$ LANGUAGE plpgsql;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION calculate_next_billing_date(TIMESTAMP WITH TIME ZONE, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION calculate_next_billing_date(TIMESTAMP WITH TIME ZONE, TEXT) TO authenticated;

-- Testar a função
SELECT calculate_next_billing_date('2025-01-31T10:00:00Z', 'monthly') as next_billing_date;