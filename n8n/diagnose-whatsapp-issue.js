#!/usr/bin/env node

/**
 * Script para diagnosticar problemas com os webhooks WhatsApp
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

// Carregar variáveis do .env
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^['"]|['"]$/g, '');
      if (key && value) {
        process.env[key] = value;
      }
    }
  });
}

const N8N_URL = process.env.N8N_WEBHOOK_URL?.replace('/webhook/', '') || 'https://n8n.ab7digital.com.br';

console.log('🔍 Diagnóstico dos Webhooks WhatsApp');
console.log(`🔗 N8N URL: ${N8N_URL}`);

async function testBasicConnectivity() {
  console.log('\n1️⃣ Testando conectividade básica com n8n...');
  
  try {
    const response = await fetch(N8N_URL, { method: 'HEAD' });
    console.log(`✅ n8n acessível - Status: ${response.status}`);
    return true;
  } catch (error) {
    console.log(`❌ n8n não acessível - Erro: ${error.message}`);
    return false;
  }
}

async function testWebhookEndpoints() {
  console.log('\n2️⃣ Testando endpoints dos webhooks...');
  
  const webhooks = [
    { name: 'Confirmação', path: '/webhook/whatsapp/confirmation' },
    { name: 'Lembrete', path: '/webhook/whatsapp/reminder' },
    { name: 'Teste Genérico', path: '/webhook/test' }
  ];
  
  for (const webhook of webhooks) {
    try {
      const url = `${N8N_URL}${webhook.path}`;
      console.log(`\n🔗 Testando: ${webhook.name}`);
      console.log(`   URL: ${url}`);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          test: true,
          appointment_id: 'test-123',
          number: '5511999999999'
        })
      });
      
      const responseText = await response.text();
      
      console.log(`   Status: ${response.status} ${response.statusText}`);
      console.log(`   Resposta: ${responseText.substring(0, 200)}${responseText.length > 200 ? '...' : ''}`);
      
      if (response.status === 403) {
        console.log('   🚨 Erro 403: Problema de autenticação');
      } else if (response.status === 404) {
        console.log('   🚨 Erro 404: Webhook não registrado');
      } else if (response.status >= 200 && response.status < 300) {
        console.log('   ✅ Webhook funcionando');
      }
      
    } catch (error) {
      console.log(`   ❌ Erro: ${error.message}`);
    }
  }
}

async function testWithDifferentAuth() {
  console.log('\n3️⃣ Testando diferentes métodos de autenticação...');
  
  const authMethods = [
    { name: 'Sem autenticação', headers: {} },
    { name: 'API Key no header', headers: { 'apikey': process.env.N8N_API_KEY } },
    { name: 'Authorization Bearer', headers: { 'Authorization': `Bearer ${process.env.N8N_API_KEY}` } },
    { name: 'X-N8N-API-KEY', headers: { 'X-N8N-API-KEY': process.env.N8N_API_KEY } }
  ];
  
  for (const method of authMethods) {
    try {
      console.log(`\n🔐 Testando: ${method.name}`);
      
      const response = await fetch(`${N8N_URL}/webhook/whatsapp/confirmation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...method.headers
        },
        body: JSON.stringify({
          appointment_id: 'test-123',
          number: '5511999999999'
        })
      });
      
      console.log(`   Status: ${response.status} ${response.statusText}`);
      
      if (response.status !== 403) {
        const responseText = await response.text();
        console.log(`   ✅ Método funcionou! Resposta: ${responseText.substring(0, 100)}`);
      }
      
    } catch (error) {
      console.log(`   ❌ Erro: ${error.message}`);
    }
  }
}

async function checkN8nHealth() {
  console.log('\n4️⃣ Verificando saúde do n8n...');
  
  const healthEndpoints = [
    '/healthz',
    '/health',
    '/api/v1/workflows',
    '/webhook'
  ];
  
  for (const endpoint of healthEndpoints) {
    try {
      const response = await fetch(`${N8N_URL}${endpoint}`, {
        method: 'GET',
        headers: {
          'X-N8N-API-KEY': process.env.N8N_API_KEY
        }
      });
      
      console.log(`   ${endpoint}: ${response.status} ${response.statusText}`);
      
    } catch (error) {
      console.log(`   ${endpoint}: ❌ ${error.message}`);
    }
  }
}

async function generateCurlCommands() {
  console.log('\n5️⃣ Comandos curl para teste manual:');
  
  console.log(`
# Teste básico de confirmação
curl -X POST "${N8N_URL}/webhook/whatsapp/confirmation" \\
  -H "Content-Type: application/json" \\
  -d '{
    "appointment_id": "test-123",
    "number": "5511999999999",
    "client_phone": "5511999999999"
  }'

# Teste básico de lembrete  
curl -X POST "${N8N_URL}/webhook/whatsapp/reminder" \\
  -H "Content-Type: application/json" \\
  -d '{
    "appointment_id": "test-123",
    "professional_id": "test-prof",
    "client_phone": "5511999999999",
    "client_name": "Teste"
  }'

# Teste com autenticação
curl -X POST "${N8N_URL}/webhook/whatsapp/confirmation" \\
  -H "Content-Type: application/json" \\
  -H "apikey: ${process.env.N8N_API_KEY}" \\
  -d '{
    "appointment_id": "test-123",
    "number": "5511999999999"
  }'
  `);
}

async function main() {
  console.log('🚀 Iniciando diagnóstico completo...\n');
  
  const isConnected = await testBasicConnectivity();
  
  if (isConnected) {
    await testWebhookEndpoints();
    await testWithDifferentAuth();
    await checkN8nHealth();
  }
  
  await generateCurlCommands();
  
  console.log('\n📋 RESUMO DO DIAGNÓSTICO:');
  console.log('1. Verifique os logs acima para identificar o problema');
  console.log('2. Se erro 403: problema de autenticação nos workflows');
  console.log('3. Se erro 404: workflows não estão importados/ativos');
  console.log('4. Use os comandos curl para teste manual');
  console.log('5. Importe os workflows de teste: whatsapp-*-test.json');
  
  console.log('\n✅ Diagnóstico concluído!');
}

main().catch(error => {
  console.error('💥 Erro no diagnóstico:', error);
  process.exit(1);
});