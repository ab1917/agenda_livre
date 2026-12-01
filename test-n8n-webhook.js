#!/usr/bin/env node

/**
 * Script para testar o webhook do N8N manualmente
 */

const N8N_URL = 'https://n8n.ab7digital.com.br';
const N8N_API_KEY = 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

async function testWebhook() {
  const testPayload = {
    appointment_id: '0b3886e6-8665-4b32-8add-cea1cbb69a5a',
    client_phone: '79999117137',
    client_name: 'SAFETYBR79 - Teste',
    appointment_date: '2026-03-19',
    appointment_time: '13:30:00',
    professional_id: '87aebc36-62b9-4481-bb3b-4b997b8149b2',
    service_id: 'test-service',
    number: '79999117137'
  };

  console.log('🔄 Testando webhook N8N...\n');
  console.log('URL:', `${N8N_URL}/webhook/whatsapp/confirmation`);
  console.log('Payload:', JSON.stringify(testPayload, null, 2));
  console.log('');

  try {
    const response = await fetch(`${N8N_URL}/webhook/whatsapp/confirmation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': N8N_API_KEY
      },
      body: JSON.stringify(testPayload)
    });

    console.log('📊 Resposta do webhook:');
    console.log('Status:', response.status, response.statusText);
    console.log('Headers:', Object.fromEntries(response.headers.entries()));
    
    const text = await response.text();
    console.log('Body:', text);
    
    if (response.ok) {
      console.log('\n✅ Webhook chamado com sucesso!');
    } else {
      console.log('\n❌ Webhook retornou erro');
    }
  } catch (error) {
    console.error('❌ Erro ao chamar webhook:', error.message);
  }
}

testWebhook();
