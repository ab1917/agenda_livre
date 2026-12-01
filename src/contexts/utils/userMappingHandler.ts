import { Session } from '@supabase/supabase-js';
import { User } from '@/types/auth';
import { mapUserFromAuth } from '@/utils/userMapper';
import { supabase } from '@/integrations/supabase/client';

// Variável global para armazenar a função de navegação
let globalNavigate: ((path: string, options?: { replace?: boolean }) => void) | null = null;

// Guard para evitar mapeamentos simultâneos
let isMappingInProgress = false;
// Função para definir o navigate globalmente
export const setGlobalNavigate = (navigate: (path: string, options?: { replace?: boolean }) => void) => {
  globalNavigate = navigate;
};

interface UserMappingProps {
  setUser: (user: User | null) => void;
  setIsLoading: (loading: boolean) => void;
  hasAccessToken: boolean;
  skipRedirect?: boolean;
}

// Função para lidar com redirecionamento após login
const handlePostLoginRedirect = (user: User) => {
  const currentPath = window.location.pathname;
  const urlParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.substring(1));

  // Verificar se é usuário Google
  const isGoogleUser = user.app_metadata?.provider === 'google';
  const isOAuthCallback = hashParams.has('access_token');

  console.log('🚀 Analisando redirecionamento após login...', {
    hasCompleteProfile: user.hasCompleteProfile,
    currentPath,
    userRole: user.role,
    isGoogleUser,
    isOAuthCallback,
    urlParams: Object.fromEntries(urlParams.entries()),
    hashParams: hashParams.has('access_token') ? 'Contém access_token' : 'Sem access_token'
  });

  // Se estiver na página de app (ou sub-rotas) e o perfil estiver completo, não redirecionar
  if (currentPath.startsWith('/app')) {
    console.log('✅ Já está na página do app - mantendo rota atual');
    return;
  }

  // Se estiver na página de setup, NUNCA redirecionar (independente do status do perfil)
  // Usuário pode estar preenchendo OU acabou de completar o onboarding
  if (currentPath === '/setup-profile') {
    console.log('✅ Está na página de setup - mantendo rota atual');
    return;
  }

  // Verificar se o perfil está completo
  if (!user.hasCompleteProfile) {
    console.log('📝 Perfil incompleto, redirecionando para setup...');

    // Se for usuário Google, adicionar parâmetro provider=google
    const setupUrl = isGoogleUser ? '/setup-profile?provider=google' : '/setup-profile';

    // Usar navegação programática se disponível, senão fallback para window.location
    if (globalNavigate) {
      console.log('🔄 Usando navegação programática para:', setupUrl);
      globalNavigate(setupUrl, { replace: true });
    } else {
      console.log('⚠️ Navegação programática não disponível, usando window.location');
      window.location.replace(setupUrl);
    }
  } else {
    // Determinar para onde ir: se já está logado e perfil completo, ir para /app (não para sub-rotas)
    const targetPath = '/app';

    console.log('✅ Perfil completo, redirecionando para app...');
    // Usar navegação programática se disponível
    if (globalNavigate) {
      console.log('🔄 Usando navegação programática para:', targetPath);
      setTimeout(() => {
        globalNavigate!(targetPath, { replace: true });
      }, 100);
    } else {
      console.log('⚠️ Navegação programática não disponível, usando window.location');
      setTimeout(() => {
        window.location.replace(targetPath);
      }, 100);
    }
  }
};

export const handleUserMapping = async (
  session: Session,
  { setUser, setIsLoading, hasAccessToken, skipRedirect = false }: UserMappingProps
) => {
  try {
    console.log('🔍 Iniciando mapeamento do usuário...');
    const startTime = Date.now();

    const mappingPromise = mapUserFromAuth(session.user);
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Timeout no mapeamento do usuário após 25s')), 25000);
    });

    const mappedUser = await Promise.race([mappingPromise, timeoutPromise]);
    const endTime = Date.now();

    // Tipagem explícita para resolver erros de tipo
    const typedUser = mappedUser as User;
    console.log('✅ Usuário mapeado com sucesso:', {
      userId: typedUser.id,
      email: typedUser.email,
      hasCompleteProfile: typedUser.hasCompleteProfile,
      role: typedUser.role,
      mappingTime: `${endTime - startTime}ms`,
      timestamp: new Date().toISOString()
    });

    setUser(typedUser);
    setIsLoading(false);

    // Limpar tokens da URL
    if (hasAccessToken) {
      console.log('🧹 Limpando tokens da URL...');
      const cleanUrl = window.location.pathname + window.location.search;
      window.history.replaceState({}, document.title, cleanUrl);
    }

    // Redirecionar após login bem-sucedido (apenas em logins novos, não em restores de sessão)
    if (!skipRedirect) {
      handlePostLoginRedirect(mappedUser as User);
    } else {
      console.log('⏭️ Redirecionamento ignorado (restauração de sessão)');
    }

  } catch (error) {
    console.error('❌ Erro crítico no mapeamento:', error);
    await handleMappingError(session, setUser, setIsLoading);
  } finally {
    setIsLoading(false);
  }
};

const checkConnectivity = async () => {
  console.log('🌐 Testando conectividade com Supabase...');
  const { error } = await supabase.from('users').select('count').limit(1).maybeSingle();

  if (error) {
    console.error('❌ Erro de conectividade:', error);
  } else {
    console.log('✅ Conectividade OK');
  }
};

const handleMappingError = async (session: Session, setUser: (user: User | null) => void, setIsLoading: (loading: boolean) => void) => {
  const currentPath = window.location.pathname;
  const isOnProtectedRoute = currentPath.startsWith('/app');

  console.log('🔄 Tentando mapeamento novamente em 2 segundos...');

  setTimeout(async () => {
    try {
      const retryUser = await mapUserFromAuth(session.user);
      console.log('✅ Mapeamento bem-sucedido na segunda tentativa:', retryUser.email);
      setUser(retryUser);
      setIsLoading(false);

      // Só redirecionar se não estiver em uma rota protegida - o ProtectedRoute já cuida da navegação
      if (!isOnProtectedRoute) {
        console.log('🔄 Usando navegação programática após retry');
        setTimeout(() => {
          handlePostLoginRedirect(retryUser as User);
        }, 100);
      }

    } catch (retryError: any) {
      console.error('❌ Falha na segunda tentativa, usando fallback:', retryError.message);

      // Se estamos em uma rota protegida e o mapeamento falhou, não fazer redirect
      // O ProtectedRoute vai lidar com isso redirecionando para /login se necessário
      if (isOnProtectedRoute) {
        console.log('⚠️ Mapeamento falhou em rota protegida, não redirecionando - ProtectedRoute vai gerenciar');
        setIsLoading(false);
        return;
      }

      const basicUser: User = {
        id: session.user.id,
        email: session.user.email!,
        name: session.user.user_metadata?.name || session.user.email!,
        role: session.user.email === 'admin@agenda.demo' ? 'super_admin' : 'client',
        plan: 'free',
        createdAt: session.user.created_at!,
        isActive: true,
        hasCompleteProfile: true, // No fallback, assumir perfil completo para não redirecionar para setup
        email_confirmed_at: session.user.email_confirmed_at,
        app_metadata: session.user.app_metadata
      };

      console.log('🔟 Usando usuário básico como fallback final:', basicUser);
      setUser(basicUser);
      setIsLoading(false);

      // Redirecionar também no fallback final
      if (globalNavigate) {
        console.log('🔄 Usando navegação programática no fallback final');
        setTimeout(() => {
          handlePostLoginRedirect(basicUser);
        }, 100);
      } else {
        setTimeout(() => {
          handlePostLoginRedirect(basicUser);
        }, 100);
      }
    }
  }, 2000);
};