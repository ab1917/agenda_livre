import { resetSupabaseClients } from '@/integrations/supabase/singletonClient';

/**
 * Função para limpar o cache do Supabase e forçar a reinicialização dos clientes
 * Útil quando há problemas de autenticação
 */
export function resetSupabaseClient() {
  // Limpar as instâncias do cliente Supabase
  resetSupabaseClients();
  
  // Limpar o localStorage para remover tokens antigos
  if (typeof window !== 'undefined') {
    // Remover tokens específicos do Supabase
    localStorage.removeItem('agenda-livre-auth-v4');
    localStorage.removeItem('agenda-livre-public-v4');
    
    // Remover outros tokens relacionados ao Supabase
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.includes('supabase') || key.includes('sb-'))) {
        keysToRemove.push(key);
      }
    }
    
    // Remover os itens identificados
    keysToRemove.forEach(key => localStorage.removeItem(key));
    
    console.log('🧹 Cache do Supabase limpo com sucesso');
  }
  
  return true;
}