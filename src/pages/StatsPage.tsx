import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BarChart3, Users, Calendar, DollarSign, TrendingUp, Download, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useProfessional } from '@/hooks/useProfessional';
import ProtectedFeature from '@/components/ProtectedFeature';

interface StatsData {
  totalAppointments: number;
  totalClients: number;
  monthlyRevenue: number;
  completedAppointments: number;
  pendingAppointments: number;
  canceledAppointments: number;
}

export const StatsPage: React.FC = () => {
  const { user } = useAuth();
  const { professional } = useProfessional();
  const [stats, setStats] = useState<StatsData>({
    totalAppointments: 0,
    totalClients: 0,
    monthlyRevenue: 0,
    completedAppointments: 0,
    pendingAppointments: 0,
    canceledAppointments: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  // Verificar plano do usuário
  const userPlan = (professional?.plan || 'free').toLowerCase();
  const PLAN_HIERARCHY = {
    free: 0,
    start: 1,
    pro: 2,
    pro_plus: 2,
    super_plus: 3
  };
  
  const canViewBasicReports = PLAN_HIERARCHY[userPlan as keyof typeof PLAN_HIERARCHY] >= PLAN_HIERARCHY.start;
  const canViewAdvancedReports = PLAN_HIERARCHY[userPlan as keyof typeof PLAN_HIERARCHY] >= PLAN_HIERARCHY.pro;
  const canExportData = PLAN_HIERARCHY[userPlan as keyof typeof PLAN_HIERARCHY] >= PLAN_HIERARCHY.pro;

  useEffect(() => {
    const fetchStats = async () => {
      if (!user?.id) return;

      try {
        setIsLoading(true);

        // Buscar professional_id do usuário
        const { data: professionalData, error: profError } = await supabase
          .from('professionals')
          .select('id')
          .eq('user_id', user.id)
          .single();

        if (profError || !professionalData) {
          console.error('Erro ao buscar profissional:', profError);
          return;
        }

        // Buscar estatísticas de agendamentos com campos específicos
        const { data: appointments, error: appointmentsError } = await supabase
          .from('appointments')
          .select('id, status, total_price, final_price, payment_status, created_at, client_name, client_email')
          .eq('professional_id', professionalData.id);

        if (appointmentsError) {
          console.error('Erro ao buscar agendamentos:', appointmentsError);
          throw appointmentsError;
        }

        // Contar clientes únicos baseado nos agendamentos
        const uniqueClients = new Set();
        appointments?.forEach(apt => {
          if (apt.client_email) {
            uniqueClients.add(apt.client_email);
          } else {
            uniqueClients.add(apt.client_name + '_' + apt.id); // Fallback para clientes sem email
          }
        });

        // Calcular estatísticas
        const totalAppointments = appointments?.length || 0;
        const totalClients = uniqueClients.size;
        const completedAppointments = appointments?.filter(apt => 
          apt.status === 'completed' || apt.status === 'confirmed'
        ).length || 0;
        const pendingAppointments = appointments?.filter(apt => 
          apt.status === 'pending' || apt.status === 'scheduled'
        ).length || 0;
        const canceledAppointments = appointments?.filter(apt => 
          apt.status === 'canceled' || apt.status === 'cancelled'
        ).length || 0;

        // Calcular receita baseada nos agendamentos pagos/concluídos
        const monthlyRevenue = appointments?.reduce((sum, apt) => {
          if (apt.status === 'completed' || apt.status === 'confirmed' || apt.payment_status === 'paid') {
            // Priorizar final_price (com desconto), depois total_price
            const price = apt.final_price || apt.total_price || 0;
            return sum + price;
          }
          return sum;
        }, 0) || 0;

        setStats({
          totalAppointments,
          totalClients,
          monthlyRevenue,
          completedAppointments,
          pendingAppointments,
          canceledAppointments
        });
      } catch (error) {
        console.error('Erro ao carregar estatísticas:', error);
        // Manter valores zerados em caso de erro
        setStats({
          totalAppointments: 0,
          totalClients: 0,
          monthlyRevenue: 0,
          completedAppointments: 0,
          pendingAppointments: 0,
          canceledAppointments: 0
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [user?.id]);

  // Função para exportar dados (apenas PRO+)
  const handleExportData = () => {
    if (!canExportData) return;
    
    // Gerar CSV
    const headers = ['Métrica', 'Valor'];
    const rows = [
      ['Total de Agendamentos', stats.totalAppointments.toString()],
      ['Total de Clientes', stats.totalClients.toString()],
      ['Receita Total', `R$ ${stats.monthlyRevenue.toFixed(2)}`],
      ['Agendamentos Concluídos', stats.completedAppointments.toString()],
      ['Agendamentos Pendentes', stats.pendingAppointments.toString()],
      ['Agendamentos Cancelados', stats.canceledAppointments.toString()],
      ['Taxa de Conclusão', `${stats.totalAppointments > 0 ? Math.round((stats.completedAppointments / stats.totalAppointments) * 100) : 0}%`],
      ['Agendamentos por Cliente', stats.totalClients > 0 ? (stats.totalAppointments / stats.totalClients).toFixed(1) : '0'],
      ['Receita por Agendamento', `R$ ${stats.completedAppointments > 0 ? (stats.monthlyRevenue / stats.completedAppointments).toFixed(2) : '0.00'}`],
      ['Receita por Cliente', `R$ ${stats.totalClients > 0 ? (stats.monthlyRevenue / stats.totalClients).toFixed(2) : '0.00'}`]
    ];
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    // Download do arquivo
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Se não tem acesso a relatórios básicos, mostrar bloqueio
  if (!canViewBasicReports) {
    return (
      <ProtectedFeature 
        feature="Relatórios" 
        requiredPlan="start"
      >
        {/* Nunca será renderizado pois não tem acesso */}
        <div />
      </ProtectedFeature>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Carregando estatísticas...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="h-8 w-8" />
            Relatórios {canViewAdvancedReports ? 'Avançados' : 'Básicos'}
          </h1>
          <p className="text-muted-foreground mt-2">
            Acompanhe o desempenho do seu negócio
          </p>
        </div>
        
        {canExportData && (
          <Button onClick={handleExportData} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Exportar Dados
          </Button>
        )}
      </div>

      {/* Métricas Básicas - Disponível para START+ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Agendamentos</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAppointments}</div>
            <p className="text-xs text-muted-foreground">
              Todos os agendamentos registrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Clientes</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalClients}</div>
            <p className="text-xs text-muted-foreground">
              Clientes cadastrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {stats.monthlyRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">
              Receita de agendamentos pagos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Conclusão</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.totalAppointments > 0 
                ? Math.round((stats.completedAppointments / stats.totalAppointments) * 100)
                : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              Agendamentos concluídos
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Relatórios Avançados - Disponível apenas para PRO+ */}
      {canViewAdvancedReports ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Status dos Agendamentos</CardTitle>
              <CardDescription>
                Distribuição dos agendamentos por status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Concluídos</span>
                  <span className="text-sm text-green-600 font-bold">{stats.completedAppointments}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Pendentes</span>
                  <span className="text-sm text-yellow-600 font-bold">{stats.pendingAppointments}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Cancelados</span>
                  <span className="text-sm text-red-600 font-bold">{stats.canceledAppointments}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Análise Detalhada</CardTitle>
              <CardDescription>
                Métricas avançadas do seu negócio
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Agendamentos por Cliente</span>
                  <span className="text-sm font-bold">
                    {stats.totalClients > 0 
                      ? (stats.totalAppointments / stats.totalClients).toFixed(1)
                      : '0'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Receita por Agendamento</span>
                  <span className="text-sm font-bold">
                    R$ {stats.completedAppointments > 0 
                      ? (stats.monthlyRevenue / stats.completedAppointments).toFixed(2)
                      : '0,00'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Receita por Cliente</span>
                  <span className="text-sm font-bold">
                    R$ {stats.totalClients > 0 
                      ? (stats.monthlyRevenue / stats.totalClients).toFixed(2)
                      : '0,00'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        // Bloqueio visual para relatórios avançados
        <Card className="border-2 border-dashed border-primary/30">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-primary" />
                Relatórios Avançados
              </CardTitle>
              <Button onClick={() => window.location.href = '/app/subscription'} size="sm">
                Fazer Upgrade
              </Button>
            </div>
            <CardDescription>
              Disponível nos planos PRO e SUPER PLUS
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>✨ Análise detalhada de status dos agendamentos</p>
              <p>✨ Métricas avançadas de performance</p>
              <p>✨ Exportação de dados em CSV</p>
              <p>✨ Gráficos e tendências</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StatsPage;