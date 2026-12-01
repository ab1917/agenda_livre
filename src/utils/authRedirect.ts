/**
 * Utilitário para gerenciar redirecionamentos relacionados à autenticação
 */

/**
 * Redireciona o usuário para o dashboard após login bem-sucedido
 * Implementa múltiplas estratégias para garantir que o redirecionamento funcione
 */
export function redirectToDashboard() {
  console.log('🚀 Iniciando redirecionamento para o dashboard...');
  
  // Armazenar um flag no sessionStorage para indicar que o redirecionamento deve ocorrer
  sessionStorage.setItem('auth_redirect_to_dashboard', 'true');
  
  // Estratégia 1: Redirecionamento direto com replace
  try {
    console.log('🔄 Tentando redirecionamento com window.location.replace...');
    window.location.replace('/app');
    return;
  } catch (error) {
    console.error('❌ Falha no redirecionamento com replace:', error);
  }
  
  // Estratégia 2: Redirecionamento com href
  try {
    console.log('🔄 Tentando redirecionamento com window.location.href...');
    window.location.href = '/app';
    return;
  } catch (error) {
    console.error('❌ Falha no redirecionamento com href:', error);
  }
  
  // Estratégia 3: Redirecionamento com timeout
  console.log('🔄 Tentando redirecionamento com timeout...');
  setTimeout(() => {
    window.location.href = '/app';
  }, 500);
}

/**
 * Verifica se há um redirecionamento pendente para o dashboard
 * Útil para ser chamado na inicialização da aplicação
 */
export function checkPendingRedirect() {
  const pendingRedirect = sessionStorage.getItem('auth_redirect_to_dashboard');
  
  if (pendingRedirect === 'true') {
    console.log('🔍 Redirecionamento pendente detectado, executando...');
    sessionStorage.removeItem('auth_redirect_to_dashboard');
    
    // Verificar se já estamos na página do dashboard
    if (window.location.pathname !== '/app') {
      redirectToDashboard();
    }
    
    return true;
  }
  
  return false;
}
