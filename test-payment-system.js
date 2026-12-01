#!/usr/bin/env node

/**
 * Script de teste para o sistema de pagamentos multi-provedor
 * Testa as Edge Functions e a integração com os provedores
 */

import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';

// Configurações do Supabase
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

// Carregar variáveis de ambiente do arquivo .env
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Dados de teste
const testPaymentData = {
  professionalId: 'test-professional-id',
  amount: 5000, // R$ 50,00 em centavos
  description: 'Teste de pagamento - Consulta médica',
  clientName: 'João Silva',
  clientEmail: 'joao.silva@email.com',
  clientPhone: '11999999999',
  paymentMethod: 'credit_card',
  installments: 1
};

// Cores para output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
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

function logSection(title) {
  log(`\n${'='.repeat(60)}`, 'cyan');
  log(`${title}`, 'bright');
  log(`${'='.repeat(60)}`, 'cyan');
}

function logTest(testName) {
  log(`\n🧪 ${testName}`, 'yellow');
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

// Teste de conectividade com Supabase
async function testSupabaseConnection() {
  logTest('Testando conexão com Supabase');
  
  try {
    const { data, error } = await supabase
      .from('professionals')
      .select('id')
      .limit(1);
    
    if (error) {
      throw error;
    }
    
    logSuccess('Conexão com Supabase estabelecida');
    return true;
  } catch (error) {
    logError(`Erro na conexão com Supabase: ${error.message}`);
    return false;
  }
}

// Teste das Edge Functions
async function testEdgeFunction(functionName, testData) {
  logTest(`Testando Edge Function: ${functionName}`);
  
  try {
    const { data, error } = await supabase.functions.invoke(functionName, {
      body: testData
    });
    
    if (error) {
      throw error;
    }
    
    logSuccess(`Edge Function ${functionName} respondeu com sucesso`);
    logInfo(`Resposta: ${JSON.stringify(data, null, 2)}`);
    return data;
  } catch (error) {
    logError(`Erro na Edge Function ${functionName}: ${error.message}`);
    return null;
  }
}

// Teste de configurações de pagamento
async function testPaymentSettings() {
  logTest('Testando configurações de pagamento');
  
  try {
    const { data, error } = await supabase
      .from('payment_settings')
      .select('*')
      .limit(5);
    
    if (error) {
      throw error;
    }
    
    logSuccess(`Encontradas ${data.length} configurações de pagamento`);
    
    if (data.length > 0) {
      logInfo('Configurações encontradas:');
      data.forEach(setting => {
        log(`  - ${setting.provider} (${setting.is_active ? 'ativo' : 'inativo'}) - Professional: ${setting.professional_id}`, 'blue');
      });
    }
    
    return data;
  } catch (error) {
    logError(`Erro ao buscar configurações: ${error.message}`);
    return [];
  }
}

// Teste de webhooks
async function testWebhookEndpoints() {
  logTest('Testando endpoints de webhook');
  
  const webhookEndpoints = [
    'mercadopago-webhook',
    'pagseguro-webhook',
    'stripe-webhook'
  ];
  
  for (const endpoint of webhookEndpoints) {
    try {
      const url = `${SUPABASE_URL}/functions/v1/${endpoint}?professional_id=test`;
      const response = await fetch(url, {
        method: 'OPTIONS',
        headers: {
          'Origin': 'https://agendalivre.ab7digital.com.br'
        }
      });
      
      if (response.ok) {
        logSuccess(`Webhook ${endpoint} está acessível (CORS OK)`);
      } else {
        logError(`Webhook ${endpoint} retornou status ${response.status}`);
      }
    } catch (error) {
      logError(`Erro ao testar webhook ${endpoint}: ${error.message}`);
    }
  }
}

// Teste de tabelas do banco
async function testDatabaseTables() {
  logTest('Testando estrutura do banco de dados');
  
  const tables = [
    'payment_settings',
    'payments',
    'appointments',
    'professionals'
  ];
  
  for (const table of tables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);
      
      if (error) {
        logError(`Erro na tabela ${table}: ${error.message}`);
      } else {
        logSuccess(`Tabela ${table} está acessível`);
      }
    } catch (error) {
      logError(`Erro ao testar tabela ${table}: ${error.message}`);
    }
  }
}

// Teste completo do sistema
async function runFullTest() {
  logSection('TESTE COMPLETO DO SISTEMA DE PAGAMENTOS');
  
  // 1. Teste de conectividade
  logSection('1. CONECTIVIDADE');
  const supabaseOk = await testSupabaseConnection();
  
  if (!supabaseOk) {
    logError('Falha na conectividade básica. Abortando testes.');
    return;
  }
  
  // 2. Teste de estrutura do banco
  logSection('2. ESTRUTURA DO BANCO DE DADOS');
  await testDatabaseTables();
  
  // 3. Teste de configurações
  logSection('3. CONFIGURAÇÕES DE PAGAMENTO');
  const settings = await testPaymentSettings();
  
  // 4. Teste de webhooks
  logSection('4. ENDPOINTS DE WEBHOOK');
  await testWebhookEndpoints();
  
  // 5. Teste das Edge Functions (apenas se houver configurações)
  if (settings.length > 0) {
    logSection('5. EDGE FUNCTIONS DE PAGAMENTO');
    
    const edgeFunctions = [
      'mercadopago-payment',
      'pagseguro-payment',
      'stripe-payment'
    ];
    
    for (const func of edgeFunctions) {
      await testEdgeFunction(func, testPaymentData);
    }
  } else {
    logSection('5. EDGE FUNCTIONS DE PAGAMENTO');
    logInfo('Pulando teste das Edge Functions - nenhuma configuração encontrada');
  }
  
  // 6. Resumo
  logSection('RESUMO DOS TESTES');
  logInfo('Testes concluídos. Verifique os resultados acima.');
  
  if (settings.length === 0) {
    log('\n⚠️  ATENÇÃO:', 'yellow');
    log('Nenhuma configuração de pagamento foi encontrada.', 'yellow');
    log('Para testar completamente o sistema:', 'yellow');
    log('1. Acesse a interface de configurações de pagamento', 'yellow');
    log('2. Configure pelo menos um provedor (Mercado Pago, PagSeguro ou Stripe)', 'yellow');
    log('3. Execute este teste novamente', 'yellow');
  }
}

// Executar teste específico se fornecido como argumento
async function main() {
  const args = process.argv.slice(2);
  const testType = args[0];
  
  switch (testType) {
    case 'supabase':
      await testSupabaseConnection();
      break;
    case 'settings':
      await testPaymentSettings();
      break;
    case 'webhooks':
      await testWebhookEndpoints();
      break;
    case 'database':
      await testDatabaseTables();
      break;
    case 'edge':
      const functions = ['mercadopago-payment', 'pagseguro-payment', 'stripe-payment'];
      for (const func of functions) {
        await testEdgeFunction(func, testPaymentData);
      }
      break;
    default:
      await runFullTest();
  }
}

// Executar se chamado diretamente
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(error => {
    logError(`Erro fatal: ${error.message}`);
    process.exit(1);
  });
}

export {
  testSupabaseConnection,
  testPaymentSettings,
  testWebhookEndpoints,
  testDatabaseTables,
  testEdgeFunction
};
