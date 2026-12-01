// Script de debug para testar a correção de autenticação
// Execute este script no console do navegador para verificar o estado da sessão

console.log('🔍 Iniciando debug da correção de autenticação...');

// Verificar se há múltiplas chaves de armazenamento
const storageKeys = [];
for (let i = 0; i < localStorage.length; i++) {
  const key = localStorage.key(i);
  if (key && key.includes('supabase') || key.includes('agenda-livre')) {
    storageKeys.push(key);
  }
}

console.log('📦 Chaves de armazenamento encontradas:', storageKeys);

// Verificar conteúdo das chaves de autenticação
storageKeys.forEach(key => {
  const value = localStorage.getItem(key);
  try {
    const parsed = JSON.parse(value);
    console.log(`🔑 ${key}:`, {
      hasAccessToken: !!parsed.access_token,
      hasRefreshToken: !!parsed.refresh_token,
      expiresAt: parsed.expires_at ? new Date(parsed.expires_at * 1000).toISOString() : 'N/A',
      userId: parsed.user?.id || 'N/A'
    });
  } catch (e) {
    console.log(`🔑 ${key}: (não é JSON válido)`);
  }
});

// Função para limpar chaves antigas
window.cleanOldAuthKeys = function() {
  const keysToRemove = storageKeys.filter(key => 
    key.includes('supabase-auth') || 
    key.includes('agenda-livre-auth-v3') ||
    key.includes('agenda-livre-public-v3')
  );
  
  keysToRemove.forEach(key => {
    localStorage.removeItem(key);
    console.log(`🗑️ Removida chave antiga: ${key}`);
  });
  
  console.log('✅ Limpeza concluída. Recarregue a página.');
};

// Função para testar a sessão atual
window.testCurrentSession = async function() {
  try {
    // Importar o cliente Supabase (assumindo que está disponível globalmente)
    const response = await fetch('/src/integrations/supabase/client.ts');
    console.log('📡 Testando sessão atual...');
    
    // Simular verificação de sessão
    console.log('ℹ️ Para testar a sessão, execute no console:');
    console.log('const { supabase } = await import("/src/integrations/supabase/client.ts");');
    console.log('const { data, error } = await supabase.auth.getSession();');
    console.log('console.log("Sessão:", data, error);');
    
  } catch (error) {
    console.error('❌ Erro ao testar sessão:', error);
  }
};

console.log('🛠️ Funções disponíveis:');
console.log('- cleanOldAuthKeys(): Remove chaves de autenticação antigas');
console.log('- testCurrentSession(): Testa a sessão atual');
console.log('\n💡 Se houver problemas, execute cleanOldAuthKeys() e recarregue a página.');