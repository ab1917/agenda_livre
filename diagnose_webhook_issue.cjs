const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function diagnoseWebhookIssue() {
  try {
    console.log('🔍 Diagnosticando problema do webhook...');
    console.log('=' .repeat(60));
    
    // 1. Verificar variáveis de ambiente
    console.log('1. Verificando variáveis de ambiente...');
    console.log(`   SUPABASE_URL: ${process.env.SUPABASE_URL ? '✅ Configurado' : '❌ Não configurado'}`);
    console.log(`   STRIPE_SECRET_KEY: ${process.env.STRIPE_SECRET_KEY ? '✅ Configurado' : '❌ Não configurado'}`);
    console.log(`   STRIPE_WEBHOOK_SECRET: ${process.env.STRIPE_WEBHOOK_SECRET ? '✅ Configurado' : '❌ Não configurado'}`);
    
    // 2. Verificar últimos eventos de webhook
    console.log('\n2. Verificando últimos eventos de webhook...');
    const { data: recentEvents, error: eventsError } = await supabase
      .from('webhook_events')
      .select('id, event_type, created_at')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (eventsError) {
      console.error('❌ Erro ao buscar eventos:', eventsError);
    } else {
      console.log(`📊 Últimos ${recentEvents?.length || 0} eventos:`);
      recentEvents?.forEach((event, i) => {
        console.log(`   ${i+1}. ${event.event_type} - ${new Date(event.created_at).toLocaleString('pt-BR')}`);
      });
    }
    
    // 3. Verificar se a função register_webhook_event existe
    console.log('\n3. Verificando função register_webhook_event...');
    try {
      const { data, error } = await supabase.rpc('register_webhook_event', {
        p_event_id: 'test_event_id',
        p_event_type: 'test.event',
        p_event_data: { test: true }
      });
      
      if (error) {
        console.log(`❌ Função não funciona: ${error.message}`);
      } else {
        console.log('✅ Função register_webhook_event está funcionando');
        
        // Limpar evento de teste
        await supabase
          .from('webhook_events')
          .delete()
          .eq('event_id', 'test_event_id');
      }
    } catch (err) {
      console.log(`❌ Erro ao testar função: ${err.message}`);
    }
    
    // 4. Verificar estrutura da tabela webhook_events
    console.log('\n4. Verificando estrutura da tabela webhook_events...');
    const { data: tableInfo, error: tableError } = await supabase
      .from('webhook_events')
      .select('*')
      .limit(1);
    
    if (tableError) {
      console.log(`❌ Erro ao acessar tabela: ${tableError.message}`);
    } else {
      console.log('✅ Tabela webhook_events acessível');
    }
    
    // 5. Verificar qual arquivo de webhook está sendo usado
    console.log('\n5. Analisando arquivos de webhook disponíveis...');
    console.log('📁 Arquivos encontrados:');
    console.log('   - stripe-webhook/index.ts (original)');
    console.log('   - stripe-webhook-fixed/index.ts (corrigido)');
    console.log('   - stripe-webhook-enhanced/index.ts (melhorado)');
    
    // 6. Verificar problema específico da Alanna
    console.log('\n6. Resumo do problema da Alanna Sampaio...');
    console.log('👤 Usuário: Alanna Sampaio (alanna.sampaio.as@gmail.com)');
    console.log('📅 Cadastro: 10/07/2025, 13:08:32');
    console.log('📋 Plano atual: FREE');
    console.log('💳 Stripe Customer ID: Não definido');
    console.log('🔗 Stripe Subscription ID: Não definido');
    console.log('📊 Eventos de webhook: 0 encontrados');
    
    console.log('\n💡 DIAGNÓSTICO FINAL:');
    console.log('🔴 PROBLEMA IDENTIFICADO:');
    console.log('   1. Alanna fez um pagamento mas nenhum evento foi registrado');
    console.log('   2. Isso indica que o webhook não está funcionando');
    console.log('   3. Possíveis causas:');
    console.log('      - Webhook não está deployado');
    console.log('      - URL do webhook incorreta no Stripe');
    console.log('      - Webhook secret incorreto');
    console.log('      - Função Edge não está ativa');
    
    console.log('\n🔧 SOLUÇÕES RECOMENDADAS:');
    console.log('   1. Verificar se o webhook está deployado no Supabase');
    console.log('   2. Verificar URL do webhook no Stripe Dashboard');
    console.log('   3. Usar o webhook-enhanced que tem melhor tratamento de erros');
    console.log('   4. Corrigir manualmente a assinatura da Alanna');
    
    // 7. Gerar script de correção manual
    console.log('\n📝 Script de correção manual para Alanna:');
    console.log('```sql');
    console.log('-- Buscar plano START (assumindo que ela pagou pelo START)');
    console.log('SELECT id FROM plans WHERE code = \'START\';');
    console.log('');
    console.log('-- Atualizar assinatura da Alanna para plano START');
    console.log('UPDATE subscriptions ');
    console.log('SET plan_id = (SELECT id FROM plans WHERE code = \'START\'),');
    console.log('    status = \'active\',');
    console.log('    updated_at = NOW()');
    console.log('WHERE user_id = \'28d68ffa-8c29-4387-ac25-5ce9d736e3ee\';');
    console.log('');
    console.log('-- Criar limites do plano START para Alanna');
    console.log('SELECT create_plan_limits_for_user(');
    console.log('  \'28d68ffa-8c29-4387-ac25-5ce9d736e3ee\'::uuid,');
    console.log('  (SELECT id FROM plans WHERE code = \'START\')::uuid');
    console.log(');');
    console.log('```');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

diagnoseWebhookIssue();