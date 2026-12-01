import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Crown, Calendar, Users, Briefcase, MessageSquare, RefreshCw, CheckCircle, AlertTriangle } from 'lucide-react';
import { useRealDashboardData } from '@/hooks/useRealDashboardData';

interface RealLimitItemProps {
  title: string;
  real: number;
  total?: number;
  limit: number;
  icon?: React.ReactNode;
  showComparison?: boolean;
}

const RealLimitItem = ({ title, real, total, limit, icon, showComparison = false }: RealLimitItemProps) => {
  const realPercentage = limit > 0 ? Math.min(Math.round((real / limit) * 100), 100) : 0;
  const totalPercentage = total && limit > 0 ? Math.min(Math.round((total / limit) * 100), 100) : 0;
  
  const getColorClass = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 75) return 'bg-yellow-500';
    if (percentage >= 50) return 'bg-blue-500';
    return 'bg-green-500';
  };
  
  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-1">
        <div className="flex items-center">
          {icon && <span className="mr-2">{icon}</span>}
          <span className="text-sm font-medium text-gray-700">{title}</span>
          {showComparison && total && total !== real && (
            <span className="ml-2 text-xs text-gray-500">
              (real: {real}, total: {total})
            </span>
          )}
        </div>
        <span className="text-sm font-medium">
          {real}/{limit === 0 ? '∞' : limit}
        </span>
      </div>
      
      <div className="flex items-center">
        <div className="flex-1 bg-gray-200 rounded-full h-2 relative">
          {/* Barra de dados reais */}
          <div
            className={`h-2 rounded-full ${getColorClass(realPercentage)}`}
            style={{ width: `${realPercentage}%` }}
          />
          
          {/* Barra de dados totais (se diferente) */}
          {showComparison && total && total !== real && (
            <div
              className="absolute top-0 h-2 rounded-full bg-gray-400 opacity-30"
              style={{ width: `${totalPercentage}%` }}
            />
          )}
        </div>
        
        <span className="ml-2 text-xs text-gray-500">{realPercentage}%</span>
      </div>
      
      {showComparison && total && total !== real && (
        <div className="text-xs text-gray-500 mt-1">
          {total - real} dados de teste filtrados
        </div>
      )}
    </div>
  );
};

const RealDataPlanLimitsCard: React.FC = () => {
  const {
    data,
    isLoading,
    error,
    refreshData,
    getCycleProgress,
    getRealAppointmentUsage,
    getRealWhatsAppUsage,
    getRealClientsInfo,
    getRealServicesInfo,
    getDataQuality,
    shouldShowLimitAlert,
    isHighQuality,
    hasData
  } = useRealDashboardData();

  if (isLoading) {
    return (
      <Card className="animate-pulse">
        <CardHeader>
          <CardTitle className="text-lg">Limites do Plano (Dados Reais)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Limites do Plano (Dados Reais)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center">
            <p className="text-red-500">Erro ao carregar limites</p>
            <p className="text-sm text-gray-600 mt-2">{error}</p>
            <button 
              onClick={refreshData}
              className="mt-2 px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              <RefreshCw className="w-3 h-3 mr-1 inline" />
              Tentar novamente
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!hasData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Limites do Plano (Dados Reais)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-gray-500">
            <p>Nenhum dado disponível</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const cycleProgress = getCycleProgress();
  const appointmentUsage = getRealAppointmentUsage();
  const whatsappUsage = getRealWhatsAppUsage();
  const clientsInfo = getRealClientsInfo();
  const servicesInfo = getRealServicesInfo();
  const dataQuality = getDataQuality();

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg">Limites do Plano (Dados Reais)</CardTitle>
        <div className="flex items-center gap-2">
          <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            isHighQuality() ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
          }`}>
            {isHighQuality() ? (
              <CheckCircle className="w-3 h-3 mr-1" />
            ) : (
              <AlertTriangle className="w-3 h-3 mr-1" />
            )}
            {dataQuality?.realDataPercentage.toFixed(0)}% real
          </div>
          <div className="flex items-center bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
            <Crown className="w-3 h-3 mr-1" />
            Plano Atual
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Progresso do Ciclo */}
        {cycleProgress && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-blue-900">Progresso do Ciclo</span>
              <span className="text-sm font-medium text-blue-700">
                {cycleProgress.daysUsed}/{cycleProgress.totalDays} dias
              </span>
            </div>
            <Progress value={cycleProgress.percentage} className="h-2 mb-1" />
            <div className="text-xs text-blue-600">
              {cycleProgress.daysRemaining} dias restantes ({cycleProgress.percentage.toFixed(1)}% concluído)
            </div>
          </div>
        )}

        {/* Qualidade dos Dados */}
        {dataQuality && (
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Qualidade dos Dados</span>
              <span className="text-sm font-medium text-gray-600">
                {dataQuality.realAppointments}/{dataQuality.totalAppointments} reais
              </span>
            </div>
            <div className="text-xs text-gray-600">
              {dataQuality.testDataFiltered} dados de teste filtrados automaticamente
            </div>
          </div>
        )}
        
        <h3 className="text-sm font-medium text-gray-700 mb-2">
          Limites Mensais (Apenas Dados Reais)
          <span className="text-xs text-gray-500 font-normal"> - renovam a cada ciclo</span>
        </h3>
        
        <div className="mb-4">
          {/* Agendamentos Reais */}
          {appointmentUsage && (
            <RealLimitItem 
              title="Agendamentos reais no ciclo" 
              real={appointmentUsage.real}
              total={appointmentUsage.total}
              limit={appointmentUsage.limit}
              icon={<Calendar className="w-4 h-4" />}
              showComparison={appointmentUsage.real !== appointmentUsage.total}
            />
          )}
          
          {/* WhatsApp Real */}
          {whatsappUsage && whatsappUsage.limit > 0 && (
            <RealLimitItem 
              title="Mensagens WhatsApp reais no ciclo" 
              real={whatsappUsage.real}
              total={whatsappUsage.total}
              limit={whatsappUsage.limit}
              icon={<MessageSquare className="w-4 h-4" />}
              showComparison={whatsappUsage.real !== whatsappUsage.total}
            />
          )}
        </div>
        
        <h3 className="text-sm font-medium text-gray-700 mb-2">
          Limites Fixos
          <span className="text-xs text-gray-500 font-normal"> - não renovam</span>
        </h3>
        
        <div className="mb-4">
          {/* Clientes */}
          {clientsInfo && (
            <RealLimitItem 
              title="Clientes" 
              real={clientsInfo.real}
              limit={clientsInfo.limit}
              icon={<Users className="w-4 h-4" />}
            />
          )}
          
          {/* Serviços */}
          {servicesInfo && (
            <RealLimitItem 
              title="Serviços" 
              real={servicesInfo.real}
              limit={servicesInfo.limit}
              icon={<Briefcase className="w-4 h-4" />}
            />
          )}
        </div>

        {/* Alertas de Limite */}
        {(shouldShowLimitAlert('appointments', 80) || shouldShowLimitAlert('whatsapp', 80)) && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <span className="text-sm font-medium text-yellow-800">Atenção!</span>
            </div>
            <p className="text-xs text-yellow-700 mt-1">
              Você está próximo do limite em alguns recursos. Considere fazer upgrade do seu plano.
            </p>
          </div>
        )}
        
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between mb-2 text-sm">
            <span className="text-gray-600">Dias restantes no ciclo:</span>
            <span className="font-medium">
              {cycleProgress?.daysRemaining || 0}
            </span>
          </div>
          
          <div className="text-xs text-gray-500 mb-3">
            Os dados mostrados são apenas reais, excluindo automaticamente dados de teste. 
            Seu ciclo mensal é contado a partir da data de adesão ao plano.
          </div>
          
          <div className="flex gap-2">
            <Link 
              to="/app/plans" 
              className="flex items-center justify-center flex-1 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none"
            >
              Upgrade de Plano <ArrowUpRight className="ml-1 h-4 w-4" />
            </Link>
            
            <button
              onClick={refreshData}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none"
              title="Atualizar dados reais"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RealDataPlanLimitsCard;