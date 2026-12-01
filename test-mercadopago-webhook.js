import fetch from 'node-fetch';

async function testWebhook() {
  const paymentId = '151171624582'; // Provider Payment ID do Mercado Pago
  const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
  const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4dXJjd3B1bndyemlzcGRja2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5MDI2ODQsImV4cCI6MjA4MTQ3ODY4NH0.UmL_GFqbiLHJsvUOvhAuAYAAf8rYXx5TONcUJpeDvAw';
  
  const webhookUrl = `https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/mercadopago-webhook?professional_id=${professionalId}`;
  
  // Simular webhook do Mercado Pago quando PIX é aprovado
  const webhookPayload = {
    action: 'payment.updated',
    api_version: 'v1',
    data: {
      id: paymentId
    },
    date_created: new Date().toISOString(),
    id: Math.floor(Math.random() * 1000000000),
    live_mode: true,
    type: 'payment',
    user_id: '1292780316'
  };
  
  console.log('\n=== SIMULANDO WEBHOOK MERCADO PAGO ===');
  console.log('URL:', webhookUrl);
  console.log('Payload:', JSON.stringify(webhookPayload, null, 2));
  
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${anonKey}`,
        'apikey': anonKey
      },
      body: JSON.stringify(webhookPayload)
    });
    
    const responseText = await response.text();
    console.log('\n=== RESPOSTA DO WEBHOOK ===');
    console.log('Status:', response.status);
    console.log('Body:', responseText);
    
    if (response.ok) {
      console.log('\n✅ Webhook processado com sucesso!');
      console.log('Aguarde alguns segundos e verifique se o payment foi atualizado...');
    } else {
      console.log('\n❌ Erro ao processar webhook');
    }
  } catch (error) {
    console.error('\n❌ Erro ao chamar webhook:', error.message);
  }
}

testWebhook();
