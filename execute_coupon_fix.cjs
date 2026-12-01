const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function executeCouponFix() {
  try {
    console.log('🔧 Atualizando função validate_coupon...');
    
    // SQL da função atualizada
    const createFunctionSQL = `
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
$$ LANGUAGE plpgsql;`;
    
    // Executar usando uma query direta
    const { error } = await supabase.rpc('exec', {
      sql: createFunctionSQL
    });
    
    if (error) {
      console.error('❌ Erro ao executar SQL:', error);
      
      // Tentar abordagem alternativa usando from
      console.log('🔄 Tentando abordagem alternativa...');
      const { error: error2 } = await supabase
        .from('_sql')
        .select('*')
        .eq('query', createFunctionSQL);
        
      if (error2) {
        console.error('❌ Erro na abordagem alternativa:', error2);
        console.log('⚠️ Será necessário executar o SQL manualmente no Supabase Dashboard');
        console.log('📋 SQL para executar:');
        console.log(createFunctionSQL);
        process.exit(1);
      }
    }
    
    console.log('✅ Função validate_coupon atualizada com sucesso!');
    
  } catch (err) {
    console.error('❌ Erro:', err.message);
    console.log('⚠️ Será necessário executar o SQL manualmente no Supabase Dashboard');
    process.exit(1);
  }
}

executeCouponFix();