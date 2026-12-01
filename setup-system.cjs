#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

console.log('🚀 Configurando Sistema Agenda Livre...');
console.log('=' .repeat(50));

// Função para executar comandos
function runCommand(command, description) {
  try {
    console.log(`\n📋 ${description}...`);
    const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
    console.log(`✅ ${description} - Concluído`);
    return output;
  } catch (error) {
    console.error(`❌ ${description} - Erro:`, error.message);
    return null;
  }
}

// Função para verificar variáveis de ambiente
function checkEnvironmentVariables() {
  console.log('\n🔍 Verificando variáveis de ambiente...');
  
  const requiredVars = [
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_ANON_KEY',
    'EVOLUTION_API_URL',
    'EVOLUTION_API_KEY',
    'N8N_WEBHOOK_URL',
    'N8N_API_KEY'
  ];
  
  const missing = [];
  
  requiredVars.forEach(varName => {
    if (!process.env[varName]) {
      missing.push(varName);
    } else {
      console.log(`✅ ${varName}: ${process.env[varName].substring(0, 20)}...`);
    }
  });
  
  if (missing.length > 0) {
    console.error('❌ Variáveis de ambiente faltando:');
    missing.forEach(varName => console.error(`   - ${varName}`));
    return false;
  }
  
  console.log('✅ Todas as variáveis de ambiente estão configuradas');
  return true;
}

// Função para testar conexão com Supabase
async function testSupabaseConnection() {
  try {
    console.log('\n🔗 Testando conexão com Supabase...');
    
    const { createClient } = require('@supabase/supabase-js');
    const supabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.VITE_SUPABASE_ANON_KEY
    );
    
    const { data, error } = await supabase
      .from('whatsapp_connection')
      .select('count')
      .limit(1);
    
    if (error) {
      throw error;
    }
    
    console.log('✅ Conexão com Supabase funcionando');
    return true;
  } catch (error) {
    console.error('❌ Erro na conexão com Supabase:', error.message);
    return false;
  }
}

// Função para testar Evolution API
async function testEvolutionAPI() {
  try {
    console.log('\n🤖 Testando conexão com Evolution API...');
    
    const fetch = require('node-fetch');
    const response = await fetch(`${process.env.EVOLUTION_API_URL}/manager/fetchInstances`, {
      method: 'GET',
      headers: {
        'apikey': process.env.EVOLUTION_API_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('✅ Conexão com Evolution API funcionando');
    console.log(`📊 Instâncias encontradas: ${data.length || 0}`);
    return true;
  } catch (error) {
    console.error('❌ Erro na conexão com Evolution API:', error.message);
    return false;
  }
}

// Função para testar n8n
async function testN8nConnection() {
  try {
    console.log('\n🔄 Testando conexão com n8n...');
    
    const fetch = require('node-fetch');
    const webhookUrl = `${process.env.N8N_WEBHOOK_URL}agenda-livre/test`;
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        test: true,
        timestamp: new Date().toISOString(),
        message: 'Teste de conexão do sistema'
      })
    });
    
    console.log(`📡 Webhook testado: ${response.status}`);
    console.log('✅ n8n acessível');
    return true;
  } catch (error) {
    console.error('❌ Erro na conexão com n8n:', error.message);
    return false;
  }
}

// Função principal
async function main() {
  try {
    // 1. Verificar variáveis de ambiente
    if (!checkEnvironmentVariables()) {
      console.log('\n❌ Configure as variáveis de ambiente no arquivo .env antes de continuar.');
      process.exit(1);
    }
    
    // 2. Instalar dependências se necessário
    if (!fs.existsSync('node_modules')) {
      runCommand('npm install', 'Instalando dependências');
    }
    
    // 3. Testar conexões
    const supabaseOk = await testSupabaseConnection();
    const evolutionOk = await testEvolutionAPI();
    const n8nOk = await testN8nConnection();
    
    // 4. Construir aplicação
    runCommand('npm run build', 'Construindo aplicação frontend');
    
    // 5. Resumo
    console.log('\n' + '=' .repeat(50));
    console.log('📊 RESUMO DA CONFIGURAÇÃO');
    console.log('=' .repeat(50));
    console.log(`🗄️  Supabase: ${supabaseOk ? '✅ OK' : '❌ ERRO'}`);
    console.log(`🤖 Evolution API: ${evolutionOk ? '✅ OK' : '❌ ERRO'}`);
    console.log(`🔄 n8n: ${n8nOk ? '✅ OK' : '❌ ERRO'}`);
    
    if (supabaseOk && evolutionOk && n8nOk) {
      console.log('\n🎉 Sistema configurado com sucesso!');
      console.log('\n📋 Próximos passos:');
      console.log('1. Iniciar o servidor API: npm run server');
      console.log('2. Importar o workflow n8n: n8n/whatsapp_connection_workflow_multi_client.json');
      console.log('3. Configurar webhook na Evolution API para cada instância');
      console.log('4. Testar criação de instância WhatsApp no painel admin');
    } else {
      console.log('\n⚠️  Alguns serviços apresentaram problemas.');
      console.log('Verifique as configurações e tente novamente.');
    }
    
  } catch (error) {
    console.error('❌ Erro durante a configuração:', error.message);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = { main, checkEnvironmentVariables, testSupabaseConnection, testEvolutionAPI, testN8nConnection };