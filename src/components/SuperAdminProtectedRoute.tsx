import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSuperAdmin } from '@/contexts/SuperAdminContext';
import { Loader2, ShieldAlert } from 'lucide-react';
import { SUPER_ADMIN_CONFIG } from '@/config/superAdmin';

interface SuperAdminProtectedRouteProps {
  children: React.ReactNode;
  requiredLevel?: 'basic' | 'standard' | 'full';
}

const SuperAdminProtectedRoute: React.FC<SuperAdminProtectedRouteProps> = ({ 
  children, 
  requiredLevel = 'basic' 
}) => {
  const { isAuthenticated, accessLevel, loading, verifyAccess, authMethod } = useSuperAdmin();
  const [isVerifying, setIsVerifying] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const checkAccess = async () => {
      try {
        // Verificar se o usuário está autenticado e se a sessão ainda é válida
        const accessGranted = await verifyAccess();
        
        // Verificar se o nível de acesso é suficiente
        let hasRequiredLevel = false;
        
        if (accessGranted) {
          switch (requiredLevel) {
            case 'basic':
              // Qualquer nível de acesso é suficiente
              hasRequiredLevel = true;
              break;
            case 'standard':
              // Precisa ser pelo menos standard
              hasRequiredLevel = accessLevel === 'standard' || accessLevel === 'full';
              break;
            case 'full':
              // Precisa ser full
              hasRequiredLevel = accessLevel === 'full';
              break;
          }
        }
        
        setHasAccess(accessGranted && hasRequiredLevel);
      } catch (error) {
        console.error('Erro ao verificar acesso:', error);
        setHasAccess(false);
      } finally {
        setIsVerifying(false);
      }
    };

    if (!loading) {
      checkAccess();
    }
  }, [loading, verifyAccess, accessLevel, requiredLevel]);

  if (loading || isVerifying) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-gray-700">Verificando acesso de administrador...</p>
      </div>
    );
  }

  if (!isAuthenticated || !hasAccess) {
    // Redirecionar para a página de login com o caminho atual como state
    return <Navigate to={SUPER_ADMIN_CONFIG.routes.login} state={{ from: location.pathname }} replace />;
  }

  // Se o usuário está usando o método de autenticação local, mostrar um aviso
  if (authMethod === 'local') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-amber-50 border-l-4 border-amber-400 p-4 mb-4">
          <div className="flex items-center">
            <ShieldAlert className="h-6 w-6 text-amber-600 mr-2" />
            <p className="text-sm text-amber-700">
              Você está usando o método de acesso alternativo. Algumas funcionalidades podem estar limitadas.
            </p>
          </div>
        </div>
        {children}
      </div>
    );
  }

  return <>{children}</>;
};

export default SuperAdminProtectedRoute;
