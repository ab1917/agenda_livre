#!/usr/bin/env node

/**
 * Script de teste para o sistema de bloqueio de serviços
 * Agenda Livre - Teste de Cobrança e Bloqueio
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Erro: Variáveis de ambiente NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Cores para output
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m'
};

const log = {
    success: (msg) => console.log(`${colors.green}✅${colors.reset} ${msg}`),
    error: (msg) => console.log(`${colors.red}❌${colors.reset} ${msg}`),
    warning: (msg) => console.log(`${colors.yellow}⚠️${colors.reset} ${msg}`),
    info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
    header: (msg) => console.log(`\n${colors.cyan}${msg}${colors.reset}\n`)
};

async function testServiceBlockingFunctions() {
    log.header('🧪 TESTANDO FUNÇÕES DE BLOQUEIO DE SERVIÇOS');
    
    // Usuário de teste (pode ser qualquer UUID válido)
    const testUserId = '00000000-0000-0000-0000-000000000000';
    
    const tests = [
        {
            name: 'is_subscription_blocked_by_overdue',
            params: { user_uuid: testUserId },
            description: 'Verifica se assinatura está bloqueada por atraso'
        },
        {
            name: 'get_subscription_block_details',
            params: { user_uuid: testUserId },
            description: 'Obtém detalhes do bloqueio da assinatura'
        },
        {
            name: 'can_create_appointment',
            params: { user_uuid: testUserId },
            description: 'Verifica se pode criar agendamentos'
        },
        {
            name: 'can_process_payment',
            params: { user_uuid: testUserId },
            description: 'Verifica se pode processar pagamentos'
        },
        {
            name: 'can_send_whatsapp_message',
            params: { user_uuid: testUserId },
            description: 'Verifica se pode enviar mensagens WhatsApp'
        },
        {
            name: 'check_service_access',
            params: { user_uuid: testUserId, service_type: 'appointment' },
            description: 'Verifica acesso ao serviço de agendamentos'
        },
        {
            name: 'check_service_access',
            params: { user_uuid: testUserId, service_type: 'payment' },
            description: 'Verifica acesso ao serviço de pagamentos'
        },
        {
            name: 'check_service_access',
            params: { user_uuid: testUserId, service_type: 'whatsapp' },
            description: 'Verifica acesso ao serviço de WhatsApp'
        }
    ];
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const test of tests) {
        try {
            log.info(`Testando: ${test.name} - ${test.description}`);
            
            const { data, error } = await supabase.rpc(test.name, test.params);
            
            if (error) {
                log.error(`Erro na função ${test.name}: ${error.message}`);
                errorCount++;
            } else {
                log.success(`Função ${test.name} executada com sucesso`);
                console.log(`   Resultado:`, JSON.stringify(data, null, 2));
                successCount++;
            }
            
        } catch (error) {
            log.error(`Exceção na função ${test.name}: ${error.message}`);
            errorCount++;
        }
        
        console.log(''); // Linha em branco para separar testes
    }
    
    log.header('📊 RESUMO DOS TESTES');
    log.success(`Funções testadas com sucesso: ${successCount}`);
    if (errorCount > 0) {
        log.error(`Funções com erro: ${errorCount}`);
    }
    
    return { successCount, errorCount };
}

async function testWithRealUser() {
    log.header('👤 TESTANDO COM USUÁRIO REAL');
    
    try {
        // Buscar um usuário real do sistema
        const { data: users, error } = await supabase
            .from('profiles')
            .select('id, email')
            .limit(1);
        
        if (error || !users || users.length === 0) {
            log.warning('Nenhum usuário real encontrado para teste');
            return;
        }
        
        const realUser = users[0];
        log.info(`Testando com usuário: ${realUser.email} (${realUser.id})`);
        
        // Testar funções principais
        const tests = [
            'is_subscription_blocked_by_overdue',
            'can_create_appointment',
            'can_process_payment',
            'can_send_whatsapp_message'
        ];
        
        for (const testFunction of tests) {
            try {
                const { data, error } = await supabase.rpc(testFunction, {
                    user_uuid: realUser.id
                });
                
                if (error) {
                    log.error(`${testFunction}: ${error.message}`);
                } else {
                    log.success(`${testFunction}: ${data}`);
                }
            } catch (error) {
                log.error(`${testFunction}: ${error.message}`);
            }
        }
        
        // Testar detalhes do bloqueio
        try {
            const { data, error } = await supabase.rpc('get_subscription_block_details', {
                user_uuid: realUser.id
            });
            
            if (error) {
                log.error(`get_subscription_block_details: ${error.message}`);
            } else {
                log.success('Detalhes do bloqueio obtidos:');
                console.log(JSON.stringify(data, null, 2));
            }
        } catch (error) {
            log.error(`get_subscription_block_details: ${error.message}`);
        }
        
    } catch (error) {
        log.error(`Erro ao testar com usuário real: ${error.message}`);
    }
}

async function testServiceBlockLogs() {
    log.header('📝 TESTANDO SISTEMA DE LOGS');
    
    try {
        // Verificar se a tabela de logs existe
        const { data, error } = await supabase
            .from('service_block_logs')
            .select('count')
            .limit(1);
        
        if (error) {
            log.error(`Tabela service_block_logs não encontrada: ${error.message}`);
            return;
        }
        
        log.success('Tabela service_block_logs existe e está acessível');
        
        // Testar função de log
        const testUserId = '00000000-0000-0000-0000-000000000000';
        
        try {
            const { data: logData, error: logError } = await supabase.rpc('log_blocked_attempt', {
                user_uuid: testUserId,
                service_type: 'appointment',
                user_agent: 'Test Script',
                ip_address: null
            });
            
            if (logError) {
                log.error(`Erro ao registrar log: ${logError.message}`);
            } else {
                log.success('Log de tentativa bloqueada registrado com sucesso');
            }
        } catch (error) {
            log.error(`Erro na função log_blocked_attempt: ${error.message}`);
        }
        
    } catch (error) {
        log.error(`Erro ao testar logs: ${error.message}`);
    }
}

async function checkDatabaseStructure() {
    log.header('🗄️ VERIFICANDO ESTRUTURA DO BANCO');
    
    const tables = [
        'subscriptions',
        'payments',
        'payment_settings',
        'service_block_logs'
    ];
    
    for (const table of tables) {
        try {
            const { data, error } = await supabase
                .from(table)
                .select('*')
                .limit(1);
            
            if (error) {
                log.error(`Tabela ${table}: ${error.message}`);
            } else {
                log.success(`Tabela ${table}: OK`);
            }
        } catch (error) {
            log.error(`Erro ao verificar tabela ${table}: ${error.message}`);
        }
    }
}

async function main() {
    console.log('🏥 Agenda Livre - Teste do Sistema de Bloqueio');
    console.log('===============================================\n');
    
    // Verificar estrutura do banco
    await checkDatabaseStructure();
    
    // Testar funções de bloqueio
    const testResults = await testServiceBlockingFunctions();
    
    // Testar com usuário real
    await testWithRealUser();
    
    // Testar sistema de logs
    await testServiceBlockLogs();
    
    log.header('🎯 CONCLUSÃO');
    
    if (testResults.errorCount === 0) {
        log.success('Todos os testes passaram! Sistema de bloqueio está funcionando.');
    } else {
        log.warning(`${testResults.errorCount} testes falharam. Verifique os erros acima.`);
    }
    
    console.log('\n💡 Próximos passos:');
    console.log('1. Se houver erros, execute o script apply_service_blocking_system.js');
    console.log('2. Verifique se as funções SQL foram criadas corretamente no Supabase');
    console.log('3. Teste o sistema em ambiente de desenvolvimento');
    console.log('4. Configure monitoramento de pagamentos via Stripe webhooks');
}

if (require.main === module) {
    main().catch(console.error);
}

module.exports = {
    testServiceBlockingFunctions,
    testWithRealUser,
    testServiceBlockLogs,
    checkDatabaseStructure
};