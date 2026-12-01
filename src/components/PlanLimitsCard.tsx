import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Calendar, 
  MessageSquare, 
  Users, 
  Briefcase,
  RefreshCw,
  Clock,
  AlertTriangle
} from 'lucide-react';
import { useUnifiedDashboard } from '@/hooks/useUnifiedDashboard';

interface LimitItemProps {
  title: string;
  used: number;
  limit: number;
  icon?: React.ReactNode;
  getUsageColor: (percentage: number) => string;
}

const LimitItem = ({ title, used, limit, icon, getUsageColor }: LimitItemProps) => {
  const percentage = limit > 0 ? Math.min(Math.round((used / limit) * 100), 100) : 0;
  const color = getUsageColor(percentage);
  
  const getProgressColor = () => {
    switch (color) {
      case 'red': return 'bg-red-500';
      case 'yellow': return 'bg-yellow-500';
      case 'blue': return 'bg-blue-500';
      default: return 'bg-green-500';
    }
  };

  const getTextColor = () => {
    switch (color) {
      case 'red': return 'text-red-600';
      case 'yellow': return 'text-yellow-600';
      case 'blue': return 'text-blue-600';
      default: return 'text-green-600';
    }
  };
  
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {icon}
          <span className="text-sm font-medium text-gray-700">{title}</span>
        </div>
        <div className="text-right">
          <div className="text-sm font-semibold text-gray-900">
            {used}/{limit}
          </div>
          <div className={`text-xs ${getTextColor()}`}>
            {percentage}%
          </div>
        </div>
      </div>
      <Progress 
        value={percentage} 
        className="h-2"
      />
    </div>
  );
};

const PlanLimitsCard: React.FC = () => {
  // Usar hook unificado como fonte única da verdade
  const {
    data,
    isLoading,
    error,
    refreshData,
    getAppointmentMetrics,
    getWhatsAppMetrics,
    getClientMetrics,
    getServiceMetrics,
    getBillingCycle,
    getUsageColor
  } = useUnifiedDashboard();

  // Obter métricas específicas do hook unificado
  const appointmentMetrics = getAppointmentMetrics();
  const whatsappMetrics = getWhatsAppMetrics();
  const clientMetrics = getClientMetrics();
  const serviceMetrics = getServiceMetrics();
  const billingCycle = getBillingCycle();

  // Mostrar loading apenas se não houver dados E estiver carregando
  if (isLoading && !data) {
    return (
      <Card className="animate-pulse">
        <CardHeader>
          <CardTitle className="text-lg">Limites do Plano</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
        </CardContent>
      </Card>
    );
  }

  // Mostrar erro apenas se não houver dados E houver erro
  if (error && !data) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span className="text-red-800">Erro ao carregar limites do plano</span>
            </div>
            <Button 
              onClick={refreshData}
              size="sm"
              variant="outline"
              className="border-red-300 text-red-700 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Tentar novamente
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Se não tem dados mas também não está carregando nem tem erro, mostrar skeleton
  if (!data) {
    return (
      <Card className="animate-pulse">
        <CardHeader>
          <CardTitle className="text-lg">Limites do Plano</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">
            Limites do Plano
          </CardTitle>
          <Badge 
            variant="outline" 
            className="bg-blue-50 text-blue-700 border-blue-200"
          >
            {data.subscription.planName}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Progresso do Ciclo - Dados unificados */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-700">Progresso do Ciclo</span>
            </div>
            <span className="text-sm text-gray-600">
              {billingCycle ? 
                `${billingCycle.daysUsed}/${billingCycle.totalDays} dias` 
                : 'Carregando...'
              }
            </span>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">{billingCycle?.daysRemaining || 0} dias restantes</span>
              <span className="font-medium text-gray-900">
                {billingCycle?.progressPercentage || 0}% concluído
              </span>
            </div>
            
            <Progress 
              value={billingCycle?.progressPercentage || 0} 
              className="h-2"
            />
            
            <div className="text-xs text-gray-500">
              Dias restantes no ciclo: <strong>{billingCycle?.daysRemaining || 0}</strong><br/>
              Seu ciclo mensal é contado a partir da data de adesão ao plano. Os limites mensais são renovados automaticamente no início de cada ciclo.
            </div>
          </div>
        </div>

        {/* Limites Mensais - Dados unificados */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 text-sm mb-3">
            Limites Mensais
            <span className="text-xs text-gray-500 ml-1">(renovam a cada ciclo)</span>
          </h4>
          
          {/* Agendamentos */}
          <LimitItem 
            title="Agendamentos no ciclo" 
            used={appointmentMetrics?.used || 0}
            limit={appointmentMetrics?.limit || 0}
            icon={<Calendar className="h-4 w-4 text-green-600" />}
            getUsageColor={getUsageColor}
          />
          
          {/* WhatsApp */}
          <LimitItem 
            title="Mensagens WhatsApp no ciclo" 
            used={whatsappMetrics?.used || 0}
            limit={whatsappMetrics?.limit || 0}
            icon={<MessageSquare className="h-4 w-4 text-blue-600" />}
            getUsageColor={getUsageColor}
          />
        </div>

        {/* Limites Fixos - Dados unificados */}
        <div className="space-y-4 pt-4 border-t border-gray-200">
          <h4 className="font-medium text-gray-900 text-sm mb-3">
            Limites Fixos
            <span className="text-xs text-gray-500 ml-1">(não renovam)</span>
          </h4>
          
          {/* Clientes */}
          <LimitItem 
            title="Clientes" 
            used={clientMetrics?.total || 0}
            limit={clientMetrics?.limit || 0}
            icon={<Users className="h-4 w-4 text-purple-600" />}
            getUsageColor={getUsageColor}
          />
          
          {/* Serviços */}
          <LimitItem 
            title="Serviços" 
            used={serviceMetrics?.total || 0}
            limit={serviceMetrics?.limit || 0}
            icon={<Briefcase className="h-4 w-4 text-orange-600" />}
            getUsageColor={getUsageColor}
          />
        </div>

        {/* Botão de atualização - Hook unificado */}
        <div className="pt-4 border-t border-gray-200">
          <Button 
            onClick={refreshData}
            variant="outline"
            size="sm"
            className="w-full text-gray-600 hover:text-gray-800"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar limites
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default PlanLimitsCard;