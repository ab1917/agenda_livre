import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle, AlertCircle, CreditCard, QrCode, FileText, Settings } from 'lucide-react';
import { supabase as supabaseClient } from '@/integrations/supabase/client';
import { safeSupabaseCall } from '../../utils/networkUtils';

interface PaymentSettingsSummaryProps {
  professionalId: string;
}

export function PaymentSettingsSummary({ professionalId }: PaymentSettingsSummaryProps) {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeProvider, setActiveProvider] = useState<string | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<{
    creditCard: boolean;
    pix: boolean;
    boleto: boolean;
  }>({
    creditCard: false,
    pix: false,
    boleto: false
  });

  useEffect(() => {
    async function loadPaymentSettings() {
      if (!professionalId) return;
      
      setIsLoading(true);
      
      try {
        // Buscar configurações de pagamento ativas
        const { data: dataArray, error } = await safeSupabaseCall(
          () => supabaseClient
            .from('payment_settings')
            .select('*')
            .eq('professional_id', professionalId)
            .eq('is_active', true)
            .limit(1)
        );
        
        const data = dataArray?.[0] || null;
          
        if (error && error.code !== 'PGRST116' && error.code !== '406') {
          console.error('Erro ao carregar configurações de pagamento:', error);
        }
        
        if (data) {
          setActiveProvider(data.provider);
          setPaymentMethods({
            creditCard: data.accepts_credit_card,
            pix: data.accepts_pix,
            boleto: data.accepts_boleto
          });
        } else {
          setActiveProvider(null);
        }
      } catch (error) {
        console.error('Erro ao carregar configurações de pagamento:', error);
      } finally {
        setIsLoading(false);
      }
    }
    
    loadPaymentSettings();
  }, [professionalId]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Pagamentos</CardTitle>
          <CardDescription>Configurações de pagamento</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ml-2">Carregando...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Pagamentos</span>
          {activeProvider && (
            <Badge variant="outline" className="ml-2">
              {activeProvider === 'pagbank' ? 'PagBank' : 'Mercado Pago'}
            </Badge>
          )}
        </CardTitle>
        <CardDescription>Configurações de pagamento</CardDescription>
      </CardHeader>
      <CardContent>
        {activeProvider ? (
          <div className="space-y-4">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
              <span>Pagamento online configurado</span>
            </div>
            
            <div className="border rounded-md p-3">
              <h4 className="text-sm font-medium mb-2">Métodos de pagamento aceitos:</h4>
              <div className="grid grid-cols-3 gap-2">
                <div className={`flex flex-col items-center justify-center p-2 rounded-md ${paymentMethods.creditCard ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                  <CreditCard className="h-5 w-5 mb-1" />
                  <span className="text-xs">Cartão</span>
                </div>
                <div className={`flex flex-col items-center justify-center p-2 rounded-md ${paymentMethods.pix ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                  <QrCode className="h-5 w-5 mb-1" />
                  <span className="text-xs">PIX</span>
                </div>
                <div className={`flex flex-col items-center justify-center p-2 rounded-md ${paymentMethods.boleto ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                  <FileText className="h-5 w-5 mb-1" />
                  <span className="text-xs">Boleto</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-amber-500 mr-2" />
              <span>Pagamento online não configurado</span>
            </div>
            
            <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-amber-800 text-sm">
              <p>Configure o pagamento online para permitir que seus clientes paguem diretamente pelo agendamento.</p>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full">
          <Link to="/app/payment-settings">
            <Settings className="h-4 w-4 mr-2" />
            {activeProvider ? 'Gerenciar Configurações' : 'Configurar Pagamento'}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}