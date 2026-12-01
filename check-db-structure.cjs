require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Inicializar cliente Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL e SUPABASE_SERVICE_KEY são necessárias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDatabaseStructure() {
  console.log('🔍 Verificando estrutura do banco de dados para o sistema de pagamento...');

  try {
    // Verificar tabela payment_settings
    const { data: paymentSettings, error: paymentSettingsError } = await supabase
      .from('payment_settings')
      .select('id')
      .limit(1);

    if (paymentSettingsError) {
      console.error('❌ Erro ao verificar tabela payment_settings:', paymentSettingsError.message);
      console.log('⚠️ A tabela payment_settings pode não existir ou ter uma estrutura diferente.');
    } else {
      console.log('✅ Tabela payment_settings verificada com sucesso!');
    }

    // Verificar tabela payments
    const { data: payments, error: paymentsError } = await supabase
      .from('payments')
      .select('id')
      .limit(1);

    if (paymentsError) {
      console.error('❌ Erro ao verificar tabela payments:', paymentsError.message);
      console.log('⚠️ A tabela payments pode não existir ou ter uma estrutura diferente.');
      console.log('📝 Execute o script CREATE_PAYMENTS_TABLES.sql para criar as tabelas necessárias.');
    } else {
      console.log('✅ Tabela payments verificada com sucesso!');
    }

    // Verificar tabela payment_webhooks
    const { data: paymentWebhooks, error: paymentWebhooksError } = await supabase
      .from('payment_webhooks')
      .select('id')
      .limit(1);

    if (paymentWebhooksError) {
      console.error('❌ Erro ao verificar tabela payment_webhooks:', paymentWebhooksError.message);
      console.log('⚠️ A tabela payment_webhooks pode não existir ou ter uma estrutura diferente.');
      console.log('📝 Execute o script CREATE_PAYMENTS_TABLES.sql para criar as tabelas necessárias.');
    } else {
      console.log('✅ Tabela payment_webhooks verificada com sucesso!');
    }

    // Verificar se há alguma configuração de pagamento para o usuário SafetyBr79
    const { data: safetyBrSettings, error: safetyBrError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('provider', 'pagbank')
      .limit(1);

    if (safetyBrError) {
      console.error('❌ Erro ao verificar configurações do SafetyBr79:', safetyBrError.message);
    } else if (safetyBrSettings && safetyBrSettings.length > 0) {
      console.log('✅ Configuração PagBank encontrada para o usuário!');
      console.log('📊 Detalhes:', JSON.stringify(safetyBrSettings[0], null, 2));
    } else {
      console.log('⚠️ Nenhuma configuração PagBank encontrada para o usuário.');
    }

    // Verificar configuração Mercado Pago
    const { data: mercadoPagoSettings, error: mercadoPagoError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('provider', 'mercadopago')
      .limit(1);

    if (mercadoPagoError) {
      console.error('❌ Erro ao verificar configurações do Mercado Pago:', mercadoPagoError.message);
    } else if (mercadoPagoSettings && mercadoPagoSettings.length > 0) {
      console.log('✅ Configuração Mercado Pago encontrada para o usuário!');
      console.log('📊 Detalhes:', JSON.stringify(mercadoPagoSettings[0], null, 2));
    } else {
      console.log('⚠️ Nenhuma configuração Mercado Pago encontrada para o usuário.');
    }

    console.log('\n📋 Resumo da verificação:');
    console.log('- Tabela payment_settings: ' + (paymentSettingsError ? '❌ Não verificada' : '✅ OK'));
    console.log('- Tabela payments: ' + (paymentsError ? '❌ Não verificada' : '✅ OK'));
    console.log('- Tabela payment_webhooks: ' + (paymentWebhooksError ? '❌ Não verificada' : '✅ OK'));
    console.log('- Configuração PagBank: ' + (safetyBrSettings && safetyBrSettings.length > 0 ? '✅ Encontrada' : '⚠️ Não encontrada'));
    console.log('- Configuração Mercado Pago: ' + (mercadoPagoSettings && mercadoPagoSettings.length > 0 ? '✅ Encontrada' : '⚠️ Não encontrada'));

  } catch (error) {
    console.error('❌ Erro inesperado:', error);
  }
}

checkDatabaseStructure();