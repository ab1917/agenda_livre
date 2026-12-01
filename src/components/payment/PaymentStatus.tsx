import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle, AlertCircle, Clock, XCircle, ArrowRight } from 'lucide-react';
import { supabasePublic } from '@/integrations/supabase/publicClient';
import { PaymentStatus as PaymentStatusType } from '@/types/payment.types';
import { toast } from '@/hooks/use-toast';

interface PaymentStatusProps {
  paymentId: string;
  onStatusChange?: (status: PaymentStatusType) => void;
  showDetails?: boolean;
  refreshInterval?: number; // em milissegundos
}

export function PaymentStatus({
  paymentId,
  onStatusChange,
  showDetails = true,
  refreshInterval = 10000 // 10 segundos por padrão
}: PaymentStatusProps) {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [payment, setPayment] = useState<any>(null);
  const [status, setStatus] = useState<PaymentStatusType>('pending');

  // Função para buscar o status do pagamento
  const fetchPaymentStatus = async () => {
    try {
      const { data, error } = await supabasePublic
        .from('payments')
        .select('*')
        .eq('id', paymentId)
        .single();
        
      if (error) {
        throw error;
      }
      
      if (data) {
        setPayment(data);
        setStatus(data.status as PaymentStatusType);
        
        // Notificar mudança de status
        if (onStatusChange && data.status !== status) {
          onStatusChange(data.status as PaymentStatusType);
        }
      }
    } catch (error) {
      console.error('Erro ao buscar status do pagamento:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Buscar status inicial e configurar polling
  useEffect(() => {
    fetchPaymentStatus();
    
    // Configurar polling para atualizar o status
    const interval = setInterval(() => {
      // Só continuar o polling se o status ainda estiver pendente
      if (status === 'pending') {
        fetchPaymentStatus();
      }
    }, refreshInterval);
    
    // Limpar intervalo quando o componente for desmontado
    return () => clearInterval(interval);
  }, [paymentId, status, refreshInterval]);

  // Renderizar com base no status
  const renderStatusContent = () => {
    switch (status) {
      case 'paid':
        return (
          <div className="flex flex-col items-center text-center">
            <div className="bg-green-100 p-3 rounded-full mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-medium text-green-700 mb-2">Pagamento Confirmado</h3>
            <p className="text-gray-600">
              Seu pagamento foi processado com sucesso. O agendamento está confirmado.
            </p>
          </div>
        );
        
      case 'failed':
        return (
          <div className="flex flex-col items-center text-center">
            <div className="bg-red-100 p-3 rounded-full mb-4">
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
            <h3 className="text-lg font-medium text-red-700 mb-2">Pagamento Falhou</h3>
            <p className="text-gray-600">
              Houve um problema ao processar seu pagamento. Por favor, tente novamente ou entre em contato com o profissional.
            </p>
          </div>
        );
        
      case 'cancelled':
        return (
          <div className="flex flex-col items-center text-center">
            <div className="bg-amber-100 p-3 rounded-full mb-4">
              <AlertCircle className="h-8 w-8 text-amber-600" />
            </div>
            <h3 className="text-lg font-medium text-amber-700 mb-2">Pagamento Cancelado</h3>
            <p className="text-gray-600">
              O pagamento foi cancelado. Se desejar, você pode tentar novamente ou entrar em contato com o profissional.
            </p>
          </div>
        );
        
      case 'pending':
      default:
        return (
          <div className="flex flex-col items-center text-center">
            <div className="bg-blue-100 p-3 rounded-full mb-4">
              <Clock className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-lg font-medium text-blue-700 mb-2">Pagamento Pendente</h3>
            <p className="text-gray-600">
              Aguardando a confirmação do seu pagamento. Isso pode levar alguns minutos.
            </p>
            {payment?.payment_method === 'pix' && (
              <p className="text-sm text-blue-600 mt-2">
                Se você já realizou o PIX, aguarde a confirmação automática.
              </p>
            )}
          </div>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-6">
        <Loader2 className="h-6 w-6 animate-spin text-primary mr-2" />
        <span>Verificando status do pagamento...</span>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Status do Pagamento</CardTitle>
        <CardDescription>
          {status === 'pending' ? 'Atualizando automaticamente...' : 'Status final do pagamento'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {renderStatusContent()}
        
        {showDetails && payment && (
          <div className="mt-6 pt-4 border-t">
            <h4 className="text-sm font-medium mb-2">Detalhes do Pagamento</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Método:</span>
                <span className="font-medium">
                  {payment.payment_method === 'credit_card' && 'Cartão de Crédito'}
                  {payment.payment_method === 'pix' && 'PIX'}
                  {payment.payment_method === 'boleto' && 'Boleto'}
                  {payment.payment_method === 'cash' && 'Dinheiro (no local)'}
                  {!payment.payment_method && 'Não especificado'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Valor:</span>
                <span className="font-medium">R$ {payment.amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Data:</span>
                <span className="font-medium">
                  {new Date(payment.created_at).toLocaleDateString('pt-BR')}
                </span>
              </div>
              {payment.payment_link && (
                <div className="pt-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => window.open(payment.payment_link, '_blank')}
                  >
                    Acessar Link de Pagamento
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
      {status === 'pending' && (
        <CardFooter>
          <Button 
            variant="outline" 
            className="w-full"
            onClick={fetchPaymentStatus}
          >
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Atualizar Status
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}