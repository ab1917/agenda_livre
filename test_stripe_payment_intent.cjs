#!/usr/bin/env node

/**
 * Script para testar evento payment_intent.succeeded usando Stripe CLI
 * 
 * Este script automatiza o processo de:
 * 1. Verificar se a Stripe CLI está autenticada
 * 2. Disparar o evento payment_intent.succeeded
 * 3. Monitorar os resultados
 */

const { exec, spawn } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

// Configurações
const WEBHOOK_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed';
const EVENT_TYPE = 'payment_intent.succeeded';

/**
 * Verifica se a Stripe CLI está instalada e autenticada
 */
async function checkStripeAuth() {
    try {
        console.log('🔍 Verificando autenticação da Stripe CLI...');
        
        // Verifica versão da CLI
        const { stdout: version } = await execAsync('stripe --version');
        console.log(`✅ Stripe CLI instalada: ${version.trim()}`);
        
        // Tenta listar eventos para verificar autenticação
        const { stdout: events } = await execAsync('stripe events list --limit 1');
        console.log('✅ Stripe CLI autenticada com sucesso!');
        
        return true;
    } catch (error) {
        console.error('❌ Erro na autenticação da Stripe CLI:');
        console.error(error.message);
        
        if (error.message.includes('not authenticated')) {
            console.log('\n🔑 Para autenticar, execute:');
            console.log('stripe login');
        }
        
        return false;
    }
}

/**
 * Dispara o evento payment_intent.succeeded
 */
async function triggerPaymentIntent() {
    try {
        console.log(`\n🚀 Disparando evento: ${EVENT_TYPE}`);
        
        const { stdout, stderr } = await execAsync(`stripe trigger ${EVENT_TYPE}`);
        
        if (stderr) {
            console.warn('⚠️ Avisos:', stderr);
        }
        
        console.log('✅ Evento disparado com sucesso!');
        console.log('📄 Detalhes do evento:');
        console.log(stdout);
        
        // Extrai o ID do evento se disponível
        const eventIdMatch = stdout.match(/evt_[a-zA-Z0-9]+/);
        if (eventIdMatch) {
            const eventId = eventIdMatch[0];
            console.log(`\n🔍 ID do evento: ${eventId}`);
            return eventId;
        }
        
        return null;
    } catch (error) {
        console.error('❌ Erro ao disparar evento:');
        console.error(error.message);
        throw error;
    }
}

/**
 * Monitora os logs do webhook
 */
function monitorWebhookLogs() {
    console.log('\n📊 Monitorando logs do webhook...');
    console.log('(Pressione Ctrl+C para parar)');
    
    const logProcess = spawn('stripe', ['logs', 'tail'], {
        stdio: 'inherit'
    });
    
    logProcess.on('error', (error) => {
        console.error('❌ Erro ao monitorar logs:', error.message);
    });
    
    // Para o processo após 30 segundos
    setTimeout(() => {
        console.log('\n⏰ Parando monitoramento de logs...');
        logProcess.kill();
    }, 30000);
    
    return logProcess;
}

/**
 * Verifica se o webhook está configurado corretamente
 */
async function checkWebhookConfig() {
    try {
        console.log('\n🔧 Verificando configuração de webhooks...');
        
        const { stdout } = await execAsync('stripe webhooks list');
        console.log('📋 Webhooks configurados:');
        console.log(stdout);
        
        // Verifica se nossa URL está configurada
        if (stdout.includes(WEBHOOK_URL)) {
            console.log('✅ Webhook URL encontrada na configuração!');
        } else {
            console.log('⚠️ Webhook URL não encontrada. Considere configurar:');
            console.log(`   URL: ${WEBHOOK_URL}`);
            console.log(`   Eventos: ${EVENT_TYPE}`);
        }
        
    } catch (error) {
        console.warn('⚠️ Não foi possível verificar webhooks:', error.message);
    }
}

/**
 * Função principal
 */
async function main() {
    console.log('🎯 Teste de Webhook Stripe - payment_intent.succeeded');
    console.log('=' .repeat(60));
    
    try {
        // 1. Verificar autenticação
        const isAuthenticated = await checkStripeAuth();
        if (!isAuthenticated) {
            console.log('\n❌ Teste cancelado. Autentique primeiro com: stripe login');
            process.exit(1);
        }
        
        // 2. Verificar configuração de webhooks
        await checkWebhookConfig();
        
        // 3. Disparar evento
        const eventId = await triggerPaymentIntent();
        
        // 4. Instruções para verificação
        console.log('\n📋 Próximos passos para verificar o resultado:');
        console.log('1. Verifique os logs da Edge Function no Supabase Dashboard');
        console.log('2. Consulte a tabela webhook_events no banco de dados');
        console.log('3. Verifique se os dados foram processados corretamente');
        
        if (eventId) {
            console.log(`\n🔍 Para ver detalhes do evento:`);
            console.log(`stripe events retrieve ${eventId}`);
        }
        
        // 5. Opcionalmente monitorar logs
        console.log('\n❓ Deseja monitorar logs em tempo real? (Ctrl+C para parar)');
        console.log('Iniciando monitoramento em 3 segundos...');
        
        setTimeout(() => {
            monitorWebhookLogs();
        }, 3000);
        
    } catch (error) {
        console.error('\n💥 Erro durante o teste:', error.message);
        process.exit(1);
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    main().catch(console.error);
}

module.exports = {
    checkStripeAuth,
    triggerPaymentIntent,
    checkWebhookConfig
};