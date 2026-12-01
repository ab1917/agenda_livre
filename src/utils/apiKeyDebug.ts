/**
 * Utilitário para depurar problemas com a chave de API do Supabase
 */

export function debugApiKey() {
  // Verificar a chave de API no ambiente
  const envApiKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  
  // Verificar se a chave está definida
  if (!envApiKey) {
    console.error('❌ VITE_SUPABASE_ANON_KEY não está definida no ambiente');
    return false;
  }
  
  // Verificar o formato da chave
  if (!envApiKey.startsWith('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9')) {
    console.error('❌ VITE_SUPABASE_ANON_KEY não parece ser um JWT válido');
    return false;
  }
  
  // Verificar se a chave está sendo carregada corretamente
  console.log('✅ VITE_SUPABASE_ANON_KEY está definida e parece válida');
  console.log('🔑 Primeiros 20 caracteres:', envApiKey.substring(0, 20) + '...');
  
  // Verificar se há alguma instância do cliente Supabase
  if (typeof window !== 'undefined') {
    if (window.__SUPABASE_AUTH_INSTANCE__) {
      console.log('✅ Instância do cliente Supabase autenticado encontrada');
    } else {
      console.error('❌ Nenhuma instância do cliente Supabase autenticado encontrada');
    }
  }
  
  return true;
}

// Adicionar ao objeto window para acesso via console
if (typeof window !== 'undefined') {
  (window as any).debugApiKey = debugApiKey;
}

// Declaração para TypeScript
declare global {
  interface Window {
    __SUPABASE_AUTH_INSTANCE__: any;
    __SUPABASE_PUBLIC_INSTANCE__: any;
    debugApiKey?: () => boolean;
  }
}