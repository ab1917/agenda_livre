import { supabase } from '@/integrations/supabase/client';

/**
 * Verifica se há tokens de autenticação residuais e os limpa se necessário
 * Esta função deve ser chamada durante a inicialização da aplicação
 */
export const checkAndCleanupAuthTokens = async (): Promise<void> => {
  try {
    // Verificar se há uma flag de logout em andamento
    const isLoggingOut = localStorage.getItem('logout_in_progress') === 'true';
    const forceAuthReset = localStorage.getItem('force_auth_reset') === 'true';
    
    if (isLoggingOut || forceAuthReset) {
      console.log('🧹 Detectada flag de logout em andamento. Limpando tokens residuais...');
      await forceCleanupAuth();
      localStorage.removeItem('force_auth_reset');
      return;
    }
    
    // Verificar se há uma sessão válida
    const { data: { session } } = await supabase.auth.getSession();
    
    // Se não há sessão mas há tokens no localStorage, limpar
    if (!session) {
      const hasAuthTokens = 
        localStorage.getItem('supabase.auth.token') || 
        localStorage.getItem('sb-access-token') ||
        document.cookie.includes('sb-');
      
      if (hasAuthTokens) {
        console.warn('⚠️ Detectados tokens de autenticação residuais sem sessão válida. Limpando...');
        await forceCleanupAuth();
      }
    }
  } catch (error) {
    console.error('❌ Erro ao verificar tokens de autenticação:', error);
  }
};

/**
 * Força a limpeza de todos os tokens e cookies de autenticação
 */
export const forceCleanupAuth = async (): Promise<void> => {
  try {
    // Fazer logout no Supabase
    await supabase.auth.signOut({ scope: 'global' });
    
    // Limpar cookies relacionados à autenticação
    document.cookie.split(';').forEach(cookie => {
      const [name] = cookie.trim().split('=');
      if (name.includes('supabase') || name.includes('sb-') || name.includes('auth')) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
      }
    });
    
    // Limpar localStorage
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i) || '';
        if (
          key.includes('supabase') ||
          key.includes('sb-') ||
          key.includes('auth') ||
          key.includes('token')
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    } catch {}
    localStorage.removeItem('logout_in_progress');
    sessionStorage.clear();
    
    console.log('✅ Limpeza forçada de tokens de autenticação concluída');
  } catch (error) {
    console.error('❌ Erro na limpeza forçada de tokens:', error);
  }
};
