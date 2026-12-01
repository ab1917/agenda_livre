#!/usr/bin/env node

const https = require('https');

console.log('🧪 Teste Manual dos Webhooks WhatsApp');
console.log('=====================================');

// Dados de teste
const testData = {
    appointment_id: "test-appointment-123",
    client_phone: "5579996117137",
    client_name: "Teste Manual",
    number: "5579996117137"
};

console.log('📤 Dados de teste:', JSON.stringify(testData, null, 2));
console.log('');

// Função para testar webhook
function testWebhook(url, data) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify(data);
        
        const options = {
            hostname: 'n8n.ab7digital.com.br',
            port: 443,
            path: url,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData),
                'X-API-Key': 'whatsapp-webhook-2024'
            }
        };

        const req = https.request(options, (res) => {
            let responseData = '';
            
            res.on('data', (chunk) => {
                responseData += chunk;
            });
            
            res.on('end', () => {
                resolve({
                    statusCode: res.statusCode,
                    statusMessage: res.statusMessage,
                    headers: res.headers,
                    body: responseData
                });
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        req.write(postData);
        req.end();
    });
}

// Teste do webhook de confirmação
async function testConfirmationWebhook() {
    console.log('📱 Testando webhook de confirmação...');
    console.log('URL: https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation');
    
    try {
        const response = await testWebhook('/webhook/whatsapp/confirmation', testData);
        
        console.log(`📊 Status: ${response.statusCode} ${response.statusMessage}`);
        
        if (response.statusCode === 200) {
            console.log('✅ Webhook de confirmação funcionando!');
            console.log('📄 Resposta:', response.body);
        } else if (response.statusCode === 404) {
            console.log('❌ Webhook não encontrado - workflow não está ativo');
            console.log('💡 Solução: Ative o workflow no n8n');
        } else {
            console.log('⚠️ Resposta inesperada:', response.body);
        }
        
        return response.statusCode === 200;
    } catch (error) {
        console.log('❌ Erro na requisição:', error.message);
        return false;
    }
}

// Teste do webhook de lembrete
async function testReminderWebhook() {
    console.log('');
    console.log('⏰ Testando webhook de lembrete...');
    console.log('URL: https://n8n.ab7digital.com.br/webhook/whatsapp/reminder');
    
    const reminderData = {
        ...testData,
        professional_id: "87aebc36-62b9-4481-bb3b-4b997b8149b2",
        appointment_date: "2025-07-23",
        appointment_time: "14:00:00"
    };
    
    try {
        const response = await testWebhook('/webhook/whatsapp/reminder', reminderData);
        
        console.log(`📊 Status: ${response.statusCode} ${response.statusMessage}`);
        
        if (response.statusCode === 200) {
            console.log('✅ Webhook de lembrete funcionando!');
            console.log('📄 Resposta:', response.body);
        } else if (response.statusCode === 404) {
            console.log('❌ Webhook não encontrado - workflow não está ativo');
            console.log('💡 Solução: Ative o workflow no n8n');
        } else {
            console.log('⚠️ Resposta inesperada:', response.body);
        }
        
        return response.statusCode === 200;
    } catch (error) {
        console.log('❌ Erro na requisição:', error.message);
        return false;
    }
}

// Função principal
async function main() {
    console.log('🚀 Iniciando testes manuais...');
    console.log('');
    
    const confirmationWorking = await testConfirmationWebhook();
    const reminderWorking = await testReminderWebhook();
    
    console.log('');
    console.log('📋 Resumo dos Testes:');
    console.log(`Webhook Confirmação: ${confirmationWorking ? '✅ OK' : '❌ FALHOU'}`);
    console.log(`Webhook Lembrete: ${reminderWorking ? '✅ OK' : '❌ FALHOU'}`);
    
    if (!confirmationWorking || !reminderWorking) {
        console.log('');
        console.log('🔧 Para corrigir:');
        console.log('1. Acesse: https://n8n.ab7digital.com.br');
        console.log('2. Faça login');
        console.log('3. Verifique se os workflows estão ativos (toggle no canto superior direito)');
        console.log('4. Se não existirem, importe os arquivos:');
        console.log('   - n8n/whatsapp-confirmation-with-email.json');
        console.log('   - n8n/whatsapp-reminder-enhanced.json');
        console.log('5. Configure as credenciais necessárias');
        console.log('6. Ative os workflows');
    } else {
        console.log('');
        console.log('🎉 Todos os webhooks estão funcionando!');
        console.log('✅ Você pode testar um agendamento real na página pública');
    }
}

// Executar
main().catch(console.error);