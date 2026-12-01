import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { setGlobalNavigate } from '@/contexts/utils/userMappingHandler';

interface NavigationProviderProps {
  children: React.ReactNode;
}

export const NavigationProvider: React.FC<NavigationProviderProps> = ({ children }) => {
  const navigate = useNavigate();

  useEffect(() => {
    // Configurar a função de navegação global
    setGlobalNavigate(navigate);
    console.log('🔧 Navegação programática configurada');

    // Cleanup quando o componente for desmontado
    return () => {
      setGlobalNavigate(null);
    };
  }, [navigate]);

  return <>{children}</>;
};