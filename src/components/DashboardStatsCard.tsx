import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Calendar, 
  MessageSquare, 
  Users, 
  Briefcase, 
  TrendingUp, 
  RefreshCw,
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { useUnifiedDashboard } from '@/hooks/useUnifiedDashboard';

// Interface removida - agora usamos dados unificados

interface StatCardProps {
  title: string;
  used: number;
  limit: number;
  percentage: number;
  icon: React.ReactNode;
  color: 'green' | 'blue' | 'purple' | 'orange';
  showProgress?: boolean;
  subtitle?: string;
}

const StatCard: React.FC<StatCardProps> = ({ 
  title, 
  used, 
  limit, 
  percentage, 
  icon, 
  color,
  showProgress = true,
  subtitle
}) => {
  const colorClasses = {
    green: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      icon: 'text-green-600',
      text: 'text-green-800',
      progress: 'bg-green-500'
    },
    blue: {
      bg: 'bg-blue-50',
      border: 'border-blue-200', 
      icon: 'text-blue-600',
      text: 'text-blue-800',
      progress: 'bg-blue-500'
    },
    purple: {
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      icon: 'text-purple-600', 
      text: 'text-purple-800',
      progress: 'bg-purple-500'
    },
    orange: {
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      icon: 'text-orange-600',
      text: 'text-orange-800', 
      progress: 'bg-orange-500'
    }
  };

  const classes = colorClasses[color];
  const isNearLimit = percentage > 80;
  const isOverLimit = percentage > 100;

  return (
    <Card className={`${classes.bg} ${classes.border} transition-all hover:shadow-md`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-full bg-white ${classes.icon}`}>
              {icon}
            </div>
            <div>
              <h3 className={`font-semibold text-sm ${classes.text}`}>{title}</h3>
              {subtitle && (
                <p className="text-xs text-gray-500">{subtitle}</p>
              )}
            </div>
          </div>
          
          {isOverLimit && (
            <Badge variant="destructive" className="text-xs">
              Limite excedido
            </Badge>
          )}
          
          {isNearLimit && !isOverLimit && (
            <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-800">
              Próximo ao limite
            </Badge>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-2xl font-bold text-gray-900">
              {used.toLocaleString()}
            </span>
            <span className="text-sm text-gray-500">
              de {limit === 0 ? '∞' : limit.toLocaleString()}
            </span>
          </div>

          {showProgress && limit > 0 && (
            <div className="space-y-1">
              <Progress 
                value={Math.min(percentage, 100)} 
                className="h-2"
              />
              <div className="flex justify-between text-xs text-gray-500">
                <span>{percentage.toFixed(1)}% usado</span>
                {limit > 0 && (
                  <span>{(limit - used).toLocaleString()} restante</span>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const DashboardStatsCard: React.FC = () => {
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
    formatDate
  } = useUnifiedDashboard();

  // Obter métricas específicas do hook unificado
  const appointmentMetrics = getAppointmentMetrics();
  const whatsappMetrics = getWhatsAppMetrics();
  const clientMetrics = getClientMetrics();
  const serviceMetrics = getServiceMetrics();
  const billingCycle = getBillingCycle();

  // Mostrar loading apenas se não houver dados E estiver carregando
  // Se já tem dados, mostrar os dados mesmo durante refresh
  if (isLoading && !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="h-20 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Mostrar erro apenas se não houver dados E houver erro
  // Se já tem dados, mostrar os dados mesmo com erro (dados em cache)
  if (error && !data) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span className="text-red-800">Erro ao carregar estatísticas</span>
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

  // Se não tem dados mas também não está carregando nem tem erro,
  // mostrar skeleton (estado transitório)
  if (!data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="h-20 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Informações do período - Dados unificados */}
      <Card className={`${billingCycle?.isActive ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-full ${billingCycle?.isActive ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h3 className={`font-semibold ${billingCycle?.isActive ? 'text-green-800' : 'text-orange-800'}`}>
                  Ciclo de Cobrança
                </h3>
                <p className="text-sm text-gray-600">
                  {billingCycle ? `${formatDate(billingCycle.start)} - ${formatDate(billingCycle.end)}` : 'Carregando...'}
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <div className={`text-lg font-bold ${billingCycle?.isActive ? 'text-green-800' : 'text-orange-800'}`}>
                {billingCycle?.daysRemaining || 0} dias
              </div>
              <div className="text-sm text-gray-500">
                {billingCycle?.isActive ? 'restantes' : 'vencido'}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards de estatísticas - Dados unificados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Agendamentos"
          used={appointmentMetrics?.used || 0}
          limit={appointmentMetrics?.limit || 0}
          percentage={appointmentMetrics?.percentage || 0}
          icon={<Calendar className="h-5 w-5" />}
          color="green"
          subtitle="no ciclo atual"
        />

        <StatCard
          title="WhatsApp"
          used={whatsappMetrics?.used || 0}
          limit={whatsappMetrics?.limit || 0}
          percentage={whatsappMetrics?.percentage || 0}
          icon={<MessageSquare className="h-5 w-5" />}
          color="blue"
          subtitle="mensagens enviadas"
        />

        <StatCard
          title="Clientes"
          used={clientMetrics?.total || 0}
          limit={clientMetrics?.limit || 0}
          percentage={clientMetrics?.percentage || 0}
          icon={<Users className="h-5 w-5" />}
          color="purple"
          subtitle="cadastrados"
        />

        <StatCard
          title="Serviços"
          used={serviceMetrics?.total || 0}
          limit={serviceMetrics?.limit || 0}
          percentage={serviceMetrics?.percentage || 0}
          icon={<Briefcase className="h-5 w-5" />}
          color="orange"
          subtitle="disponíveis"
        />
      </div>

      {/* Botão de atualização - Hook unificado */}
      <div className="flex justify-center">
        <Button 
          onClick={refreshData}
          variant="outline"
          size="sm"
          className="text-gray-600 hover:text-gray-800"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Atualizar estatísticas
        </Button>
      </div>
    </div>
  );
};

export default DashboardStatsCard;