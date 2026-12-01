import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Mail, 
  MessageSquare, 
  Phone, 
  CheckCircle, 
  XCircle, 
  Clock, 
  RefreshCw,
  AlertTriangle,
  Info,
  TrendingUp
} from 'lucide-react';
import { usePaymentNotifications } from '@/hooks/usePaymentNotifications';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface PaymentNotificationHistoryProps {
  className?: string;
}

export const PaymentNotificationHistory: React.FC<PaymentNotificationHistoryProps> = ({ 
  className 
}) => {
  const {
    notificationHistory,
    loading,
    error,
    loadNotificationHistory,
    processAutomaticNotifications,
    stats,
    hasNotifications,
    canSendNotification
  } = usePaymentNotifications();

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'email': return <Mail className="h-4 w-4" />;
      case 'sms': return <Phone className="h-4 w-4" />;
      case 'whatsapp': return <MessageSquare className="h-4 w-4" />;
      default: return <Info className="h-4 w-4" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'failed': return <XCircle className="h-4 w-4 text-red-600" />;
      case 'pending': return <Clock className="h-4 w-4 text-yellow-600" />;
      default: return <Info className="h-4 w-4 text-gray-600" />;
    }
  };

  const getTriggerBadge = (trigger: string) => {
    const variants = {
      warning: 'default',
      overdue: 'secondary', 
      blocked: 'destructive'
    } as const;

    const labels = {
      warning: 'Aviso',
      overdue: 'Atraso',
      blocked: 'Bloqueado'
    };

    return (
      <Badge variant={variants[trigger as keyof typeof variants] || 'default'}>
        {labels[trigger as keyof typeof labels] || trigger}
      </Badge>
    );
  };

  const handleRefresh = async () => {
    await loadNotificationHistory();
  };

  const handleProcessNotifications = async () => {
    await processAutomaticNotifications();
  };

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 animate-spin" />
            Carregando Notificações...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-600">
            <XCircle className="h-5 w-5" />
            Erro ao Carregar Notificações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {error}
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleRefresh}
                className="ml-2"
              >
                Tentar Novamente
              </Button>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Histórico de Notificações
            </CardTitle>
            <CardDescription>
              Notificações automáticas sobre pagamentos em atraso
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              disabled={loading}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleProcessNotifications}
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Processar
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {!hasNotifications ? (
          <div className="text-center py-8">
            <Mail className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Nenhuma notificação enviada ainda</p>
            <p className="text-sm text-gray-400 mt-2">
              Notificações serão enviadas automaticamente em caso de atraso
            </p>
          </div>
        ) : (
          <Tabs defaultValue="history" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="history">Histórico</TabsTrigger>
              <TabsTrigger value="stats">Estatísticas</TabsTrigger>
            </TabsList>

            <TabsContent value="history" className="space-y-4">
              <div className="space-y-3">
                {notificationHistory.map((notification) => (
                  <div 
                    key={notification.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      {getTypeIcon(notification.type)}
                      <div>
                        <div className="flex items-center gap-2">
                          {getTriggerBadge(notification.trigger)}
                          {getStatusIcon(notification.status)}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {notification.sent_at 
                            ? formatDistanceToNow(new Date(notification.sent_at), { 
                                addSuffix: true, 
                                locale: ptBR 
                              })
                            : 'Não enviado'
                          }
                        </p>
                        {notification.error_message && (
                          <p className="text-xs text-red-600 mt-1">
                            {notification.error_message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="stats" className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 border rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
                  <div className="text-sm text-gray-600">Total</div>
                </div>
                <div className="text-center p-3 border rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{stats.sent}</div>
                  <div className="text-sm text-gray-600">Enviadas</div>
                </div>
                <div className="text-center p-3 border rounded-lg">
                  <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
                  <div className="text-sm text-gray-600">Falharam</div>
                </div>
                <div className="text-center p-3 border rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {stats.successRate.toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-600">Taxa de Sucesso</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border rounded-lg p-4">
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Por Tipo
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Email
                      </span>
                      <span className="font-medium">{stats.byType.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        SMS
                      </span>
                      <span className="font-medium">{stats.byType.sms}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4" />
                        WhatsApp
                      </span>
                      <span className="font-medium">{stats.byType.whatsapp}</span>
                    </div>
                  </div>
                </div>

                <div className="border rounded-lg p-4">
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Por Gatilho
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Avisos</span>
                      <span className="font-medium">{stats.byTrigger.warning}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Atrasos</span>
                      <span className="font-medium">{stats.byTrigger.overdue}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Bloqueios</span>
                      <span className="font-medium">{stats.byTrigger.blocked}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status de Cooldown */}
              <div className="border rounded-lg p-4">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Status de Envio
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span>Aviso</span>
                    <Badge variant={canSendNotification('warning') ? 'default' : 'secondary'}>
                      {canSendNotification('warning') ? 'Disponível' : 'Cooldown 24h'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Atraso</span>
                    <Badge variant={canSendNotification('overdue') ? 'default' : 'secondary'}>
                      {canSendNotification('overdue') ? 'Disponível' : 'Cooldown 24h'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Bloqueio</span>
                    <Badge variant={canSendNotification('blocked') ? 'default' : 'secondary'}>
                      {canSendNotification('blocked') ? 'Disponível' : 'Cooldown 24h'}
                    </Badge>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
};