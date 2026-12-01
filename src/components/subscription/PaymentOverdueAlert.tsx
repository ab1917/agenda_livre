import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, CreditCard, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

interface PaymentOverdueAlertProps {
  daysOverdue: number;
  nextBillingDate: string;
  planName: string;
  amount: string;
}

export const PaymentOverdueAlert: React.FC<PaymentOverdueAlertProps> = ({
  daysOverdue,
  nextBillingDate,
  planName,
  amount
}) => {
  const navigate = useNavigate();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <Alert className="border-red-200 bg-red-50 mb-6">
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          <div className="flex items-center justify-center w-10 h-10 bg-red-100 rounded-full">
            <Lock className="w-5 h-5 text-red-600" />
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <AlertTitle className="text-red-800 font-semibold mb-2">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4" />
              <span>Pagamento em Atraso - Serviços Bloqueados</span>
            </div>
          </AlertTitle>
          
          <AlertDescription className="text-red-700 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium">Situação:</p>
                <p>Pagamento vencido há <strong>{daysOverdue} dias</strong></p>
                <p>Data de vencimento: <strong>{formatDate(nextBillingDate)}</strong></p>
              </div>
              
              <div>
                <p className="font-medium">Plano:</p>
                <p>{planName} - {amount}</p>
                <p className="text-xs text-red-600 mt-1">
                  * Juros conforme política do Stripe aplicados
                </p>
              </div>
            </div>
            
            <div className="bg-red-100 p-3 rounded-lg">
              <p className="font-medium text-red-800 mb-2">Serviços Bloqueados:</p>
              <ul className="text-sm text-red-700 space-y-1">
                <li>• Novos agendamentos</li>
                <li>• Envio de mensagens WhatsApp</li>
                <li>• Criação de novos clientes</li>
                <li>• Funcionalidades premium</li>
              </ul>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button 
                onClick={() => navigate('/app/subscription')}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Regularizar Pagamento
              </Button>
              
              <Button 
                variant="outline"
                onClick={() => navigate('/app/plans')}
                className="border-red-300 text-red-700 hover:bg-red-50"
              >
                Ver Detalhes da Cobrança
              </Button>
            </div>
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
};

export default PaymentOverdueAlert;