const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function migrateSimple() {
  console.log('🔄 Migração simples de plan_limits para stripe_payments...\n');
  
  try {
    // 1. Buscar dados da plan_limits (sem JOIN com plans)
    console.log('1. Buscando dados da plan_limits...');
    const { data: planLimitsData, error: planLimitsError } = await supabase
      .from('plan_limits')
      .select('user_id, current_period_start, current_period_end, created_at');
    
    if (planLimitsError) {
      console.error('❌ Erro ao buscar plan_limits:', planLimitsError.message);
      return;
    }
    
    console.log(`✅ Encontrados ${planLimitsData?.length || 0} registros na plan_limits\n`);
    
    if (!planLimitsData || planLimitsData.length === 0) {
      console.log('Nenhum dado para migrar.');
      return;
    }
    
    // 2. Verificar se a função register_stripe_payment existe
    console.log('2. Testando função register_stripe_payment...');
    try {
      // Teste simples para ver se a função existe
      const { error: testError } = await supabase.rpc('register_stripe_payment', {
        p_user_id: '00000000-0000-0000-0000-000000000000', // UUID fake para teste
        p_stripe_payment_intent_id: 'test_intent',
        p_amount_cents: 2990,
        p_status: 'test',
        p_plan_name: 'Test Plan',
        p_payment_date: new Date().toISOString()
      });
      
      if (testError && testError.message.includes('Could not find the function')) {
        console.log('❌ Função register_stripe_payment não existe');
        console.log('💡 Você precisa executar os scripts SQL primeiro no Supabase');
        return;
      } else {
        console.log('✅ Função register_stripe_payment existe (erro esperado no teste)');
      }
    } catch (error) {
      console.log('⚠️ Erro no teste da função (normal):', error.message);
    }
    
    // 3. Migrar dados usando INSERT direto (sem função)
    console.log('\n3. Migrando dados diretamente...');
    let migratedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;
    
    for (const planLimit of planLimitsData) {
      try {
        console.log(`   Processando usuário: ${planLimit.user_id}`);
        
        // Verificar se já existe pagamento para este usuário
        const { count: existingPayments } = await supabase
          .from('stripe_payments')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', planLimit.user_id);
        
        if (existingPayments && existingPayments > 0) {
          console.log(`   ⏭️ Usuário já tem ${existingPayments} pagamento(s), pulando...`);
          skippedCount++;
          continue;
        }
        
        // Preparar dados para migração
        const paymentDate = planLimit.current_period_start || planLimit.created_at;
        const planName = 'Plano Migrado';
        const amountCents = 2990; // R$ 29,90 padrão
        
        // Calcular datas do período
        const periodStart = new Date(paymentDate);
        const periodEnd = new Date(periodStart);
        periodEnd.setMonth(periodEnd.getMonth() + 1);
        
        const nextBilling = new Date(periodStart);
        nextBilling.setMonth(nextBilling.getMonth() + 1);
        
        // Inserir diretamente na tabela
        const { error: insertError } = await supabase
          .from('stripe_payments')
          .insert({
            user_id: planLimit.user_id,
            stripe_payment_intent_id: `migrated_${planLimit.user_id}_${Date.now()}`,
            amount_cents: amountCents,
            currency: 'brl',
            status: 'succeeded',
            plan_name: planName,
            billing_period: 'monthly',
            payment_date: paymentDate,
            period_start: periodStart.toISOString(),
            period_end: periodEnd.toISOString(),
            next_billing_date: nextBilling.toISOString(),
            stripe_metadata: JSON.stringify({
              migrated: true,
              source: 'plan_limits',
              original_created_at: planLimit.created_at
            })
          });
        
        if (insertError) {
          console.error(`   ❌ Erro ao migrar usuário ${planLimit.user_id}:`, insertError.message);
          errorCount++;
        } else {
          console.log(`   ✅ Migrado com sucesso`);
          migratedCount++;
        }
        
      } catch (error) {
        console.error(`   ❌ Erro inesperado para usuário ${planLimit.user_id}:`, error.message);
        errorCount++;
      }
    }
    
    // 4. Resumo da migração
    console.log('\n📊 Resumo da migração:');
    console.log(`   ✅ Migrados com sucesso: ${migratedCount}`);
    console.log(`   ⏭️ Pulados (já existiam): ${skippedCount}`);
    console.log(`   ❌ Erros: ${errorCount}`);
    console.log(`   📝 Total processados: ${migratedCount + skippedCount + errorCount}`);
    
    // 5. Verificar resultado
    if (migratedCount > 0) {
      console.log('\n5. Verificando dados migrados...');
      const { count: totalPayments } = await supabase
        .from('stripe_payments')
        .select('*', { count: 'exact', head: true });
      
      console.log(`✅ Total de pagamentos na tabela stripe_payments: ${totalPayments || 0}`);
      
      // Mostrar alguns exemplos
      const { data: samplePayments } = await supabase
        .from('stripe_payments')
        .select('user_id, plan_name, amount_cents, payment_date, next_billing_date')
        .eq('status', 'succeeded')
        .order('created_at', { ascending: false })
        .limit(3);
      
      if (samplePayments && samplePayments.length > 0) {
        console.log('\n📋 Exemplos de dados migrados:');
        samplePayments.forEach((payment, index) => {
          console.log(`   ${index + 1}. Usuário: ${payment.user_id}`);
          console.log(`      Plano: ${payment.plan_name}`);
          console.log(`      Valor: R$ ${(payment.amount_cents / 100).toFixed(2)}`);
          console.log(`      Pagamento: ${payment.payment_date}`);
          console.log(`      Próxima cobrança: ${payment.next_billing_date}`);
          console.log('');
        });
      }
    }
    
    console.log('🎉 Migração concluída!');
    
  } catch (error) {
    console.error('❌ Erro durante migração:', error);
  }
}

// Executar migração
migrateSimple();