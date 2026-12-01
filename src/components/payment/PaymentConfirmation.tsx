import React from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Calendar, Clock, CreditCard, Home, Download, Share2 } from 'lucide-react';
import { PaymentStatus } from './PaymentStatus';

interface PaymentConfirmationProps {
  appointmentId?: string;
  paymentId?: string;
  serviceName: string;
  servicePrice: number;
  date: string;
  time: string;
  paymentMethod?: 'online' | 'cash' | null;
  paymentLink?: string;
  confirmationCode?: string;
  onClose?: () => void;
}

export function PaymentConfirmation({
  appointmentId,
  paymentId,
  serviceName,
  servicePrice,
  date,
  time,
  paymentMethod,
  paymentLink,
  confirmationCode,
  onClose
}: PaymentConfirmationProps) {
  // Função para compartilhar o agendamento
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Agendamento Confirmado',
        text: `Agendamento confirmado para ${serviceName} em ${date} às ${time}.`,
        url: window.location.href
      }).catch(err => console.error('Erro ao compartilhar:', err));
    } else {
      // Fallback para navegadores que não suportam a API Web Share
      const text = `Agendamento confirmado para ${serviceName} em ${date} às ${time}.`;
      navigator.clipboard.writeText(text);
      alert('Texto copiado para a área de transferência!');
    }
  };

  // Função para adicionar ao calendário
  const handleAddToCalendar = () => {
    // Criar data do evento
    const eventDate = new Date(date.split('/').reverse().join('-') + 'T' + time);
    const endDate = new Date(eventDate.getTime() + 60 * 60 * 1000); // Adicionar 1 hora
    
    // Formatar datas para o formato do Google Calendar
    const startDateStr = eventDate.toISOString().replace(/-|:|\.\d+/g, '');
    const endDateStr = endDate.toISOString().replace(/-|:|\.\d+/g, '');
    
    // Criar URL do Google Calendar
    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(serviceName)}&dates=${startDateStr}/${endDateStr}&details=${encodeURIComponent(`Agendamento confirmado. Código: ${confirmationCode || 'N/A'}`)}&location=`;
    
    // Abrir em nova aba
    window.open(googleCalendarUrl, '_blank');
  };

  return (
    <Card className="shadow-lg">
      <CardHeader className="text-center border-b bg-green-50">
        <div className="mx-auto bg-green-100 p-3 rounded-full mb-2">
          <CheckCircle className="h-8 w-8 text-green-600" />
        </div>
        <CardTitle className="text-xl sm:text-2xl text-green-700">Agendamento Confirmado!</CardTitle>
        <CardDescription>
          {confirmationCode && (
            <span className="font-medium">Código: {confirmationCode}</span>
          )}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="pt-6 space-y-6">
        <div className="space-y-4">
          <div className="flex items-start">
            <Calendar className="h-5 w-5 text-gray-500 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium">Detalhes do Agendamento</h3>
              <p className="text-gray-600">{serviceName}</p>
              <div className="flex items-center mt-1">
                <span className="text-sm text-gray-500 mr-2">{date}</span>
                <Clock className="h-3 w-3 text-gray-400 mr-1" />
                <span className="text-sm text-gray-500">{time}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-start">
            {paymentMethod === 'cash' ? (
              <Home className="h-5 w-5 text-gray-500 mr-3 flex-shrink-0 mt-0.5" />
            ) : (
              <CreditCard className="h-5 w-5 text-gray-500 mr-3 flex-shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="font-medium">Pagamento</h3>
              <p className="text-gray-600">
                {paymentMethod === 'cash' ? 'Pagamento no local' : 'Pagamento online'}
              </p>
              <p className="text-sm text-gray-500">
                Valor: <span className="font-medium">R$ {servicePrice.toFixed(2)}</span>
              </p>
            </div>
          </div>
        </div>
        
        {paymentId && (
          <div className="pt-4 border-t">
            <PaymentStatus 
              paymentId={paymentId} 
              showDetails={false}
              refreshInterval={15000}
            />
          </div>
        )}
        
        <div className="grid grid-cols-2 gap-3 pt-4">
          <Button 
            variant="outline" 
            size="sm"
            className="flex items-center justify-center"
            onClick={handleAddToCalendar}
          >
            <Calendar className="h-4 w-4 mr-2" />
            Adicionar ao Calendário
          </Button>
          
          <Button 
            variant="outline" 
            size="sm"
            className="flex items-center justify-center"
            onClick={handleShare}
          >
            <Share2 className="h-4 w-4 mr-2" />
            Compartilhar
          </Button>
        </div>
      </CardContent>
      
      <CardFooter className="flex justify-between border-t pt-4">
        {paymentLink && paymentMethod !== 'cash' && (
          <Button 
            variant="outline"
            onClick={() => window.open(paymentLink, '_blank')}
            className="flex-1 mr-2"
          >
            <CreditCard className="h-4 w-4 mr-2" />
            Acessar Pagamento
          </Button>
        )}
        
        <Button 
          onClick={onClose || (() => window.location.href = '/')}
          className="flex-1"
        >
          Concluir
        </Button>
      </CardFooter>
    </Card>
  );
}