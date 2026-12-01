import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, DollarSign, TrendingUp, BarChart3, LogOut } from 'lucide-react';

// Interface para os dados do dashboard
interface DashboardData {
  totalClients: number;
  monthlyRevenue: number;
  activePlans: number;
  retentionRate: number;
}

const AlternativeDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    totalClients: 0,
    monthlyRevenue: 0,
    activePlans: 0,
    retentionRate: 0
  });

  // Verificar se existe uma sessão de admin válida
  useEffect(() => {
    const checkAdminSession = () => {
      try {
        const adminSession = localStorage.getItem('admin_session');
        
        if (!adminSession) {
          navigate('/admin/access');
          return;
        }
        
        const session = JSON.parse(adminSession);
        
        // Verificar se a sessão é válida e não expirou
        if (!(session && session.expires && new Date(session.expires) > new Date())) {
          // Limpar sessão expirada
          localStorage.removeItem('admin_session');
          navigate('/admin/access');
        }
      } catch (error) {
        console.error('Erro ao verificar sessão de admin:', error);
        localStorage.removeItem('admin_session');
        navigate('/admin/access');
      }
    };

    checkAdminSession();
  }, [navigate]);

  // Carregar dados do dashboard
  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setLoading(true);
        // Simulando dados para demonstração
        setDashboardData({
          totalClients: 1247,
          monthlyRevenue: 45980,
          activePlans: 892,
          retentionRate: 94
        });
      } catch (error) {
        console.error('Erro ao carregar estatísticas:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardStats();
  }, []);

  // Função de logout
  const handleLogout = () => {
    localStorage.removeItem('admin_session');
    navigate('/admin/access');
  };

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

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex justify-between items-center">
        <div className="flex items-center">
          <img 
            src="/Logo_VoceAgenda.svg" 
            alt="Você Agenda" 
            className="h-8 w-auto mr-2" 
          />
          <h1 className="text-xl font-semibold text-gray-900">
            Painel Administrativo (Acesso Alternativo)
          </h1>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleLogout}
          className="flex items-center"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sair
        </Button>
      </header>
      
      <div className="container mx-auto p-6">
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
          <TabsList className="grid grid-cols-4 mb-8">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="users">Usuários</TabsTrigger>
            <TabsTrigger value="settings">Configurações</TabsTrigger>
            <TabsTrigger value="monitoring">Monitoramento</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Visão Geral do Sistema</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-500 mb-4">
                  Bem-vindo ao painel de administração do sistema. Você está usando o método de acesso alternativo.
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
            <Card>
              <CardHeader>
                <CardTitle>Gerenciamento de Usuários</CardTitle>
              </CardHeader>
              <CardContent>
                <p>O módulo de gerenciamento de usuários está disponível apenas no acesso normal.</p>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Configurações do Sistema</CardTitle>
              </CardHeader>
              <CardContent>
                <p>O módulo de configurações está disponível apenas no acesso normal.</p>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="monitoring">
            <Card>
              <CardHeader>
                <CardTitle>Monitoramento do Sistema</CardTitle>
              </CardHeader>
              <CardContent>
                <p>O módulo de monitoramento está disponível apenas no acesso normal.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AlternativeDashboardPage;
