#!/usr/bin/env node

/**
 * Script para diagnosticar problemas específicos do dashboard no banco de dados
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
const TEST_USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

async function diagnoseDashboard() {
  console.log('🔍 DIAGNÓSTICO DO DASHBOARD - BANCO DE DADOS');
  console.log('=============================================\n');

  try {
    // 1. Verificar estrutura da tabela payment_settings
    console.log('1. 💳 Verificando estrutura da tabela payment_settings...');
    
    const { data: paymentSettingsStructure, error: structureError } = await supabase
      .rpc('exec_sql', { 
        sql: `
          SELECT column_name, data_type, is_nullable, column_default
          FROM information_schema.columns 
          WHERE table_name = 'payment_settings' 
          ORDER BY ordinal_position;
        `
      });

    if (structureError) {
      console.log('⚠️ Não foi possível verificar estrutura via RPC, tentando consulta direta...');
      
      // Tentar consulta direta para verificar se a tabela existe
      const { data: testQuery, error: testError } = await supabase
        .from('payment_settings')
        .select('*')
        .limit(1);
        
      if (testError) {
        console.error('❌ Erro ao acessar payment_settings:', testError);
        console.log('💡 Código do erro:', testError.code);
        console.log('💡 Mensagem:', testError.message);
      } else {
        console.log('✅ Tabela payment_settings existe e é acessível');
        console.log('📊 Exemplo de registro:', testQuery?.[0] || 'Nenhum registro encontrado');
      }
    } else {
      console.log('✅ Estrutura da tabela payment_settings:');
      console.table(paymentSettingsStructure);
    }

    // 2. Verificar dados específicos do profissional de teste
    console.log('\n2. 👤 Verificando dados do profissional de teste...');
    
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('id', TEST_PROFESSIONAL_ID)
      .single();

    if (profError) {
      console.error('❌ Erro ao buscar profissional:', profError);
    } else {
      console.log('✅ Profissional encontrado:', {
        id: professional.id,
        user_id: professional.user_id,
        name: professional.name || 'Nome não definido'
      });
    }

    // 3. Verificar appointments com data correta
    console.log('\n3. 📅 Verificando appointments (últimos 30 dias)...');
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const { data: appointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select('id, date, status, client_name, created_at')
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .gte('date', thirtyDaysAgo.toISOString().split('T')[0])
      .order('date', { ascending: false })
      .limit(5);

    if (appointmentsError) {
      console.error('❌ Erro ao buscar appointments:', appointmentsError);
    } else {
      console.log(`✅ Appointments encontrados: ${appointments?.length || 0}`);
      if (appointments && appointments.length > 0) {
        console.log('📋 Últimos appointments:');
        appointments.forEach(apt => {
          console.log(`  - ${apt.date} | ${apt.client_name || 'Cliente não identificado'} | ${apt.status}`);
        });
      }
    }

    // 4. Verificar payment_settings específico do profissional
    console.log('\n4. 💳 Verificando payment_settings do profissional...');
    
    const { data: paymentSettings, error: paymentError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('professional_id', TEST_PROFESSIONAL_ID);

    if (paymentError) {
      console.error('❌ Erro ao buscar payment_settings:', paymentError);
      console.log('💡 Código do erro:', paymentError.code);
      console.log('💡 Mensagem:', paymentError.message);
      
      if (paymentError.code === '42501') {
        console.log('🔒 Erro de permissão - verificando políticas RLS...');
      }
    } else {
      console.log(`✅ Payment settings encontrados: ${paymentSettings?.length || 0}`);
      if (paymentSettings && paymentSettings.length > 0) {
        paymentSettings.forEach(setting => {
          console.log(`  - Provider: ${setting.provider} | Ativo: ${setting.is_active} | Criado: ${setting.created_at}`);
        });
      }
    }

    // 5. Verificar automation_logs
    console.log('\n5. 📊 Verificando automation_logs...');
    
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('id, event_type, status, created_at')
      .eq('professional_id', TEST_PROFESSIONAL_ID)
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at', { ascending: false })
      .limit(5);

    if (logsError) {
      console.error('❌ Erro ao buscar automation_logs:', logsError);
    } else {
      console.log(`✅ Automation logs encontrados: ${logs?.length || 0}`);
      if (logs && logs.length > 0) {
        console.log('📋 Últimos logs:');
        logs.forEach(log => {
          console.log(`  - ${log.created_at} | ${log.event_type} | ${log.status}`);
        });
      }
    }

    // 6. Verificar subscriptions
    console.log('\n6. 📋 Verificando subscriptions...');
    
    const { data: subscriptions, error: subError } = await supabase
      .from('subscriptions')
      .select('*, pl