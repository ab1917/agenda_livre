import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/supabaseManager';
import { SUPER_ADMIN_CONFIG } from '@/config/superAdmin';

// Definição de níveis de acesso do super admin
export enum SuperAdminLevel {
  BASIC = 'basic',
  STANDARD = 'standard',
  FULL = 'full'
}

// Interface para o contexto do super admin
interface SuperAdminContextType {
  isAuthenticated: boolean;
  accessLevel: SuperAdminLevel;
  authMethod: 'supabase' | 'local' | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithKey: (key: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyAccess: () => Promise<boolean>;
}

// Criação do contexto
const SuperAdminContext = createContext<SuperAdminContextType | undefined>(undefined);

// Hook para usar o contexto
export const useSuperAdmin = () => {
  const context = useContext(SuperAdminContext);
  if (context === undefined) {
    throw new Error('useSuperAdmin must be used within a SuperAdminProvider');
  }
  return context;
};

// Verificar se uma sessão local é válida
const isLocalSessionValid = () => {
  try {
    const sessionData = localStorage.getItem('admin_session');
    if (!sessionData) return false;
    
    const session = JSON.parse(sessionData);
    const now = new Date();
    const expiry = new Date(session.expiresAt);
    
    return expiry > now;
  } catch (error) {
    console.error('Erro ao verificar sessão local:', error);
    return false;
  }
};

// Verificar se uma sessão do Supabase é válida
const isSupabaseSessionValid = async () => {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) return false;
    return true;
  } catch (error) {
    console.error('Erro ao verificar sessão do Supabase:', error);
    return false;
  }
};

// Provider component
export const SuperAdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [accessLevel, setAccessLevel] = useState<SuperAdminLevel>(SuperAdminLevel.BASIC);
  const [authMethod, setAuthMethod] = useState<'supabase' | 'local' | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Verificar autenticação ao iniciar
  useEffect(() => {
    const checkAuth = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Verificar sessão do Supabase
        const supabaseValid = await isSupabaseSessionValid();
        
        if (supabaseValid) {
          setIsAuthenticated(true);
          setAuthMethod('supabase');
          setAccessLevel(SuperAdminLevel.FULL);
          setLoading(false);
          return;
        }
        
        // Verificar sessão local
        const localValid = isLocalSessionValid();
        
        if (localValid) {
          const sessionData = JSON.parse(localStorage.getItem('admin_session') || '{}');
          setIsAuthenticated(true);
          setAuthMethod('local');
          setAccessLevel(sessionData.accessLevel || SuperAdminLevel.BASIC);
          setLoading(false);
          return;
        }
        
        // Nenhuma sessão válida
        setIsAuthenticated(false);
        setAuthMethod(null);
        setAccessLevel(SuperAdminLevel.BASIC);
      } catch (error) {
        console.error('Erro ao verificar autenticação:', error);
        setError('Erro ao verificar autenticação');
      } finally {
        setLoading(false);
      }
    };
    
    checkAuth();
  }, []);

  // Login com Supabase
  const login = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    
    try {
      // Verificar se é o email do Super Admin configurado
      const isSuperAdmin = email.toLowerCase() === SUPER_ADMIN_CONFIG.credentials.email.toLowerCase();
      
      // Tentativa normal de login
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      
      // Se houver erro e for o Super Admin, verificar se é erro de email não confirmado
      if (error) {
        // Se for o Super Admin e o erro for de email não confirmado, usar o método alternativo
        if (isSuperAdmin && 
            (error.message.includes('Email not confirmed') || 
             error.message.includes('email não foi confirmado'))) {
          
          console.log('Super Admin detectado, ignorando verificação de email');
          
          // Verificar a senha diretamente
          if (password === SUPER_ADMIN_CONFIG.credentials.password) {
            // Criar sessão local para o Super Admin
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + SUPER_ADMIN_CONFIG.token.expiryHours);
            
            const sessionData = {
              key: 'super_admin_bypass',
              email: email,
              accessLevel: SuperAdminLevel.FULL,
              expiresAt: expiresAt.toISOString(),
              createdAt: new Date().toISOString(),
              bypassReason: 'Email não confirmado ignorado para Super Admin'
            };
            
            localStorage.setItem('admin_session', JSON.stringify(sessionData));
            
            setIsAuthenticated(true);
            setAuthMethod('local'); // Marcamos como local já que estamos usando o bypass
            setAccessLevel(SuperAdminLevel.FULL);
            return;
          }
        }
        
        // Para outros casos de erro, lançar o erro normalmente
        throw new Error(error.message);
      }
      
      // Login normal bem-sucedido
      if (data.user) {
        setIsAuthenticated(true);
        setAuthMethod('supabase');
        setAccessLevel(SuperAdminLevel.FULL);
      } else {
        throw new Error('Login falhou: usuário não encontrado');
      }
    } catch (error: any) {
      console.error('Erro no login:', error);
      setError(error.message || 'Erro ao fazer login');
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  // Login com chave local
  const loginWithKey = async (key: string) => {
    setLoading(true);
    setError(null);
    
    try {
      // Validar a chave usando a configuração centralizada
      if (key !== SUPER_ADMIN_CONFIG.credentials.password) {
        throw new Error('Chave de acesso inválida');
      }
      
      // Criar sessão com validade configurável
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + SUPER_ADMIN_CONFIG.token.expiryHours);
      
      const sessionData = {
        key: key,
        accessLevel: SuperAdminLevel.FULL, // Definir nível FULL para super admin
        expiresAt: expiresAt.toISOString(),
        createdAt: new Date().toISOString()
      };
      
      localStorage.setItem('admin_session', JSON.stringify(sessionData));
      
      setIsAuthenticated(true);
      setAuthMethod('local');
      setAccessLevel(SuperAdminLevel.FULL);
    } catch (error: any) {
      console.error('Erro no login com chave:', error);
      setError(error.message || 'Erro ao fazer login com chave');
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logout = async () => {
    setLoading(true);
    
    try {
      if (authMethod === 'supabase') {
        await supabase.auth.signOut();
      }
      
      // Sempre limpar a sessão local
      localStorage.removeItem('admin_session');
      
      setIsAuthenticated(false);
      setAuthMethod(null);
      setAccessLevel(SuperAdminLevel.BASIC);
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    } finally {
      setLoading(false);
    }
  };

  // Verificar se o usuário tem acesso a uma determinada funcionalidade
  const verifyAccess = async (): Promise<boolean> => {
    // Se não estiver autenticado, não tem acesso
    if (!isAuthenticated) return false;
    
    // Se for autenticado pelo Supabase, verificar se a sessão ainda é válida
    if (authMethod === 'supabase') {
      const valid = await isSupabaseSessionValid();
      if (!valid) {
        setIsAuthenticated(false);
        setAuthMethod(null);
        return false;
      }
    }
    
    // Se for autenticado localmente, verificar se a sessão ainda é válida
    if (authMethod === 'local') {
      const valid = isLocalSessionValid();
      if (!valid) {
        setIsAuthenticated(false);
        setAuthMethod(null);
        return false;
      }
    }
    
    // Se chegou até aqui, está autenticado e com sessão válida
    return true;
  };

  return (
    <SuperAdminContext.Provider
      value={{
        isAuthenticated,
        accessLevel,
        authMethod,
        loading,
        error,
        login,
        loginWithKey,
        logout,
        verifyAccess
      }}
    >
      {children}
    </SuperAdminContext.Provider>
  );
};
