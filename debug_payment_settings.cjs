const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function debugPaymentSettings() {
  console.log('🔍 Verificando configurações de pagamento...');
  
  try {
    // 1. Verificar estrutura da tabela usando SQL direto
    console.log('\n📋 Verificando estrutura da tabela payment_settings:');
    const { data: columns, error: columnsError } = await supabase
      .rpc('exec_sql', {
        sql: `SELECT column_name, data_type, is_nullable, column_default 
              FROM information_schema.columns 
              WHERE table_name = 'payment_settings' 
              ORDER BY ordinal_position`
      });
    
    if (columnsError) {
      console.log('⚠️ Não foi possível verificar estrutura via RPC, continuando...');
    } else {
      console.table(columns);
    }
    
    // 2. Verificar todos os registros
    console.log('\n📊 Verificando todos os registros na tabela:');
    const { data: allSettings, error: allError } = await supabase
      .from('payment_settings')
      .select('*');
    
    if (allError) {
      console.error('❌ Erro ao buscar registros:', allError);
    } else {
      console.log(`✅ Encontrados ${allSettings.length} registros:`);
      allSettings.forEach((setting, index) => {
        console.log(`\n📝 Registro ${index + 1}:`);
        console.log(`   ID: ${setting.id}`);
        console.log(`   Professional ID: ${setting.professional_id}`);
        console.log(`   Provider: ${setting.provider}`);
        console.log(`   Is Active: ${setting.is_active} (tipo: ${typeof setting.is_active})`);
        console.log(`   Access Token: ${setting.access_token ? 'Configurado' : 'Não configurado'}`);
        console.log(`   Accepts PIX: ${setting.accepts_pix}`);
        console.log(`   Accepts Credit Card: ${setting.accepts_credit_card}`);
        console.log(`   PIX Key: ${setting.pix_key || 'Não configurado'}`);
        console.log(`   PIX Key Type: ${setting.pix_key_type || 'Não configurado'}`);
      });
    }
    
    // 3. Verificar profissionais
    console.log('\n👥 Verificando profissionais:');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, user_id, name');
    
    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError);
    } else {
      console.log(`✅ Encontrados ${professionals.length} profissionais:`);
      professionals.forEach((prof, index) => {
        console.log(`   ${index + 1}. ${prof.name} - ID: ${prof.id}`);
      });
    }
    
    // 4. Verificar configurações por profissional
    if (professionals && professionals.length > 0) {
      console.log('\n🔗 Configurações por profissional:');
      for (const prof of professionals) {
        const { data: profSettings, error: profSettingsError } = await supabase
          .from('payment_settings')
          .select('*')
          .eq('professional_id', prof.id);
        
        if (profSettingsError) {
          console.error(`❌ Erro ao buscar configurações do profissional ${prof.name}:`, profSettingsError);
        } else {
          console.log(`\n👤 ${prof.name}:`);
          if (profSettings.length === 0) {
            console.log('   ⚠️  Nenhuma configuração de pagamento encontrada!');
          } else {
            profSettings.forEach(setting => {
              console.log(`   📋 ${setting.provider}: ${setting.is_active ? '✅ Ativo' : '❌ Inativo'}`);
            });
          }
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugPaymentSettings();