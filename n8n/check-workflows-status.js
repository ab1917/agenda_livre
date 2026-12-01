#!/usr/bin/env node

/**
 * Script para verificar o status dos workflows WhatsApp no n8n
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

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

const N8N_URL = process.env.N8N_WEBHOOK_URL?.replace('/webhook/', '') || 'https://n8n.ab7digital.com.br';
const N8N_API_KEY = process.env.N8N_API_KEY;

console.log('🔍 Verificando status dos workflows WhatsApp...');
console.log(`🔗 N8N URL: ${N8N_URL}`);
console.log(`🔑 API Key: ${N8N_API_KEY ? '✓ Configurado' : '✗ Não configurado'}`);

async function checkWorkflows() {
  try {
    const response = await fetch(`${N8N_URL}/api/v1/workflows`, {
      headers: {
        'X-N8N-API-KEY': N8N_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const workflows = await response.json();
    
    console.log(`\n📋 Total de workflows encontrados: ${workflows.data?.length || 0}`);
    
    if (workflows.data && workflows.data.length > 0) {
      console.log('\n🔍 Workflows relacionados ao WhatsApp:');
      
      const whatsappWorkflows = workflows.data.filter(w => 
        w.name.toLowerCase().includes('whatsapp') || 
        w.name.toLowerCase().includes('confirmation') ||
        w.name.toLowerCase().includes('reminder')
      );
      
      if (whatsappWorkflows.length > 0) {
        whatsappWorkflows.forEach(workflow => {
          console.log(`   📄 ${workflow.name}`);
          console.log(`      ID: ${workflow.id}`);
          console.log(`      Status: ${workflow.active ? '✅ ATIVO' : '❌ INATIVO'}`);
          console.log(`      Atualizado: ${workflow.updatedAt}`);
          console.log('');
        });
      } else {
        console.log('   ⚠️  Nenhum workflow relacionado ao WhatsApp encontrado');
      }
      
      // Verificar webhooks específicos
      console.log('\n🔗 Verificando webhooks específicos:');
      await checkWebhook('/webhook/whatsapp/confirmation', 'Confirmação');
      await checkWebhook('/webhook/whatsapp/reminder', 'Lembrete');
      
    } else {
      console.log('⚠️  Nenhum workflow encontrado no n8n');
    }
    
  } catch (error) {
    console.error('❌ Erro ao verificar workflows:', error.message);
    
    if (error.message.includes('401')) {
      console.log('\n💡 Dica: Verifique se a API Key do n8n está correta');
    } else if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Dica: Verifique se o n8n está rodando e acessível');
    }
  }
}

async function checkWebhook(path, name) {
  try {
    const webhookUrl = `${N8N_URL}${path}`;
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ test: true })
    });
    
    const status = response.status;
    const statusText = response.statusText;
    
    if (status === 404) {
      console.log(`   ❌ ${name}: Webhook não registrado (${status})`);
    } else if (status >= 200 && status < 300) {
      console.log(`   ✅ ${name}: Webhook ativo (${status})`);
    } else {
      console.log(`   ⚠️  ${name}: Status ${status} - ${statusText}`);
    }
    
  } catch (error) {
    console.log(`   ❌ ${name}: Erro - ${error.message}`);
  }
}

async function showInstructions() {
  console.log('\n📝 INSTRUÇÕES PARA ATIVAR OS WORKFLOWS:');
  console.log('');
  console.log('1. Acesse o n8n em: ' + N8N_URL);
  console.log('2. Importe os workflows WhatsApp:');
  console.log('   - n8n/whatsapp-confirmation-enhanced.json');
  console.log('   - n8n/whatsapp-reminder-enhanced.json');
  console.log('');
  console.log('3. Para cada workflow importado:');
  console.log('   - Abra o workflow no editor');
  console.log('   - Clique no toggle "Active" no canto superior direito');
  console.log('   - Salve o workflow');
  console.log('');
  console.log('4. Verifique se os webhooks estão configurados corretamente:');
  console.log('   - Confirmação: /webhook/whatsapp/confirmation');
  console.log('   - Lembrete: /webhook/whatsapp/reminder');
  console.log('');
  console.log('5. Execute novamente o teste: node n8n/test-whatsapp-workflows.js');
}

async function main() {
  await checkWorkflows();
  await showInstructions();
}

main().catch(error => {
  console.error('💥 Erro fatal:', error);
  process.exit(1);
});