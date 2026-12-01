import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { PlanId } from '@/config/stripe';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

interface SubscriptionProtectedRouteProps {
  children: React.ReactNode;
  requiredPlan: PlanId;
  redirectTo?: string;
}

/**
 * Componente para proteger rotas baseado no plano de assinatura do usuário
 * 
 * @param children - Conteúdo a ser renderizado se o usuário tiver acesso
 * @param requiredPlan - Plano mínimo necessário para acessar a rota
 * @param redirectTo - Rota para redirecionamento se o usuário não tiver acesso
 */
const SubscriptionProtectedRoute: React.FC<SubscriptionProtectedRouteProps> = ({
  children,
  requiredPlan,
  redirectTo = '/app/subscription',
}) => {
  const { currentPlan, isLoading } = useSubscription();
  
  // Mapeamento de níveis de plano (do menor para o maior)
  const planLevels: Record<PlanId, number> = {
    FREE: 0,
    START: 1,
    PRO: 2,
    SUPER_PLUS: 3,
  };
  
  // Se ainda estiver carregando, mostrar um indicador de carregamento
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  // Verificar se o plano atual é suficiente para acessar a rota
  const hasAccess = planLevels[currentPlan] >= planLevels[requiredPlan];
  
  if (!hasAccess) {
    // Se o usuário estiver tentando acessar uma página específica (não o upgrade),
    // mostrar uma mensagem explicativa em vez de redirecionar imediatamente
    if (redirectTo === '/app/subscription') {
      return (
        <div className="container py-8 max-w-4xl">
          <Card className="border-amber-200 bg-amber-50">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                <CardTitle>Upgrade necessário</CardTitle>
              </div>
              <CardDescription>
                Esta funcionalidade requer um plano superior ao seu plano atual.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p>
                Para acessar esta funcionalidade, você precisa fazer upgrade para o plano{' '}
                <strong>{requiredPlan}</strong> ou superior.
              </p>
              <p className="mt-2">
                Seu plano atual é <strong>{currentPlan}</strong>.
              </p>
            </CardContent>
            <CardFooter>
              <Button onClick={() => window.location.href = redirectTo}>
                Ver planos disponíveis
              </Button>
            </CardFooter>
          </Card>
        </div>
      );
    }
    
    // Redirecionar para a página especificada
    return <Navigate to={redirectTo} replace />;
  }
  
  // Se tiver acesso, renderizar o conteúdo normalmente
  return <>{children}</>;
};

export default SubscriptionProtectedRoute;
