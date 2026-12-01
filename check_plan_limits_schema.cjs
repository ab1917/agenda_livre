const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Usar service role key para acesso completo
const supabase = createClient(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
);

const TARGET_USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

async function checkPlanLimitsSchema() {
  console.log('🔍 Verificando estrutura da tabela plan_limits...\n');
  
  try {
    // 1. Verificar estrutura da tabela plan_limits
    console.log('1. Consultando estrutura da tabela...');
    
    const { data: columns, error: schemaError } = await supabase
      .rpc('get_table_columns', { table_name: 'plan_limits' });
    
    if (schemaError) {
      console.log('⚠️  RPC não disponível, tentando consulta direta...');
      
      // Tentar buscar um registro existente para ver a estrutura
      const { data: existingRecords, error: existingError } = await supabase
        .from('plan_limits')
        .select('*')
        .limit(1);
      
      if (existingError) {
        console.error('❌ Erro ao buscar registros existentes:', existingError);
      } else {
        console.log('✅ Estrutura baseada em registros existentes:');
        if (existingRecords && existingRecords.length > 0) {
          const record = existingRecords[0];
          Object.keys(record).forEach(key => {
            console.log(`   ${key}: ${typeof record[key]} = ${record[key]}`);
          });
        } else {
          console.log('   Nenhum registro existente encontrado');
        }
      }
    } else {
      console.log('✅ Estrutura da tabela plan_limits:');
      columns?.forEach(col => {
        console.log(`   ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
      });
    }
    
    // 2. Buscar dados do plano para obter limites corretos
    console.log('\n2. Buscando dados do plano...');
    
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('plan_id')
      .eq('user_id', TARGET_USER_ID)
      .single();
    
    if (subError) {
      console.error('❌ Erro ao buscar subscription:', subError);
      return;
    }
    
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('id', subscription.plan_id)
      .single();
    
    if (planError) {
      console.error('❌ Erro ao buscar plano:', planError);
      return;
    }
    
    console.log('📊 Dados do plano:');
    Object.keys(plan).forEach(key => {
      console.log(`   ${key}: ${plan[key]}`);
    });
    
    // 3. Criar plan_limits com todos os campos obrigatórios
    console.log('\n3. Criando plan_limits com estrutura completa...');
    
    const planLimitsData = {
      user_id: TARGET_USER_ID,
      plan_id: subscription.plan_id,
      appointments_limit: plan.appointments_limit || 400,
      appointments_used: 0,
      clients_limit: plan.clients_limit || 100, // Valor padrão se não estiver no plano
      whatsapp_messages_limit: plan.whatsapp_limit || plan.whatsapp_messages_limit || 500,
      whatsapp_messages_used: 0,
      current_period_start: '2025-06-17T22:16:16.696+00:00',
      current_period_end: '2025-07-17T22:16:16.696+00:00',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    console.log('Dados a serem inseridos:');
    Object.keys(planLimitsData).forEach(key => {
      console.log(`   ${key}: ${planLimitsData[key]} (${typeof planLimitsData[key]})`);
    });
    
    // 4. Tentar inserir
    const { data: newPlanLimits, error: insertError } = await supabase
      .from('plan_limits')
      .insert(planLimitsData)
      .select()
      .single();
    
    if (insertError) {
      console.error('\n❌ Erro ao inserir plan_limits:', insertError);
      
      // Se ainda há erro, tentar sem o campo clients_limit
      console.log('\n🔧 Tentando inserir sem campos problemáticos...');
      
      const simplifiedData = {
        user_id: TARGET_USER_ID,
        plan_id: subscription.plan_id,
        appointments_limit: plan.appointments_limit || 400,
        appointments_used: 0,
        whatsapp_messages_limit: plan.whatsapp_limit || plan.whatsapp_messages_limit || 500,
        whatsapp_messages_used: 0,
        current_period_start: '2025-06-17T22:16:16.696+00:00',
        current_period_end: '2025-07-17T22:16:16.696+00:00'
      };
      
      const { data: simplifiedResult, error: simplifiedError } = await supabase
        .from('plan_limits')
        .insert(simplifiedData)
        .select()
        .single();
      
      if (simplifiedError) {
        console.error('❌ Erro mesmo com dados simplificados:', simplifiedError);
        
        // Última tentativa: usar upsert
        console.log('\n🔧 Tentativa final com upsert...');
        
        const { data: upsertResult, error: upsertError } = await supabase
          .from('plan_limits')
          .upsert(simplifiedData, { onConflict: 'user_id' })
          .select()
          .single();
        
        if (upsertError) {
          console.error('❌ Erro com upsert:', upsertError);
        } else {
          console.log('✅ Plan_limits criado com upsert!');
          console.log('ID:', upsertResult.id);
        }
      } else {
        console.log('✅ Plan_limits criado com dados simplificados!');
        console.log('ID:', simplifiedResult.id);
      }
    } else {
      console.log('\n✅ Plan_limits criado com sucesso!');
      console.log('ID:', newPlanLimits.id);
    }
    
    // 5. Verificar se foi criado
    console.log('\n5. Verificando se plan_limits foi criado...');
    
    const { data: verifyResult, error: verifyError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', TARGET_USER_ID)
      .single();
    
    if (verifyError) {
      console.error('❌ Plan_limits não foi criado:', verifyError);
    } else {
      console.log('✅ Plan_limits verificado:');
      Object.keys(verifyResult).forEach(key => {
        console.log(`   ${key}: ${verifyResult[key]}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Erro durante verificação:', error);
  }
}

// Executar a função
checkPlanLimitsSchema();