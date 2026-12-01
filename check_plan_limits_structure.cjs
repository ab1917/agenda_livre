#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkPlanLimitsStructure() {
  console.log('🔍 Verificando estrutura da tabela plan_limits...\n');

  try {
    // Buscar alguns registros para ver a estrutura
    const { data: planLimits, error } = await supabase
      .from('plan_limits')
      .select('*')
      .limit(3);

    if (error) {
      console.error('❌ Erro ao buscar plan_limits:', error);
      return;
    }

    console.log('📊 Estrutura da tabela plan_limits:');
    console.log('═'.repeat(50));
    
    if (planLimits && planLimits.length > 0) {
      const firstRecord = planLimits[0];
      console.log('🔑 Colunas disponíveis:');
      Object.keys(firstRecord).forEach(key => {
        console.log(`   - ${key}: ${typeof firstRecord[key]} (${firstRecord[key]})`);
      });

      console.log('\n📋 Primeiros registros:');
      planLimits.forEach((record, index) => {
        console.log(`\n${index + 1}. Registro ID: ${record.id}`);
        Object.entries(record).forEach(([key, value]) => {
          console.log(`   ${key}: ${value}`);
        });
      });
    } else {
      console.log('⚠️ Nenhum registro encontrado na tabela plan_limits');
    }

    // Verificar se existe coluna user_id
    console.log('\n🔍 Testando busca por user_id...');
    const { data: byUserId, error: userError } = await supabase
      .from('plan_limits')
      .select('user_id, whatsapp_messages_used')
      .limit(1);

    if (userError) {
      console.log('❌ Coluna user_id não existe:', userError.message);
    } else {
      console.log('✅ Coluna user_id existe');
    }

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkPlanLimitsStructure();