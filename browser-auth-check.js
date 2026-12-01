/**
 * Script para executar no DevTools do navegador (Console)
 * Diagnostica problemas de autenticação em tempo real
 * 
 * COMO USAR:
 * 1. Abra o DevTools (F12)
 * 2. Vá para a aba Console
 * 3. Cole este código e pressione Enter
 */

(async function checkAuthStatus() {
  console.log('🔍 VERIFICANDO STATUS DE AUTENTICAÇÃO');
  console.log('=' .repeat(50));
  
  // Verificar se o Supabase está disponível
  if (typeof window.supabase === 'undefined') {
    console.log('❌ Cliente Supabase não encontrado no window');
    console.log('💡 Tentando acessar via módulos...');
    
    // Tentar encontrar o cliente Supabase de outras formas
    const possibleClients = [
      window.supabaseClient,
      window.__SUPABASE_CLIENT__,
      window.app?.supabase
    ];
    
    let foundClient = null;
    for (const client of possibleClients) {
      if (client && typeof client.auth === 'object') {
        foundClient = client;
        break;
      }
    }
    
    if (!foundClient) {
      console.log('❌ Não foi possível encontrar o cliente Supabase');
      console.log('💡 Execute este script na página da aplicação onde o Supabase está carregado');
      return;
    }
    
    window.supabase = foundClient;
  }
  
  const supabase = window.supabase;
  
  try {
    // 1. Verificar sessão atual
    console.log('\n1️⃣ Verificando sessão atual...');
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.log('❌ Erro ao obter sessão:', sessionError);
      return;
    }
    
    if (!session) {
      console.log('❌ Nenhuma sessão ativa');
      console.log('\n🔧 SOLUÇÕES:');
      console.log('1. Faça logout e login novamente');
      console.log('2. Limpe o localStorage: localStorage.clear()');
      console.log('3. Verifique se não há erro de CORS');
      
      // Verificar localStorage
      console.log('\n📱 Verificando localStorage...');
      const authKeys = Object.keys(localStorage).filter(key => 
        key.includes('supabase') || key.includes('auth') || key.includes('sb-')
      );
      
      if (authKeys.length === 0) {
        console.log('❌ Nenhuma chave de autenticação encontrada no localStorage');
      } else {
        console.log('📋 Chaves de autenticação encontradas:', authKeys);
        authKeys.forEach(key => {
          const value = localStorage.getItem(key);
          console.log(`  ${key}:`, value ? 'Presente' : 'Vazio');
        });
      }
      
      return;
    }
    
    console.log('✅ Sessão ativa encontrada');
    console.log('👤 Email:', session.user.email);
    console.log('🆔 User ID:', session.user.id);
    console.log('⏰ Expira em:', new Date(session.expires_at * 1000).toLocaleString());
    
    // 2. Verificar profissional associado
    console.log('\n2️⃣ Verificando profissional associado...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name, user_id')
      .eq('user_id', session.user.id);
    
    if (profError) {
      console.log('❌ Erro ao buscar profissional:', profError);
      return;
    }
    
    if (!professionals || professionals.length === 0) {
      console.log('❌ Nenhum profissional encontrado');
      console.log('\n🔧 SOLUÇÕES:');
      console.log('1. Verifique se o usuário foi cadastrado como profissional');
      console.log('2. Verifique a tabela professionals no Supabase');
      return;
    }
    
    const professional = professionals[0];
    console.log('✅ Profissional encontrado');
    console.log('👨‍⚕️ Nome:', professional.name);
    console.log('🆔 Professional ID:', professional.id);
    
    // 3. Testar acesso às configurações de pagamento
    console.log('\n3️⃣ Testando acesso às configurações de pagamento...');
    const { data: paymentSettings, error: paymentError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('professional_id', professional.id);
    
    if (paymentError) {
      console.log('❌ Erro ao acessar payment_settings:', paymentError);
      console.log('\n🔧 POSSÍVEIS SOLUÇÕES:');
      console.log('1. Verificar políticas RLS da tabela payment_settings');
      console.log('2. Executar SQL de correção no Supabase Dashboard');
      console.log('3. Verificar se auth.uid() está funcionando');
      return;
    }
    
    console.log('✅ Acesso às configurações OK');
    console.log('📊 Configurações encontradas:', paymentSettings.length);
    
    // 4. Testar inserção
    console.log('\n4️⃣ Testando inserção de configuração...');
    const testConfig = {
      professional_id: professional.id,
      provider: 'test_debug',
      config: { debug: true, timestamp: Date.now() },
      is_active: false
    };
    
    const { data: insertResult, error: insertError } = await supabase
      .from('payment_settings')
      .insert(testConfig)
      .select();
    
    if (insertError) {
      console.log('❌ Erro ao inserir configuração:', insertError);
      console.log('\n🔧 POSSÍVEIS SOLUÇÕES:');
      console.log('1. Verificar política RLS de INSERT');
      console.log('2. Verificar WITH CHECK na política');
      console.log('3. Verificar constraints da tabela');
    } else {
      console.log('✅ Inserção OK');
      
      // Limpar teste
      await supabase
        .from('payment_settings')
        .delete()
        .eq('id', insertResult[0].id);
      
      console.log('🧹 Configuração de teste removida');
    }
    
    // 5. Resumo final
    console.log('\n🎯 RESUMO:');
    console.log('=' .repeat(30));
    console.log('✅ Sessão:', session ? 'OK' : 'FALHOU');
    console.log('✅ Profissional:', professional ? 'OK' : 'FALHOU');
    console.log('✅ Acesso configurações:', !paymentError ? 'OK' : 'FALHOU');
    console.log('✅ Inserção:', !insertError ? 'OK' : 'FALHOU');
    
    if (!insertError) {
      console.log('\n🎉 TUDO FUNCIONANDO!');
      console.log('💡 Se ainda há erro, pode ser problema de timing ou cache');
      console.log('💡 Tente fazer logout/login ou limpar cache do navegador');
    } else {
      console.log('\n⚠️ PROBLEMA IDENTIFICADO!');
      console.log('💡 Verifique as políticas RLS da tabela payment_settings');
    }
    
  } catch (error) {
    console.log('\n💥 Erro inesperado:', error);
    console.log('💡 Verifique se está executando na página correta da aplicação');
  }
})();

// Adicionar função helper para limpar autenticação
window.clearAuth = function() {
  console.log('🧹 Limpando dados de autenticação...');
  localStorage.clear();
  sessionStorage.clear();
  console.log('✅ Dados limpos. Recarregue a página e faça login novamente.');
};

console.log('\n💡 DICA: Execute clearAuth() para limpar dados de autenticação');