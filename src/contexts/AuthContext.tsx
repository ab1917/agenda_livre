import React, { createContext, useContext } from 'react';
import { AuthContextType } from '@/types/auth';
import { useAuthState } from './hooks/useAuthState';
import { useAuthActions } from './hooks/useAuthActions';
import { useSessionManager } from './hooks/useSessionManager';
import { supabase } from '@/integrations/supabase/gotrueClient';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userRole, isLoading, setUser, setUserRole, setIsLoading } = useAuthState();
  const { login, logout } = useAuthActions({ setUser, setIsLoading });
  
  useSessionManager({ setUser, setIsLoading });

  return (
    <AuthContext.Provider value={{ user, userRole, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};
