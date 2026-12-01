#!/usr/bin/env node

/**
 * Script de teste detalhado para debug dos workflows WhatsApp
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const { createClient } = require('@supabase/supabase-js');

// Carregar variáveis do .env manualmente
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

const N8N_URL = process.env.N8N_WEBHOOK_URL || 'https://n8n.ab7digital.com.br';
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const N8N_API_KEY = process.env.N8N_API_KEY;

console.log('🔧 Configurações de Debug:');
console.log('   N8N_URL:', N8N_URL);
console.log('   N8N_API_KEY:', N8N_API_KEY ? '✓ Configurado' : '✗ Não configurado');
console.log('   SUPABASE_URL:', SUPABASE_URL);

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function testWebhookWithDifferentAuth() {
  console.log('\n🧪 Testando webhook com diferentes métodos de autenticação...');
  
  // Buscar um agendamento existente para teste
  const { data: appointments } = await supabase
    .from('appointments')
    .select('*')
    .limit(1);
  
  if (!appointments || appointments.length === 0) {
    console.log('❌ Nenhum agendamento encontrado para teste');
    return;
  }
  
  const appointment = appointments[0];
  console.log('✅ Usando agendamento existente:', appointment.id);
  
  const payload = {
    appointment_id: appointment.id,
    number: appointment.client_phone || '5579996117137',
    client_phone: appointment.client_phone || '5579996117137'
  };
  
  console.log('📤 Payload de teste:', JSON.stringify(payload, null, 2));
  
  // Teste 1: Sem autenticação
  console.log('\n1️⃣ Testando sem autenticação...');
  await testWebhook(payload, {});
  
  // Teste 2: Com Authorization Bearer
  console.log('\n2️⃣ Testando com Authorization Bearer...');
  await testWebhook(payload, {
    'Authorization': `Bearer ${N8N_API_KEY}`
  });
  
  // Teste 3: Com X-N8N-API-KEY
  console.log('\n3️⃣ Testando com X-N8N-API-KEY...');
  await testWebhook(payload, {
    'X-N8N-API-KEY': N8N_API_KEY
  });
  
  // Teste 4: Com ambos
  console.log('\n4️⃣ Testando com ambos headers...');
  await testWebhook(payload, {
    'Authorization': `Bearer ${N8N_API_KEY}`,
    'X-N8N-API-KEY': N8N_API_KEY
  });
  
  // Teste 5: Com header personalizado (se o webhook espera um header específico)
  console.log('\n5️⃣ Testando com header personalizado...');
  await testWebhook(payload, {
    'webhook-auth': N8N_API_KEY,
    'apikey': N8N_API_KEY
  });
}

async function testWebhook(payload, headers) {
  try {
    const webhookUrl = `${N8N_URL}/webhook/whatsapp/confirmation`;
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      body: JSON.stringify(payload)
    });
    
    const responseText = await response.text();
    
    console.log(`   Status: ${response.status}`);
    console.log(`   Resposta: ${responseText}`);
    
    if (response.ok) {
      console.log('   ✅ Sucesso!');
      return true;
    } else {
      console.log('   ❌ Falhou');
      return false;
    }
    
  } catch (error) {
    console.log(`   ❌ Erro: ${error.message}`);
    return false;
  }
}

async function testWebhookFormats() {
  console.log('\n🔄 Testando diferentes formatos de payload...');
  
  const basePayload = {
    appointment_id: "test-id-123",
    number: "5579996117137",
    client_phone: "5579996117137"
  };
  
  // Teste com diferentes estruturas
  const payloads = [
    // Formato atual
    basePayload,
    
    // Formato com body wrapper
    { body: basePayload },
    
    // Formato com data wrapper
    { data: basePayload },
    
    // Formato direto como query params
    basePayload
  ];
  
  for (let i = 0; i < payloads.length; i++) {
    console.log(`\n📦 Testando formato ${i + 1}:`, JSON.stringify(payloads[i], null, 2));
    
    const success = await testWebhook(payloads[i], {
      'Authorization': `Bearer ${N8N_API_KEY}`,
      'X-N8N-API-KEY': N8N_API_KEY
    });
    
    if (success) {
      console.log('✅ Este formato funcionou!');
      break;
    }
  }
}

async function checkWebhookConfiguration() {
  console.log('\n🔍 Verificando configuração do webhook...');
  
  try {
    // Tentar fazer uma requisição GET para ver se o webhook responde
    const webhookUrl = `${N8N_URL}/webhook/whatsapp/confirmation`;
    
    const response = await fetch(webhookUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${N8N_API_KEY}`,
        'X-N8N-API-KEY': N8N_API_KEY
      }
    });
    
    const responseText = await response.text();
    
    console.log(`Status GET: ${response.status}`);
    console.log(`Resposta GET: ${responseText}`);
    
  } catch (error) {
    console.log(`Erro GET: ${error.message}`);
  }
}

async function main() {
  console.log('🧪 Iniciando testes detalhados dos webhooks WhatsApp...');
  
  await checkWebhookConfiguration();
  await testWebhookWithDifferentAuth();
  await testWebhookFormats();
  
  console.log('\n💡 Dicas para resolver o problema:');
  console.log('1. Verifique se o webhook está configurado para aceitar o método de autenticação correto');
  console.log('2. Confirme se o workflow está ativo no n8n');
  console.log('3. Verifique se as credenciais do webhook estão configuradas corretamente');
  console.log('4. Teste diretamente no n8n usando o botão "Test workflow"');
}

main().catch(error => {
  console.error('💥 Erro fatal:', error);
  process.exit(1);
});