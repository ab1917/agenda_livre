import { supabase } from '@/integrations/supabase/client';

interface SessionCheckerProps {
  hasAccessToken: boolean;
  setIsLoading: (loading: boolean) => void;
}

export const checkInitialSession = async ({ hasAccessToken, setIsLoading }: SessionCheckerProps) => {
  if (hasAccessToken) {
    console.log('⏳ Aguardando 2 segundos para processamento do token...');
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  const { data: { session }, error } = await supabase.auth.getSession();
  
  console.log('🔍 Verificação de sessão inicial:', {
    hasSession: !!session,
    error: error?.message,
    user_id: session?.user?.id,
    pathname: window.location.pathname,
    hadTokenInUrl: hasAccessToken
  });
  
  if (!session && hasAccessToken) {
    console.log('🔄 Tentando refreshSession como fallback...');
    try {
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshData.session) {
        console.log('✅ Sessão recuperada via refreshSession');
        return;
      } else {
        console.log('❌ RefreshSession falhou:', refreshError?.message);
      }
    } catch (refreshError) {
      console.error('❌ Erro no refreshSession:', refreshError);
    }
  }
  
  if (error) {
    console.error('❌ Erro na verificação de sessão:', error);
    setIsLoading(false);
  } else if (!session) {
    console.log('📭 Nenhuma sessão existente');
    setIsLoading(false);
  } else {
    console.log('✅ Sessão válida encontrada');
    setIsLoading(false);
  }
};