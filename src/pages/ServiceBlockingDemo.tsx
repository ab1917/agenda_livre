import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import ServiceBlockAlert, { useServiceBlockStatus } from '@/components/ServiceBlockAlert';
import { useAuth } from '@/contexts/AuthContext';
import { 
  canCreateAppointment, 
  canProcessPayment, 
  canSendWhatsAppMessage,
  checkServiceAccess 
} from '@/middleware/serviceBlockingMiddleware';
import { Calendar, CreditCard, MessageSquare, Shield, AlertTriangle, CheckCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const ServiceBlockingDemo: React.FC = () => {
  const { user } = useAuth();
  const [testResults, setTestResults] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);
  
  // Usar o hook para monitorar status em tempo real
  const appointmentStatus = useServiceBlockStatus('appointment');
  const paymentStatus = useServiceBlockStatus('payment');
  const whatsappStatus = useServiceBlockStatus('whatsapp');

  const runServiceTests = async () => {
    if (!user?.id) {
      toast({
        title: 'Erro',
        description: 'Usuário não autenticado',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const results = {
        appointment: {
          allowed: await canCreateAppointment(user.id),
          details: await checkServiceAccess(user.id, 'appointment')
        },
        payment: {
          allowed: await canProcessPayment(user.id),
          details: await checkServiceAccess(user.id, 'payment')
        },
        whatsapp: {
          allowed: await canSendWhatsAppMessage(user.id),
          details: await checkServiceAccess(user.id, 'whatsapp')
        }
      };
      
      setTestResults(results);
      
      toast({
        title: 'Testes concluídos',
        description: 'Verificação de permissões realizada com sucesso',
      });
    } catch (error) {
      console.error('Erro nos testes:', error);
      toast({
        title: 'Erro nos testes',
        description: 'Falha ao verificar permissões',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const simulateBlockedAction = async (serviceType: 'appointment' | 'payment' | 'whatsapp') => {
    if (!user?.id) return;
    
    let allowed = false;
    
    switch (serviceType) {
      case 'appointment':
        allowed = await canCreateAppointment(user.id);
        break;
      case 'payment':
        allowed = await canProcessPayment(user.id);
        break;
      case 'whatsapp':
        allowed = await canSendWhatsAppMessage(user.id);
        break;
    }
    
    if (allowed) {
      toast({
        title: 'Ação permitida',
        description: `Você pode usar o serviço de ${serviceType}`,
      });
    } else {
      // O toast de bloqueio já é mostrado automaticamente pelas funções
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">
          Sistema de Bloqueio de Serviços
        </h1>
        <p className="text-gray-600">
          Demonstração do sistema que bloqueia serviços após 5 dias de atraso no pagamento
        </p>
      </div>

      {/* Status Geral */}
      <ServiceBlockAlert showDetails={true} className="mb-6" />

      {/* Cards de Status por Serviço */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Agendamentos */}
        <Card className={appointmentStatus.isBlocked ? 'border-red-200' : 'border-green-200'}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Calendar className="h-5 w-5" />
                <CardTitle className="text-lg">Agendamentos</CardTitle>
              </div>
              <Badge variant={appointmentStatus.isBlocked ? 'destructive' : 'default'}>
                {appointmentStatus.isBlocked ? 'Bloqueado' : 'Liberado'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="mb-4">
              {appointmentStatus.isBlocked 
                ? 'Criação de agendamentos bloqueada por atraso no pagamento'
                : 'Você pode criar agendamentos normalmente'
              }
            </CardDescription>
            <Button 
              onClick={() => simulateBlockedAction('appointment')}
              variant={appointmentStatus.isBlocked ? 'destructive' : 'default'}
              className="w-full"
            >
              {appointmentStatus.isBlocked ? (
                <><AlertTriangle className="h-4 w-4 mr-2" />Tentar Agendar</>
              ) : (
                <><CheckCircle className="h-4 w-4 mr-2" />Criar Agendamento</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Pagamentos */}
        <Card className={paymentStatus.isBlocked ? 'border-red-200' : 'border-green-200'}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CreditCard className="h-5 w-5" />
                <CardTitle className="text-lg">Pagamentos</CardTitle>
              </div>
              <Badge variant={paymentStatus.isBlocked ? 'destructive' : 'default'}>
                {paymentStatus.isBlocked ? 'Bloqueado' : 'Liberado'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="mb-4">
              {paymentStatus.isBlocked 
                ? 'Processamento de pagamentos bloqueado por atraso'
                : 'Você pode processar pagamentos normalmente'
              }
            </CardDescription>
            <Button 
              onClick={() => simulateBlockedAction('payment')}
              variant={paymentStatus.isBlocked ? 'destructive' : 'default'}
              className="w-full"
            >
              {paymentStatus.isBlocked ? (
                <><AlertTriangle className="h-4 w-4 mr-2" />Tentar Pagar</>
              ) : (
                <><CheckCircle className="h-4 w-4 mr-2" />Processar Pagamento</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* WhatsApp */}
        <Card className={whatsappStatus.isBlocked ? 'border-red-200' : 'border-green-200'}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <MessageSquare className="h-5 w-5" />
                <CardTitle className="text-lg">WhatsApp</CardTitle>
              </div>
              <Badge variant={whatsappStatus.isBlocked ? 'destructive' : 'default'}>
                {whatsappStatus.isBlocked ? 'Bloqueado' : 'Liberado'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="mb-4">
              {whatsappStatus.isBlocked 
                ? 'Envio de mensagens WhatsApp bloqueado por atraso'
                : 'Você pode enviar mensagens WhatsApp normalmente'
              }
            </CardDescription>
            <Button 
              onClick={() => simulateBlockedAction('whatsapp')}
              variant={whatsappStatus.isBlocked ? 'destructive' : 'default'}
              className="w-full"
            >
              {whatsappStatus.isBlocked ? (
                <><AlertTriangle className="h-4 w-4 mr-2" />Tentar Enviar</>
              ) : (
                <><CheckCircle className="h-4 w-4 mr-2" />Enviar WhatsApp</>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Separator />

      {/* Painel de Testes */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <CardTitle>Painel de Testes</CardTitle>
          </div>
          <CardDescription>
            Execute testes para verificar as permissões de acesso aos serviços
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Button 
              onClick={runServiceTests}
              disabled={loading || !user}
              className="w-full"
            >
              {loading ? 'Executando testes...' : 'Executar Testes de Permissão'}
            </Button>
            
            {testResults && (
              <div className="mt-4 space-y-3">
                <h4 className="font-semibold text-gray-900">Resultados dos Testes:</h4>
                
                {Object.entries(testResults).map(([service, result]: [string, any]) => (
                  <div key={service} className="bg-gray-50 p-3 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium capitalize">{service}</span>
                      <Badge variant={result.allowed ? 'default' : 'destructive'}>
                        {result.allowed ? 'Permitido' : 'Bloqueado'}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{result.details?.message}</p>
                    {result.details?.days_overdue > 0 && (
                      <p className="text-sm text-orange-600 mt-1">
                        Dias em atraso: {result.details.days_overdue}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Informações do Sistema */}
      <Card>
        <CardHeader>
          <CardTitle>Como Funciona o Sistema de Bloqueio</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-gray-600">
            <div className="flex items-start space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
              <p>
                <strong>Monitoramento Automático:</strong> O sistema verifica automaticamente o status das assinaturas e identifica atrasos no pagamento.
              </p>
            </div>
            <div className="flex items-start space-x-2">
              <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0"></div>
              <p>
                <strong>Período de Carência:</strong> Usuários têm 5 dias após o vencimento antes dos serviços serem bloqueados.
              </p>
            </div>
            <div className="flex items-start space-x-2">
              <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
              <p>
                <strong>Bloqueio Automático:</strong> Após 5 dias de atraso, agendamentos, pagamentos e mensagens WhatsApp são automaticamente bloqueados.
              </p>
            </div>
            <div className="flex items-start space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
              <p>
                <strong>Desbloqueio Automático:</strong> Assim que o pagamento é regularizado, todos os serviços são automaticamente liberados.
              </p>
            </div>
            <div className="flex items-start space-x-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
              <p>
                <strong>Auditoria Completa:</strong> Todas as tentativas de acesso bloqueadas são registradas para auditoria e análise.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ServiceBlockingDemo;