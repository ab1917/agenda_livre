import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useSuperAdmin } from '@/contexts/SuperAdminContext';
import { Loader2 } from 'lucide-react';

interface UnifiedSuperAdminRouteProps {
  children: React.ReactNode;
}

const UnifiedSuperAdminRoute: React.FC<UnifiedSuperAdminRouteProps> = ({ children }) => {
  const { isAuthenticated, loading, verifyAccess } = useSuperAdmin();
  const [isVerifying, setIsVerifying] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const accessGranted = await verifyAccess();
        setHasAccess(accessGranted);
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
  }, [loading, verifyAccess]);

  if (loading || isVerifying) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <span className="ml-2 text-lg">Verificando acesso...</span>
      </div>
    );
  }

  if (!isAuthenticated || !hasAccess) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
};

export default UnifiedSuperAdminRoute;
