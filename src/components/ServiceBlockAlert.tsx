import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, CreditCard, MessageSquare, Calendar } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getSubscriptionBlockDetails, ServiceType } from '@/middleware/serviceBlockingMiddleware';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

interface ServiceBlockAlertProps {
  serviceType?: ServiceType;
  className?: string;
  showDetails?: boolean;
}

interface BlockDetails {
  is_blocked: boolean;
  reason: string | null;
  days_overdue: number;
  blocked_since: string | null;
  subscription_status: string;
}

const ServiceBlockAlert: React.FC<ServiceBlockAlertProps> = ({ 
  serviceType, 
  className = '',
  showDetails = true 
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [blockDetails, setBlockDetails] = useState<BlockDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBlockDetails = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const details = await getSubscriptionBlockDetails(user.id);
        setBlockDetails(details);
        setError(null);
      } catch (err) {
        console.error('Erro ao buscar detalhes do bloqueio:', err);
        setError('Erro ao verificar status da assinatura');
      } finally {
        setLoading(false);
      }
    };

    fetchBlockDetails();
  }, [user?.id]);

  const getServiceIcon = (type?: ServiceType) => {
    switch (type) {
      case 'appointment':
        return <Calendar className="h-5 w-5" />;
      case 'payment':
        return <CreditCard className="h-5 w-5" />;
      case 'whatsapp':
        return <MessageSquare className="h-5 w-5" />;
      default:
        return <AlertTriangle className="h-5 w-5" />;
    }
  };

  const getServiceName = (type?: ServiceType) => {
    switch (type) {
      case 'appointment':
        return 'Agendamentos';
      case 'payment':
        return 'Pagamentos';
      case 'whatsapp':
        return 'Mensagens WhatsApp';
      default:
        return 'Serviços';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'past_due':
      case 'unpaid':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'trialing':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'canceled':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  if (loading) {
    return (
      <div className={`animate-pulse bg-gray-100 rounded-lg p-4 ${className}`}>
        <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-gray-300 rounded w-1/2"></div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className={`border-yellow-200 bg-yellow-50 ${className}`}>
        <CardContent className="pt-4">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            <span className="text-yellow-800 text-sm">{error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!blockDetails) {
    return null;
  }

  // Se não está bloqueado e não deve mostrar detalhes, não renderizar
  if (!blockDetails.is_blocked && !showDetails) {
    return null;
  }

  return (
    <Card className={`${blockDetails.is_blocked ? 'border-red-200 bg-red-50' : 'border-blue-200 bg-blue-50'} ${className}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {blockDetails.is_blocked ? (
              <AlertTriangle className="h-5 w-5 text-red-600" />
            ) : (
              getServiceIcon(serviceType)
            )}
            <CardTitle className={`text-lg ${blockDetails.is_blocked ? 'text-red-800' : 'text-blue-800'}`}>
              {blockDetails.is_blocked ? `${getServiceName(serviceType)} Bloqueados` : 'Status da Assinatura'}
            </CardTitle>
          </div>
          <Badge className={getStatusColor(blockDetails.subscription_status)}>
            {blockDetails.subscription_status.toUpperCase()}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="space-y-3">
          {blockDetails.reason && (
            <CardDescription className={blockDetails.is_blocked ? 'text-red-700' : 'text-blue-700'}>
              {blockDetails.reason}
            </CardDescription>
          )}
          
          {showDetails && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {blockDetails.days_overdue > 0 && (
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-gray-500" />
                  <span className="text-gray-700">
                    <strong>Dias em atraso:</strong> {blockDetails.days_overdue}
                  </span>
                </div>
              )}
              
              {blockDetails.blocked_since && (
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <span className="text-gray-700">
                    <strong>Bloqueado desde:</strong> {formatDate(blockDetails.blocked_since)}
                  </span>
                </div>
              )}
            </div>
          )}
          
          {blockDetails.is_blocked && (
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                onClick={() => navigate('/subscription')}
                className="bg-red-600 hover:bg-red-700 text-white"
                size="sm"
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Regularizar Pagamento
              </Button>
              
              <Button
                onClick={() => navigate('/support')}
                variant="outline"
                className="border-red-300 text-red-700 hover:bg-red-50"
                size="sm"
              >
                Entrar em Contato
              </Button>
            </div>
          )}
          
          {!blockDetails.is_blocked && blockDetails.days_overdue > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                <span className="text-yellow-800 text-sm font-medium">
                  Atenção: Pagamento em atraso
                </span>
              </div>
              <p className="text-yellow-700 text-sm mt-1">
                Seus serviços serão bloqueados em {5 - blockDetails.days_overdue} dias se o pagamento não for regularizado.
              </p>
              <Button
                onClick={() => navigate('/subscription')}
                className="bg-yellow-600 hover:bg-yellow-700 text-white mt-2"
                size="sm"
              >
                Regularizar Agora
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ServiceBlockAlert;

// Hook personalizado para usar em qualquer componente
export const useServiceBlockStatus = (serviceType?: ServiceType) => {
  const { user } = useAuth();
  const [blockDetails, setBlockDetails] = useState<BlockDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkStatus = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const details = await getSubscriptionBlockDetails(user.id);
      setBlockDetails(details);
      setError(null);
    } catch (err) {
      console.error('Erro ao buscar detalhes do bloqueio:', err);
      setError('Erro ao verificar status da assinatura');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, [user?.id]);

  return {
    blockDetails,
    loading,
    error,
    isBlocked: blockDetails?.is_blocked || false,
    daysOverdue: blockDetails?.days_overdue || 0,
    subscriptionStatus: blockDetails?.subscription_status || 'unknown',
    refresh: checkStatus
  };
};