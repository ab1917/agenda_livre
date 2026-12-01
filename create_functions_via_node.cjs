const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function createStripeFunctions() {
  console.log('🔧 Criando funções do sistema de histórico de pagamentos do Stripe...\n');
  
  // Função 1: calculate_next_billing_date
  console.log('1. Criando função calculate_next_billing_date...');
  try {
    const { error: error1 } = await supabase.rpc('exec', {
      sql: `
        CREATE OR REPLACE FUNCTION calculate_next_billing_date(
          last_payment_date TIMESTAMP WITH TIME ZONE,
          billing_period TEXT DEFAULT 'monthly'
        )
        RETURNS TIMESTAMP WITH TIME ZONE AS $func$
        DECLARE
          payment_day INTEGER;
          next_billing TIMESTAMP WITH TIME ZONE;
          target_month INTEGER;
          target_year INTEGER;
          last_day_of_month INTEGER;
          adjusted_day INTEGER;
        BEGIN
          payment_day := EXTRACT(DAY FROM last_payment_date);
          
          IF billing_period = 'yearly' THEN
            next_billing := last_payment_date + INTERVAL '1 year';
          ELSE
            next_billing := last_payment_date + INTERVAL '1 month';
          END IF;
          
          target_month := EXTRACT(MONTH FROM next_billing);
          target_year := EXTRACT(YEAR FROM next_billing);
          last_day_of_month := EXTRACT(DAY FROM (DATE_TRUNC('month', next_billing) + INTERVAL '1 month - 1 day'));
          adjusted_day := LEAST(payment_day, last_day_of_month);
          next_billing := MAKE_DATE(target_year, target_month, adjusted_day)::TIMESTAMP WITH TIME ZONE;
          
          RETURN next_billing;
        END;
        $func$ LANGUAGE plpgsql;
      \`
    });
    
    if (error1) {
      console.log('   ❌ Erro:', error1.message);
    } else {
      console.log('   ✅ Função calculate_next_billing_date criada');
    }
  } catch (error) {
    console.log('   ❌ Erro inesperado:', error.message);
  }
  
  // Testar a função
  console.log('\n🧪 Testando função calculate_next_billing_date...');
  try {
    const { data, error } = await supabase.rpc('calculate_next_billing_date', {
      last_payment_date: '2025-01-31T10:00:00Z',
      billing_period: 'monthly'
    });
    
    if (error) {
      console.log('   ❌ Erro no teste:', error.message);
    } else {
      console.log('   ✅ Teste passou! Resultado:', data);
      
      // Verificar se o resultado está correto (31 de janeiro → 28 de fevereiro)
      const resultDate = new Date(data);
      const expectedDay = 28; // Fevereiro de 2025 tem 28 dias
      const actualDay = resultDate.getDate();
      
      if (actualDay === expectedDay) {
        console.log('   🎉 Lógica de cobrança funcionando corretamente!');
      } else {
        console.log(\`   ⚠️ Resultado inesperado: dia \${actualDay}, esperado: \${expectedDay}\`);
      }
    }
  } catch (error) {
    console.log('   ❌ Erro no teste:', error.message);
  }
  
  // Função 2: register_stripe_payment (versão simplificada)
  console.log('\n2. Criando função register_stripe_payment...');
  try {
    const { error: error2 } = await supabase.rpc('exec', {
      sql: \`
        CREATE OR REPLACE FUNCTION register_stripe_payment(
          p_user_id UUID,
          p_stripe_payment_intent_id TEXT,
          p_amount_cents INTEGER,
          p_status TEXT,
          p_plan_name TEXT,
          p_payment_date TIMESTAMP WITH TIME ZONE,
          p_billing_period TEXT DEFAULT 'monthly'
        )
        RETURNS UUID AS $func$
        DECLARE
          payment_id UUID;
          period_start TIMESTAMP WITH TIME ZONE;
          period_end TIMESTAMP WITH TIME ZONE;
          next_billing TIMESTAMP WITH TIME ZONE;
        BEGIN
          period_start := p_payment_date;
          IF p_billing_period = 'yearly' THEN
            period_end := p_payment_date + INTERVAL '1 year';
          ELSE
            period_end := p_payment_date + INTERVAL '1 month';
          END IF;
          
          next_billing := calculate_next_billing_date(p_payment_date, p_billing_period);
          
          INSERT INTO stripe_payments (
            user_id, stripe_payment_intent_id, amount_cents, currency, status,
            plan_name, billing_period, payment_date, period_start, period_end, next_billing_date
          ) VALUES (
            p_user_id, p_stripe_payment_intent_id, p_amount_cents, 'brl', p_status,
            p_plan_name, p_billing_period, p_payment_date, period_start, period_end, next_billing
          )
          ON CONFLICT (stripe_payment_intent_id) 
          DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()
          RETURNING id INTO payment_id;
          
          RETURN payment_id;
        END;
        $func$ LANGUAGE plpgsql;
      \`
    });
    
    if (error2) {
      console.log('   ❌ Erro:', error2.message);
    } else {
      console.log('   ✅ Função register_stripe_payment criada');
    }
  } catch (error) {
    console.log('   ❌ Erro inesperado:', error.message);
  }
  
  // Função 3: get_last_stripe_payment
  console.log('\n3. Criando função get_last_stripe_payment...');
  try {
    const { error: error3 } = await supabase.rpc('exec', {
      sql: \`
        CREATE OR REPLACE FUNCTION get_last_stripe_payment(p_user_id UUID)
        RETURNS TABLE (
          payment_id UUID,
          payment_date TIMESTAMP WITH TIME ZONE,
          period_start TIMESTAMP WITH TIME ZONE,
          period_end TIMESTAMP WITH TIME ZONE,
          next_billing_date TIMESTAMP WITH TIME ZONE,
          amount_cents INTEGER,
          plan_name TEXT,
          billing_period TEXT,
          days_until_next_billing INTEGER
        ) AS $func$
        BEGIN
          RETURN QUERY
          SELECT 
            sp.id, sp.payment_date, sp.period_start, sp.period_end, sp.next_billing_date,
            sp.amount_cents, sp.plan_name, sp.billing_period,
            EXTRACT(DAY FROM (sp.next_billing_date - NOW()))::INTEGER as days_until_next_billing
          FROM stripe_payments sp
          WHERE sp.user_id = p_user_id AND sp.status = 'succeeded'
          ORDER BY sp.payment_date DESC LIMIT 1;
        END;
        $func$ LANGUAGE plpgsql;
      \`
    });
    
    if (error3) {
      console.log('   ❌ Erro:', error3.message);
    } else {
      console.log('   ✅ Função get_last_stripe_payment criada');
    }
  } catch (error) {
    console.log('   ❌ Erro inesperado:', error.message);
  }
  
  // Função 4: get_user_payment_history
  console.log('\n4. Criando função get_user_payment_history...');
  try {
    const { error: error4 } = await supabase.rpc('exec', {
      sql: \`
        CREATE OR REPLACE FUNCTION get_user_payment_history(
          p_user_id UUID,
          p_limit INTEGER DEFAULT 50
        )
        RETURNS TABLE (
          id UUID,
          stripe_payment_intent_id TEXT,
          stripe_invoice_id TEXT,
          amount DECIMAL,
          currency TEXT,
          status TEXT,
          payment_method_type TEXT,
          plan_code TEXT,
          billing_period TEXT,
          period_start TIMESTAMP WITH TIME ZONE,
          period_end TIMESTAMP WITH TIME ZONE,
          invoice_url TEXT,
          receipt_url TEXT,
          created_at TIMESTAMP WITH TIME ZONE,
          failure_reason TEXT
        ) AS $func$
        BEGIN
          RETURN QUERY
          SELECT 
            sp.id, sp.stripe_payment_intent_id, NULL::TEXT as stripe_invoice_id,
            (sp.amount_cents::DECIMAL / 100) as amount, sp.currency, sp.status,
            'card'::TEXT as payment_method_type, sp.plan_name as plan_code, sp.billing_period,
            sp.period_start, sp.period_end, sp.invoice_url, sp.receipt_url,
            sp.created_at, sp.failure_reason
          FROM stripe_payments sp
          WHERE sp.user_id = p_user_id
          ORDER BY sp.payment_date DESC LIMIT p_limit;
        END;
        $func$ LANGUAGE plpgsql;
      \`
    });
    
    if (error4) {
      console.log('   ❌ Erro:', error4.message);
    } else {
      console.log('   ✅ Função get_user_payment_history criada');
    }
  } catch (error) {
    console.log('   ❌ Erro inesperado:', error.message);
  }
  
  console.log('\n🎉 Processo de criação de funções concluído!');
  console.log('\n📋 Próximos passos:');
  console.log('1. Execute: node test_billing_cycle_edge_cases.cjs');
  console.log('2. Configure o webhook do Stripe');
  console.log('3. Teste o componente PaymentHistory');
}

// Executar
createStripeFunctions().catch(console.error);