const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testPaymentService() {
  try {
    console.log('🧪 Testando serviço de pagamento...');
    
    const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
    
    console.log('\n1. Testando busca com is_active = true:');
    const { data: activeSettings, error: activeError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('professional_id', professionalId)
      .eq('is_active', true);
    
    if (activeError) {
      console.error('❌ Erro ao buscar configurações ativas:', activeError);
    } else {
      console.log('✅ Configurações ativas encontradas:', activeSettings.length);
      activeSettings.forEach(setting => {
        console.log(`  - ${setting.provider}: PIX=${setting.accepts_pix}, Cartão=${setting.accepts_credit_card}`);
      });
    }
    
    console.log('\n2. Testando busca sem filtro is_active:');
    const { data: allSettings, error: allError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('professional_id', professionalId);
    
    if (allError) {
      console.error('❌ Erro ao buscar todas as configurações:', allError);
    } else {
      console.log('✅ Todas as configurações encontradas:', allSettings.length);
      allSettings.forEach(setting => {
        console.log(`  - ${setting.provider}: PIX=${setting.accepts_pix}, Cartão=${setting.accepts_credit_card}, Ativo=${setting.is_active}`);
      });
    }
    
    console.log('\n3. Simulando lógica do usePublicPaymentSettings:');
    const settings = activeSettings || [];
    
    const isProviderActive = (provider) => {
      return settings.some(setting => 
        (setting.provider === provider || 
         (provider === 'pagseguro' && setting.provider === 'pagbank') ||
         (provider === 'pagbank' && setting.provider === 'pagseguro')) && 
        setting.is_active
      );
    };
    
    const getProviderSettings = (provider) => {
      return settings.find(setting => 
        (setting.provider === provider || 
         (provider === 'pagseguro' && setting.provider === 'pagbank') ||
         (provider === 'pagbank' && setting.provider === 'pagseguro')) && 
        setting.is_active
      ) || null;
    };
    
    const pagBankSettings = getProviderSettings('pagbank') || getProviderSettings('pagseguro');
    const isPixAvailable = pagBankSettings?.accepts_pix || false;
    const isPagBankAvailable = pagBankSettings?.accepts_credit_card || false;
    
    console.log('\n📊 Resultado final:');
    console.log('  - PagBank Settings:', pagBankSettings ? 'Encontrado' : 'Não encontrado');
    console.log('  - PIX Disponível:', isPixAvailable);
    console.log('  - Cartão Disponível:', isPagBankAvailable);
    
    if (pagBankSettings) {
      console.log('\n🔧 Detalhes da configuração:');
      console.log('  - Provider:', pagBankSettings.provider);
      console.log('  - Aceita PIX:', pagBankSettings.accepts_pix);
      console.log('  - Aceita Cartão:', pagBankSettings.accepts_credit_card);
      console.log('  - Ativo:', pagBankSettings.is_active);
    }
    
  } catch (error) {
    console.error('💥 Erro geral:', error);
  }
}

testPaymentService();