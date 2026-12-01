import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Lock, CreditCard, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePaymentBlock } from '@/hooks/usePaymentBlock';
import { PaymentOverdueService } from '@/services/PaymentOverdueService';

interface GlobalPaymentAlertProps {
  onDismiss?: () => void;
  showDismiss?: boolean;
}

/**
 * Componente de alerta global para mostrar status de bloqueio por atraso
 * Deve ser usado no layout principal da aplicação
 */
export const GlobalPaymentAlert: React.FC<GlobalPaymentAlertProps> = ({
  onDismiss,
  showDismiss = false
}) => {
  const navigate = useNavigate();
  const {
    isBlocked,
    overdueStatus,
    shouldShowAlert,
    daysOverdue,
    gracePeriodRemaining
  } = usePaymentBlock();

  // Não mostrar se não há problemas de pagamento
  if (!shouldShowAlert || !overdueStatus) {
    return null;
  }

  const handlePaymentRedirect = () => {
    navigate('/app/subscription?blocked=true');
  };

  const formatAmount = (amount: number) => {
    return PaymentOverdueService.formatAmount(amount);
  };

  const formatDate = (dateString: string) => {
    return PaymentOverdueService.formatDate(dateString);
  };

  // Alerta de bloqueio (crítico)
  if (isBlocked) {
    return (
      <Alert className="border-red-500 bg-red-50 mb-4 shadow-lg">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            <div className="flex-shrink-0">
              <div className="flex items-center justify-center w-8 h-8 bg-red-100 rounded-full">
                <Lock className="w-4 h-4 text-red-600" />
              </div>
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-2">
                <h3 className="text-red-800 font-semibold text-sm">
                  Acesso Bloqueado - Pagamento em Atraso
                </h3>
              </div>
              
              <AlertDescription className="text-red-700 text-sm space-y-2">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="font-medium">Atraso:</span> {daysOverdue} dias
                  </div>
                  <div>
                    <span className="font-medium">Plano:</span> {overdueStatus.planName}
                  </div>
                  <div>
                    <span className="font-medium">Valor:</span> {formatAmount(overdueStatus.amount)}
                  </div>
                </div>
                
                <div className="bg-red-100 p-2 rounded text-xs">
                  <strong>Serviços bloqueados:</strong> Agendamentos, WhatsApp, Clientes e funcionalidades premium
                </div>
                
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <Button 
                    size="sm"
                    onClick={handlePaymentRedirect}
                    className="bg-red-600 hover:bg-red-700 text-white text-xs"
                  >
                    <CreditCard className="w-3 h-3 mr-1" />
                    Regularizar Agora
                  </Button>
                  
                  <Button 
                    size="sm"
                    variant="outline"
                    onClick={() => navigate('/app/plans')}
                    className="border-red-300 text-red-700 hover:bg-red-50 text-xs"
                  >
                    Ver Detalhes
                  </Button>
                </div>
              </AlertDescription>
            </div>
          </div>
          
          {showDismiss && onDismiss && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onDismiss}
              className="text-red-500 hover:text-red-700 hover:bg-red-100 p-1 h-auto"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </Alert>
    );
  }

  // Alerta de aviso (período de carência)
  return (
    <Alert className="border-orange-400 bg-orange-50 mb-4">
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1">
          <div className="flex-shrink-0">
            <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full">
              <AlertTriangle className="w-4 h-4 text-orange-600" />
            </div>
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-2">
              <h3 className="text-orange-800 font-semibold text-sm">
                Pagamento em Atraso - Ação Necessária
              </h3>
            </div>
            
            <AlertDescription className="text-orange-700 text-sm space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="font-medium">Atraso:</span> {daysOverdue} dias
                </div>
                <div>
                  <span className="font-medium">Vencimento:</span> {formatDate(overdueStatus.nextBillingDate)}
                </div>
                <div>
                  <span className="font-medium">Bloqueio em:</span> {gracePeriodRemaining} dias
                </div>
              </div>
              
              <div className="bg-orange-100 p-2 rounded text-xs">
                <strong>Aviso:</strong> Regularize seu pagamento em até {gracePeriodRemaining} dias para evitar o bloqueio dos serviços.
              </div>
              
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <Button 
                  size="sm"
                  onClick={handlePaymentRedirect}
                  className="bg-orange-600 hover:bg-orange-700 text-white text-xs"
                >
                  <CreditCard className="w-3 h-3 mr-1" />
                  Pagar Agora
                </Button>
                
                <Button 
                  size="sm"
                  variant="outline"
                  onClick={() => navigate('/app/subscription')}
                  className="border-orange-300 text-orange-700 hover:bg-orange-50 text-xs"
                >
                  Ver Cobrança
                </Button>
              </div>
            </AlertDescription>
          </div>
        </div>
        
        {showDismiss && onDismiss && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onDismiss}
            className="text-orange-500 hover:text-orange-700 hover:bg-orange-100 p-1 h-auto"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>
    </Alert>
  );
};

export default GlobalPaymentAlert;