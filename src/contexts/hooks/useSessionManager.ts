import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@/types/auth';
import { handleAuthStateChange } from '../utils/authStateHandler';
import { checkInitialSession } from '../utils/sessionChecker';

interface UseSessionManagerProps {
  setUser: (user: User | null) => void;
  setIsLoading: (loading: boolean) => void;
}

export const useSessionManager = ({ setUser, setIsLoading }: UseSessionManagerProps) => {
  useEffect(() => {
    console.log('🔧 Configurando listener de autenticação...');
    
    const urlParams = new URLSearchParams(window.location.hash.substring(1));
    const hasAccessToken = urlParams.has('access_token');
    
    if (hasAccessToken) {
      console.log('🔑 Token detectado na URL, aguardando processamento do Supabase...');
    }
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => handleAuthStateChange(event, session, { setUser, setIsLoading, hasAccessToken })
    );

    checkInitialSession({ hasAccessToken, setIsLoading });

    return () => subscription.unsubscribe();
  }, [setUser, setIsLoading]);
};