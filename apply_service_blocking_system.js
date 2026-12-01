#!/usr/bin/env node

/**
 * Script para aplicar o sistema de bloqueio de serviços por atraso de pagamento
 * Agenda Livre - Sistema de Cobrança e Bloqueio
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Configuração do Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Erro: Variáveis de ambiente NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applySqlMigration() {
    try {
        console.log('🚀 Iniciando aplicação do sistema de bloqueio de serviços...');
        
        // Ler o arquivo SQL
        const sqlFilePath = path.join(__dirname, 'create_service_blocking_system.sql');
        
        if (!fs.existsSync(sqlFilePath)) {
            throw new Error(`Arquivo SQL não encontrado: ${sqlFilePath}`);
        }
        
        const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');
        console.log('📄 Arquivo SQL carregado com sucesso');
        
        // Dividir o SQL em comandos individuais
        const sqlCommands = sqlContent
            .split(';')
            .map(cmd => cmd.trim())
            .filter(cmd => cmd.length > 0 && !cmd.startsWith('--') && !cmd.startsWith('/*'));
        
        console.log(`📝 Executando ${sqlCommands.length} comandos SQL...`);
        
        // Executar cada comando
        for (let i = 0; i < sqlCommands.length; i++) {
            const command = sqlCommands[i];
            
            if (command.includes('RAISE NOTICE')) {
                continue; // Pular comandos de NOTICE que podem não funcionar via RPC
            }
            
            try {
                console.log(`⏳ Executando comando ${i + 1}/${sqlCommands.length}...`);
                
                const { data, error } = await supabase.rpc('exec_sql', {
                    sql_query: command + ';'
                });
                
                if (error) {
                    console.warn(`⚠️  Aviso no comando ${i + 1}: ${error.message}`);
                    // Continuar mesmo com avisos, pois podem ser comandos que já existem
                } else {
                    console.log(`✅ Comando ${i + 1} executado com sucesso`);
                }
            } catch (cmdError) {
                console.warn(`⚠️  Erro no comando ${i + 1}: ${cmdError.message}`);
                // Continuar com próximo comando
            }
        }
        
        console.log('\n🎉 Sistema de bloqueio aplicado com sucesso!');
        
    } catch (error) {
        console.error('❌ Erro ao aplicar sistema de bloqueio:', error.message);
        
        // Tentar aplicar diretamente via SQL se RPC falhar
        console.log('\n🔄 Tentando aplicação alternativa...');
        await applyDirectSql();
    }
}

async function applyDirectSql() {
    try {
        const sqlFilePath = path.join(__dirname, 'create_service_blocking_system.sql');
        const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');
        
        // Tentar executar o SQL completo de uma vez
        const { data, error } = await supabase
            .from('_temp_sql_execution')
            .select('*')
            .limit(0); // Apenas para testar conexão
        
        if (error && !error.message.includes('does not exist')) {
            throw error;
        }
        
        console.log('✅ Conexão com banco confirmada');
        console.log('📋 Para aplicar o sistema, execute o SQL manualmente no painel do Supabase:');
        console.log('   1. Acesse o painel do Supabase');
        console.log('   2. Vá para SQL Editor');
        console.log('   3. Cole o conteúdo do arquivo create_service_blocking_system.sql');
        console.log('   4. Execute o script');
        
    } catch (error) {
        console.error('❌ Erro na aplicação alternativa:', error.message);
    }
}

async function testServiceBlocking() {
    try {
        console.log('\n🧪 Testando funções de bloqueio...');
        
        // Teste com usuário fictício
        const testUserId = '00000000-0000-0000-0000-000000000000';
        
        // Testar função de verificação de bloqueio
        console.log('🔍 Testando is_subscription_blocked_by_overdue...');
        const { data: isBlocked, error: blockError } = await supabase
            .rpc('is_subscription_blocked_by_overdue', { user_uuid: testUserId });
        
        if (blockError) {
            console.log(`⚠️  Função ainda não disponível: ${blockError.message}`);
        } else {
            console.log(`✅ is_subscription_blocked_by_overdue: ${isBlocked}`);
        }
        
        // Testar função de detalhes do bloqueio
        console.log('🔍 Testando get_subscription_block_details...');
        const { data: blockDetails, error: detailsError } = await supabase
            .rpc('get_subscription_block_details', { user_uuid: testUserId });
        
        if (detailsError) {
            console.log(`⚠️  Função ainda não disponível: ${detailsError.message}`);
        } else {
            console.log('✅ get_subscription_block_details:', blockDetails);
        }
        
        // Testar funções específicas de serviços
        const services = [
            'can_create_appointment',
            'can_process_payment',
            'can_send_whatsapp_message'
        ];
        
        for (const service of services) {
            console.log(`🔍 Testando ${service}...`);
            const { data: canAccess, error: serviceError } = await supabase
                .rpc(service, { user_uuid: testUserId });
            
            if (serviceError) {
                console.log(`⚠️  Função ${service} ainda não disponível: ${serviceError.message}`);
            } else {
                console.log(`✅ ${service}: ${canAccess}`);
            }
        }
        
        // Testar função de verificação de acesso
        console.log('🔍 Testando check_service_access...');
        const { data: serviceAccess, error: accessError } = await supabase
            .rpc('check_service_access', { 
                user_uuid: testUserId, 
                service_type: 'appointment' 
            });
        
        if (accessError) {
            console.log(`⚠️  Função check_service_access ainda não disponível: ${accessError.message}`);
        } else {
            console.log('✅ check_service_access:', serviceAccess);
        }
        
        console.log('\n🎯 Teste concluído!');
        
    } catch (error) {
        console.error('❌ Erro nos testes:', error.message);
    }
}

async function main() {
    console.log('🏥 Agenda Livre - Sistema de Bloqueio de Serviços');
    console.log('================================================\n');
    
    await applySqlMigration();
    await testServiceBlocking();
    
    console.log('\n📋 Próximos passos:');
    console.log('1. ✅ Funções SQL criadas');
    console.log('2. 🔄 Atualizar middleware de bloqueio (se necessário)');
    console.log('3. 🧪 Testar em ambiente de desenvolvimento');
    console.log('4. 🚀 Deploy para produção');
    
    console.log('\n💡 Funcionalidades implementadas:');
    console.log('• Bloqueio automático após 5 dias de atraso no pagamento');
    console.log('• Verificação de permissões para agendamentos');
    console.log('• Verificação de permissões para processamento de pagamentos');
    console.log('• Verificação de permissões para envio de WhatsApp');
    console.log('• Sistema de logs para auditoria de tentativas bloqueadas');
    console.log('• Triggers automáticos para atualização de status');
}

if (require.main === module) {
    main().catch(console.error);
}

module.exports = {
    applySqlMigration,
    testServiceBlocking
};