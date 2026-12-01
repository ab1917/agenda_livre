#!/usr/bin/env node

/**
 * Script para testar as correções do dashboard
 * Executa testes das consultas que estavam falhando
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// ID do profissional de teste (do log de erro)
const TEST_PROFESSIONAL_ID = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';

async function testDashboardQueries() {
  console.log('🧪 TESTANDO CORREÇÕES DO DASHBOARD');
  console.log('=====================================\n');

  try {
    // 1. Testar consulta de appointments (que estava dando erro 400)
    console.log('1. 📅 Testando consulta de appointments...');
    const currentDate = new Date();
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(currentDate.getFullYear() - 1);
    
    const { data: appointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .gte('date', oneYearAgo.toISOString().split('T')[0]);

    if (appointmentsError) {
      console.error('❌ Erro na consulta de appointments:', appointmentsError);
    } else {
      console.log(`✅ Consulta de appointments OK - ${appointments?.length || 0} registros encontrados`);
    }

    // 2. Testar consulta de payment_settings (que estava dando erro 406)
    console.log('\n2. 💳 Testando consulta de payment_settings...');
    const { data: paymentSettings, error: paymentError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .eq('is_active', true);

    if (paymentError) {
      console.error('❌ Erro na consulta de payment_settings:', paymentError);
      console.log('💡 Dica: Execute o script fix_dashboard_issues.sql no Supabase');
    } else {
      console.log(`✅ Consulta de payment_settings OK - ${paymentSettings?.length || 0} registros encontrados`);
    }

    // 3. Testar consulta de automation_logs
    console.log('\n3. 📊 Testando consulta de automation_logs...');
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(currentDate.getDate() - 30);
    
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .gte('created_at', thirtyDaysAgo.toISOString().split('T')[0])
      .order('created_at', { ascending: false })
      .limit(20);

    if (logsError) {
      console.error('❌ Erro na consulta de automation_logs:', logsError);
    } else {
      console.log(`✅ Consulta de automation_logs OK - ${logs?.length || 0} registros encontrados`);
    }

    // 4. Testar consulta de whatsapp_connection
    console.log('\n4. 📱 Testando consulta de whatsapp_connection...');
    const { data: whatsappConnection, error: whatsappError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .single();

    if (whatsappError && whatsappError.code !== 'PGRST116') {
      console.error('❌ Erro na consulta de whatsapp_connection:', whatsappError);
    } else {
      console.log('✅ Consulta de whatsapp_connection OK');
    }

    // 5. Testar função get_user_plan_limits
    console.log('\n5. 📋 Testando função get_user_plan_limits...');
    const testUserId = '652ae3c8-7343-460b-9b3f-a5f6932942c7';
    
    const { data: planLimits, error: limitsError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: testUserId });

    if (limitsError) {
      console.error('❌ Erro na função get_user_plan_limits:', limitsError);
      console.log('💡 Dica: Execute o script fix_dashboard_issues.sql no Supabase');
    } else {
      console.log('✅ Função get_user_plan_limits OK');
      console.log('📊 Limites do plano:', planLimits);
    }

    // 6. Testar formatação de datas
    console.log('\n6. 📅 Testando formatação de datas pt-BR...');
    const testDate = new Date();
    
    // Simular formatação pt-BR
    const ptBRDate = new Intl.DateTimeFormat('pt-BR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(testDate);
    
    const ptBRTime = new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(testDate);
    
    console.log(`✅ Data formatada: ${ptBRDate}`);
    console.log(`✅ Hora formatada: ${ptBRTime}`);

    console.log('\n🎉 TESTE CONCLUÍDO!');
    console.log('===================');
    console.log('✅ Se todos os testes passaram, o dashboard deve estar funcionando corretamente');
    console.log('❌ Se algum teste falhou, execute o script fix_dashboard_issues.sql no Supabase');

  } catch (error) {
    console.error('❌ Erro geral durante os testes:', error);
  }
}

// Executar testes
testDashboardQueries().catch(console.error);