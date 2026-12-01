#!/usr/bin/env node

/**
 * Script para debugar problemas de autenticação e sessão
 * Verifica se o usuário está autenticado e tem acesso às configurações de pagamento
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Cores para logs
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function debugAuthSession() {
  try {
    log('🔍 DEBUGANDO PROBLEMAS DE AUTENTICAÇÃO', 'cyan');
    log('=' .repeat(50), 'cyan');

    // Verificar variáveis de ambiente
    log('\n1️⃣ Verificando variáveis de ambiente...', 'blue');
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseAnonKey) {
      log('❌ Variáveis de ambiente não encontradas!', 'red');
      log('SUPABASE_URL:', supabaseUrl ? '✅ Definida' : '❌ Não definida');
      log('SUPABASE_ANON_KEY:', supabaseAnonKey ? '✅ Definida' : '❌ Não definida');
      return;
    }
    
    log('✅ Variáveis de ambiente OK', 'green');

    // Criar cliente Supabase
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    });

    // Verificar sessão atual
    log('\n2️⃣ Verificando sessão atual...', 'blue');
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      log(`❌ Erro ao obter sessão: ${sessionError.message}`, 'red');
      return;
    }

    if (!session) {
      log('❌ Nenhuma sessão ativa encontrada', 'red');
      log('\n💡 SOLUÇÕES POSSÍVEIS:', 'yellow');
      log('1. Faça login novamente na aplicação', 'yellow');
      log('2. Verifique se o localStorage não foi limpo', 'yellow');
      log('3. Verifique se não há conflitos de domínio/subdomínio', 'yellow');
      return;
    }

    log('✅ Sessão ativa encontrada', 'green');
    log(`👤 Usuário: ${session.user.email}`, 'green');
    log(`🆔 User ID: ${session.user.id}`, 'green');

    // Verificar se o usuário tem um profissional associado
    log('\n3️⃣ Verificando profissional associado...', 'blue');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name, user_id')
      .eq('user_id', session.user.id);

    if (profError) {
      log(`❌ Erro ao buscar profissional: ${profError.message}`, 'red');
      return;
    }

    if (!professionals || professionals.length === 0) {
      log('❌ Nenhum profissional encontrado para este usuário', 'red');
      log('\n💡 SOLUÇÕES POSSÍVEIS:', 'yellow');
      log('1. Verifique se o usuário foi cadastrado como profissional', 'yellow');
      log('2. Verifique se o user_id na tabela professionals está correto', 'yellow');
      return;
    }

    const professional = professionals[0];
    log('✅ Profissional encontrado', 'green');
    log(`👨‍⚕️ Nome: ${professional.name}`, 'green');
    log(`🆔 Professional ID: ${professional.id}`, 'green');

    // Testar acesso às configurações de pagamento
    log('\n4️⃣ Testando acesso às configurações de pagamento...', 'blue');
    const { data: paymentSettings, error: paymentError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('professional_id', professional.id);

    if (paymentError) {
      log(`❌ Erro ao acessar payment_settings: ${paymentError.message}`, 'red');
      log('\n💡 POSSÍVEIS CAUSAS:', 'yellow');
      log('1. Políticas RLS muito restritivas', 'yellow');
      log('2. Problema com auth.uid() no RLS', 'yellow');
      log('3. Tabela payment_settings não existe ou não tem RLS habilitado', 'yellow');
      return;
    }

    log('✅ Acesso às configurações de pagamento OK', 'green');
    log(`📊 Configurações encontradas: ${paymentSettings.length}`, 'green');

    // Testar inserção de configuração de teste
    log('\n5️⃣ Testando inserção de configuração de teste...', 'blue');
    const testConfig = {
      professional_id: professional.id,
      provider: 'test_provider',
      config: { test: true },
      is_active: false
    };

    const { data: insertResult, error: insertError } = await supabase
      .from('payment_settings')
      .insert(testConfig)
      .select();

    if (insertError) {
      log(`❌ Erro ao inserir configuração de teste: ${insertError.message}`, 'red');
      log('\n💡 POSSÍVEIS CAUSAS:', 'yellow');
      log('1. Política RLS de INSERT muito restritiva', 'yellow');
      log('2. Problema com WITH CHECK no RLS', 'yellow');
      log('3. Conflito de dados ou constraints', 'yellow');
    } else {
      log('✅ Inserção de configuração de teste OK', 'green');
      
      // Limpar configuração de teste
      await supabase
        .from('payment_settings')
        .delete()
        .eq('id', insertResult[0].id);
      
      log('🧹 Configuração de teste removida', 'green');
    }

    log('\n🎯 RESUMO DO DIAGNÓSTICO:', 'cyan');
    log('=' .repeat(30), 'cyan');
    log('✅ Variáveis de ambiente: OK', 'green');
    log('✅ Sessão ativa: OK', 'green');
    log('✅ Profissional associado: OK', 'green');
    log('✅ Acesso às configurações: OK', 'green');
    
    if (!insertError) {
      log('✅ Inserção de configurações: OK', 'green');
      log('\n🎉 TUDO FUNCIONANDO CORRETAMENTE!', 'green');
      log('\n💡 Se ainda há erro na aplicação, pode ser:', 'yellow');
      log('1. Problema no frontend (cliente Supabase diferente)', 'yellow');
      log('2. Problema de timing (sessão expira durante a operação)', 'yellow');
      log('3. Problema de CORS ou CSP', 'yellow');
    } else {
      log('❌ Inserção de configurações: FALHOU', 'red');
    }

  } catch (error) {
    log(`\n💥 Erro inesperado: ${error.message}`, 'red');
    console.error(error);
  }
}

// Executar diagnóstico
debugAuthSession();