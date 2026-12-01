import { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { User } from '@/types/auth';
import { handleUserMapping } from './userMappingHandler';

interface AuthStateHandlerProps {
  setUser: (user: User | null) => void;
  setIsLoading: (loading: boolean) => void;
  hasAccessToken: boolean;
}

export const handleAuthStateChange = async (
  event: AuthChangeEvent,
  session: Session | null,
  { setUser, setIsLoading, hasAccessToken }: AuthStateHandlerProps
) => {
  // Capturar informações da URL para debug
  const currentPath = window.location.pathname;
  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.substring(1));
  const isGoogleProvider = session?.user?.app_metadata?.provider === 'google';
  const isProviderInUrl = searchParams.get('provider') === 'google';
  
  console.log('🔄 Mudança no estado de autenticação:', {
    event,
    hasSession: !!session,
    userId: session?.user?.id,
    email: session?.user?.email,
    provider: session?.user?.app_metadata?.provider,
    emailConfirmed: session?.user?.email_confirmed_at,
    pathname: currentPath,
    search: Object.fromEntries(searchParams.entries()),
    hash: hashParams.has('access_token') ? 'Contém access_token' : 'Sem access_token',
    timestamp: new Date().toISOString(),
    sessionExpiry: session?.expires_at ? new Date(session.expires_at * 1000).toISOString() : 'N/A'
  });
  
  // Verificar se há um logout em andamento
  const isLoggingOut = localStorage.getItem('logout_in_progress') === 'true';
  
  // Se estiver em processo de logout e receber um TOKEN_REFRESHED, ignorar
  if (isLoggingOut && event === 'TOKEN_REFRESHED') {
    console.log('🛡️ Bloqueando refresh de token durante logout');
    return;
  }
  
  // Tratar caso especial de login com Google
  if (event === 'SIGNED_IN' && isGoogleProvider) {
    console.log('👤 Login com Google detectado! Verificando perfil...');
    
    // Verificar se é restauração de sessão (já está dentro do /app sem token na URL)
    const isGoogleSessionRestore = !hasAccessToken && currentPath.startsWith('/app');
    
    // Garantir que o usuário seja mapeado corretamente
    if (session) {
      await handleUserMapping(session, { setUser, setIsLoading, hasAccessToken, skipRedirect: isGoogleSessionRestore });
      return;
    }
  }
  
  if (session?.user) {
    // Se o evento for SIGNED_OUT mas ainda temos uma sessão, algo está errado
    if (event === 'SIGNED_OUT') {
      console.warn('⚠️ Evento de SIGNED_OUT recebido, mas ainda há sessão ativa. Limpando sessão...');
      setUser(null);
      setIsLoading(false);
      return;
    }
    
    // Se for apenas atualização de token, não precisamos remapear o usuário
    // pois isso causa recarregamento da tela (setIsLoading) e perda de estado
    if (event === 'TOKEN_REFRESHED') {
      console.log('🔄 Token atualizado silenciosamente.');
      return;
    }

    // Determinar se é um login novo ou apenas restauração de sessão no reload
    // INITIAL_SESSION = reload/abertura do app com sessão existente → não redirecionar
    // SIGNED_IN sem token na URL e já dentro do /app → não redirecionar
    const isSessionRestore = event === 'INITIAL_SESSION' || 
      (event === 'SIGNED_IN' && !hasAccessToken && currentPath.startsWith('/app'));

    await handleUserMapping(session, { setUser, setIsLoading, hasAccessToken, skipRedirect: isSessionRestore });
  } else {
    console.log('🚫 Nenhum usuário na sessão:', {
      event,
      pathname: currentPath,
      timestamp: new Date().toISOString(),
      reason: event === 'SIGNED_OUT' ? 'Logout explícito' : 'Sessão expirada ou inválida',
      hasTokenInUrl: hasAccessToken
    });
    
    if (event === 'SIGNED_OUT' || (!session && !hasAccessToken)) {
      setUser(null);
      setIsLoading(false);
    } else if (hasAccessToken) {
      console.log('⏳ Token na URL detectado, aguardando processamento...');
    }
  }
};