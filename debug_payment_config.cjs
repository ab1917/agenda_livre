const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugPaymentSettings() {
  try {
    console.log('🔍 Verificando configurações de pagamento para safetybr79...');
    
    // Primeiro, listar todos os profissionais
    const { data: allProfessionals, error: allProfError } = await supabase
      .from('professionals')
      .select('id, name, slug');
    
    if (allProfError) {
      console.error('❌ Erro ao buscar profissionais:', allProfError);
      return;
    }
    
    console.log('👥 Profissionais encontrados:', allProfessionals.length);
    allProfessionals.forEach(prof => {
      console.log(`  - ${prof.name} (slug: ${prof.slug})`);
    });
    
    // Buscar o profissional específico (vamos tentar com safetybr)
    const targetProfessional = allProfessionals.find(p => 
      p.slug.includes('safetybr') || p.name.includes('safetybr') || p.name.includes('comercial')
    );
    
    if (!targetProfessional) {
      console.log('❌ Profissional safetybr não encontrado');
      return;
    }
    
    console.log('✅ Profissional encontrado:', targetProfessional);
    const professional = targetProfessional;
    
    // Buscar configurações de pagamento
    const { data: paymentSettings, error: paymentError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('professional_id', professional.id);
    
    if (paymentError) {
      console.error('❌ Erro ao buscar configurações de pagamento:', paymentError);
      return;
    }
    
    console.log('💳 Configurações de pagamento encontradas:', paymentSettings.length);
    
    paymentSettings.forEach((setting, index) => {
      console.log(`\n📋 Configuração ${index + 1}:`);
      console.log('  - ID:', setting.id);
      console.log('  - Provider:', setting.provider);
      console.log('  - Aceita PIX:', setting.accepts_pix);
      console.log('  - Aceita Cartão:', setting.accepts_credit_card);
      console.log('  - Ativo:', setting.is_active);
      console.log('  - Criado em:', setting.created_at);
    });
    
    // Verificar configurações específicas do PagBank
    const pagbankSettings = paymentSettings.filter(s => s.provider === 'pagbank' || s.provider === 'pagseguro');
    console.log('\n🏦 Configurações PagBank/PagSeguro:', pagbankSettings.length);
    
    if (pagbankSettings.length === 0) {
      console.log('⚠️  Nenhuma configuração PagBank/PagSeguro encontrada!');
    } else {
      pagbankSettings.forEach(setting => {
        console.log(`\n🔧 ${setting.provider.toUpperCase()}:`);
        console.log('  - PIX disponível:', setting.accepts_pix);
        console.log('  - Cartão disponível:', setting.accepts_credit_card);
        console.log('  - Status:', setting.is_active ? 'Ativo' : 'Inativo');
      });
    }
    
  } catch (error) {
    console.error('💥 Erro geral:', error);
  }
}

debugPaymentSettings();