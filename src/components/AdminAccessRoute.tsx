import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

interface AdminAccessRouteProps {
  children: React.ReactNode;
}

const AdminAccessRoute: React.FC<AdminAccessRouteProps> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const checkAdminSession = () => {
      try {
        const adminSession = localStorage.getItem('admin_session');
        
        if (!adminSession) {
          setIsAuthenticated(false);
          setIsLoading(false);
          return;
        }
        
        const session = JSON.parse(adminSession);
        
        // Verificar se a sessão é válida e não expirou
        if (session && session.expires && new Date(session.expires) > new Date()) {
          setIsAuthenticated(true);
        } else {
          // Limpar sessão expirada
          localStorage.removeItem('admin_session');
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error('Erro ao verificar sessão de admin:', error);
        localStorage.removeItem('admin_session');
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAdminSession();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-lg">Verificando acesso...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/access" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export default AdminAccessRoute;
