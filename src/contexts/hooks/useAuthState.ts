import { useState } from 'react';
import { User } from '@/types/auth';

export const useAuthState = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  return {
    user,
    userRole,
    isLoading,
    setUser,
    setUserRole,
    setIsLoading
  };
};