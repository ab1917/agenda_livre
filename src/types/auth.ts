
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'client';
  plan?: 'free' | 'start' | 'pro_plus';
  createdAt: string;
  isActive: boolean;
  hasCompleteProfile?: boolean;
  email_confirmed_at?: string | null; // ✅ ADICIONAR ESTA PROPRIEDADE
  app_metadata?: any; // ✅ ADICIONAR PARA VERIFICAR PROVIDER
}

export interface AuthContextType {
  user: User | null;
  userRole: 'super_admin' | 'client' | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}
