import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, DollarSign, TrendingUp, BarChart3, Shield, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

// Componentes modulares do admin
import UserManagement from './admin/UserManagement';
import SystemSettings from './admin/SystemSettings';
import SystemMonitoring from './admin/SystemMonitoring';
import WhatsAppConnectionNew from './admin/WhatsAppConnectionNew';

interface DashboardData {
  totalClients: number;
  monthlyRevenue: number;
  activePlans: number;
  retentionRate: number;
}

const SuperAdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    totalClients: 0,
    monthlyRevenue: 0,
    activePlans: 0,
    retentionRate: 0
  });

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setLoading(true);
        
        // Buscar dados reais do Supabase
        const { supabase } = await import('@/integrations/supabase/supabaseManager');
        
        // Total de profissionais (clientes)
        const { count: totalClients } = await supabase
          .from('professionals')
          .select('*', { count: 'exact', head: true });
        
        // Total de agendamentos do mês atual
        const currentMonth = new Date();
        const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
        const lastDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
        
        const { data: monthlyBookings } = await supabase
          .from('appointments')
          .select('total_price')
          .gte('appointment_date', firstDayOfMonth.toISOString().split('T')[0])
          .lte('appointment_date', lastDayOfMonth.toISOString().split('T')[0])
          .not('total_price', 'is', null);
        
        // Calcular receita mensal
        const monthlyRevenue = monthlyBookings?.reduce((sum, booking) => {
          return sum + (booking.total_price || 0);
        }, 0) || 0;
        
        // Profissionais com planos ativos (não gratuitos)
        const { count: activePlans } = await supabase
          .from('professionals')
          .select('*', { count: 'exact', head: true })
          .not('plan', 'is', null)
          .neq('plan', 'free');
        
        // Taxa de retenção (profissionais ativos nos últimos 30 dias)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const { count: activeUsers } = await supabase
          .from('professionals')
          .select('*', { count: 'exact', head: true })
          .gte('updated_at', thirtyDaysAgo.toISOString());
        
        const retentionRate = totalClients && totalClients > 0 
          ? Math.round(((activeUsers || 0) / totalClients) * 100)
          : 0;
        
        setDashboardData({
          totalClients: totalClients || 0,
          monthlyRevenue: monthlyRevenue,
          activePlans: activePlans || 0,
          retentionRate: retentionRate
        });
      } catch (error) {
        console.error('Erro ao carregar estatísticas:', error);
        // Fallback para dados simulados em caso de erro
        setDashboardData({
          totalClients: 0,
          monthlyRevenue: 0,
          activePlans: 0,
          retentionRate: 0
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardStats();
  }, []);

  const dashboardStats = [
    {
      title: "Total de Clientes",
      value: dashboardData.totalClients.toLocaleString('pt-BR'),
      icon: <Users className="w-6 h-6" />,
      color: "text-blue-600"
    },
    {
      title: "Receita Mensal",
      value: `R$ ${dashboardData.monthlyRevenue.toLocaleString('pt-BR')},00`,
      icon: <DollarSign className="w-6 h-6" />,
      color: "text-green-600"
    },
    {
      title: "Planos Ativos",
      value: dashboardData.activePlans.toLocaleString('pt-BR'),
      icon: <TrendingUp className="w-6 h-6" />,
      color: "text-purple-600"
    },
    {
      title: "Taxa de Retenção",
      value: `${dashboardData.retentionRate}%`,
      icon: <BarChart3 className="w-6 h-6" />,
      color: "text-orange-600"
    }
  ];

  if (!user || (user as any).user_metadata?.role !== 'super_admin') {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <Shield className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-2xl font-bold mb-2">Acesso Restrito</h1>
        <p className="text-gray-600 mb-4">Você não tem permissão para acessar esta área.</p>
        <Button onClick={() => logout()}>Voltar para Login</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Painel Super Admin</h1>
        <Button variant="outline" onClick={() => logout()} className="flex items-center gap-2">
          <LogOut className="w-4 h-4" />
          Sair
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {dashboardStats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <div className={`${stat.color} p-2 rounded-full`}>
                {stat.icon}
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-5 mb-8">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="users">Usuários</TabsTrigger>
          <TabsTrigger value="settings">Configurações</TabsTrigger>
          <TabsTrigger value="monitoring">Monitoramento</TabsTrigger>
          <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Visão Geral do Sistema</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-500 mb-4">
                Bem-vindo ao painel de administração do sistema. Aqui você pode gerenciar todos os aspectos da plataforma.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Atividade Recente</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p>Dados de atividade recente serão exibidos aqui.</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Status do Sistema</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-green-500"></div>
                      <span>Todos os serviços operacionais</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="users">
          <UserManagement />
        </TabsContent>
        
        <TabsContent value="settings">
          <SystemSettings />
        </TabsContent>
        
        <TabsContent value="monitoring">
          <SystemMonitoring />
        </TabsContent>
        
        <TabsContent value="whatsapp">
          <WhatsAppConnectionNew />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SuperAdminDashboard;
