import { supabase } from '@/integrations/supabase/client';
import { User } from '@/types/auth';
import { clearUserCache } from '@/utils/userMapper';

interface UseAuthActionsProps {
  setUser: (user: User | null) => void;
  setIsLoading: (loading: boolean) => void;
}

export const useAuthActions = ({ setUser, setIsLoading }: UseAuthActionsProps) => {
  const login = async (email: string, password: string) => {
    console.log('🚀 Iniciando processo de login...');
    setIsLoading(true);
    
    try {
      console.log('🔐 Tentando fazer login com:', email);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });

      console.log('📊 Resposta completa do Supabase:', { data, error });

      if (error) {
        console.error('❌ Erro no Supabase Auth:', error);
        
        if (error.message.includes('Invalid login credentials')) {
          throw new Error('Email ou senha incorretos. Verifique suas credenciais.');
        // } else if (error.message.includes('Email not confirmed')) {
        //   throw new Error('Seu email ainda não foi confirmado. Por favor, verifique sua caixa de entrada (e pasta de spam) pelo link de confirmação ou solicite um novo link de confirmação.');
        } else {
          throw new Error(error.message || 'Erro na autenticação');
        }
      }

      console.log('✅ Login realizado com sucesso no Supabase Auth');
      console.log('ℹ️ O mapeamento do usuário será feito pelo onAuthStateChange');
      
    } catch (error: any) {
      console.error('💥 Erro no processo de login:', error);
      throw error;
    } finally {
      console.log('🏁 Finalizando processo de login');
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      console.log('🚪 Iniciando processo de logout...');
      
      // Definir flag de logout em andamento para evitar refresh de token durante o processo
      localStorage.setItem('logout_in_progress', 'true');
      
      // Fazer logout com opção scope: 'global' para remover a sessão de todos os dispositivos
      await supabase.auth.signOut({ scope: 'global' });
      
      // Limpar o estado do usuário na aplicação
      setUser(null);
      
      // Limpar cache de usuários
      clearUserCache();
      
      // Limpar cookies e localStorage manualmente para garantir
      document.cookie.split(';').forEach(cookie => {
        const [name] = cookie.trim().split('=');
        if (name.includes('supabase') || name.includes('sb-') || name.includes('auth')) {
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
        }
      });
      
      // Remover itens do localStorage relacionados à autenticação
      try {
        localStorage.removeItem('supabase.auth.token');
        localStorage.removeItem('supabase.auth.refreshToken');
        localStorage.removeItem('sb-access-token');
        localStorage.removeItem('sb-refresh-token');
        // Limpar a flag de logout ao final do processo
        localStorage.removeItem('logout_in_progress');
      } catch (e) {
        console.warn('Não foi possível limpar localStorage:', e);
      }
      
      console.log('✅ Logout realizado com sucesso');
      
      // Redirecionar para a página inicial após logout
      window.location.href = '/';
    } catch (error) {
      console.error('❌ Erro no logout:', error);
      // Limpar a flag de logout mesmo em caso de erro
      localStorage.removeItem('logout_in_progress');
    }
  };

  return { login, logout };
};