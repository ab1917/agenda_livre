import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, DollarSign, TrendingUp, BarChart3, Shield, LogOut, AlertTriangle, Menu, Settings, Activity, MessageCircle, FileText, UserCog, LayoutDashboard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSuperAdmin } from '@/contexts/SuperAdminContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

// Componentes modulares do admin
import UserManagement from './admin/UserManagement';
import SystemSettings from './admin/SystemSettings';
import SystemMonitoring from './admin/SystemMonitoring';
import WhatsAppConnectionNew from './admin/WhatsAppConnectionNew';
import ClientModule from './admin/ClientModule';
import SuperAdminSubscriptionsPage from '../pages/SuperAdminSubscriptionsPage';

import { supabase } from '@/integrations/supabase/singletonClient';

interface DashboardData {
  totalClients: number;
  monthlyRevenue: number;
  activePlans: number;
  retentionRate: number;
}

const UnifiedSuperAdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { logout, authMethod, accessLevel } = useSuperAdmin();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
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

        // 1. Total de profissionais (clientes)
        const { count: totalClients } = await supabase
          .from('professionals')
          .select('*', { count: 'exact', head: true });

        // 2. Receita do mês atual baseada em agendamentos pagos (se aplicável ao SaaS)
        // Ou usar o valor das assinaturas. Aqui usamos a lógica do AlternativeDashboard:
        const currentMonth = new Date();
        const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
        const lastDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
        
        const { data: monthlyBookings } = await supabase
          .from('appointments')
          .select('total_price')
          .gte('appointment_date', firstDayOfMonth.toISOString().split('T')[0])
          .lte('appointment_date', lastDayOfMonth.toISOString().split('T')[0])
          .not('total_price', 'is', null);
        
        const monthlyRevenue = monthlyBookings?.reduce((sum, booking) => {
          return sum + (Number(booking.total_price) || 0);
        }, 0) || 0;

        // 3. Planos ativos (assinaturas)
        const { count: activePlans } = await supabase
          .from('subscriptions')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'active');

        // 4. Taxa de retenção (simplificada: ativos / total profissionais)
        const validTotalClients = totalClients || 1; // Evita divisão por zero
        const retentionRate = Math.min(100, Math.round(((activePlans || 0) / validTotalClients) * 100));

        setDashboardData({
          totalClients: totalClients || 0,
          monthlyRevenue,
          activePlans: activePlans || 0,
          retentionRate
        });
      } catch (error) {
        console.error('Erro ao carregar estatísticas reais:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardStats();
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/admin/login');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  const dashboardStats = [
    { title: "Total de Clientes", value: dashboardData.totalClients.toLocaleString('pt-BR'), icon: <Users className="w-6 h-6" />, color: "text-blue-600" },
    { title: "Receita Mensal", value: `R$ ${dashboardData.monthlyRevenue.toLocaleString('pt-BR')},00`, icon: <DollarSign className="w-6 h-6" />, color: "text-green-600" },
    { title: "Planos Ativos", value: dashboardData.activePlans.toLocaleString('pt-BR'), icon: <TrendingUp className="w-6 h-6" />, color: "text-purple-600" },
    { title: "Taxa de Retenção", value: `${dashboardData.retentionRate}%`, icon: <BarChart3 className="w-6 h-6" />, color: "text-orange-600" }
  ];

  const menuItems = [
    { id: 'overview', label: 'Visão Geral', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'users', label: 'Usuários (Admin / Comuns)', icon: <UserCog className="w-5 h-5" /> },
    { id: 'clients', label: 'Clientes (Finais)', icon: <Users className="w-5 h-5" /> },
    { id: 'finance', label: 'Financeiro / Assinaturas', icon: <DollarSign className="w-5 h-5" /> },
    { id: 'monitoring', label: 'Logs / Monitoramento', icon: <Activity className="w-5 h-5" /> },
    { id: 'settings', label: 'Configurações', icon: <Settings className="w-5 h-5" /> },
    { id: 'whatsapp', label: 'WhatsApp', icon: <MessageCircle className="w-5 h-5" /> }
  ];

  const handleTabChange = (id: string) => {
    setActiveTab(id);
    setIsMobileMenuOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-300">
      <div className="p-6">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Shield className="w-6 h-6 text-primary" />
          Super Admin
        </h2>
        <p className="text-xs text-slate-400 mt-1">Nível: {accessLevel}</p>
      </div>
      <div className="flex-1 px-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => handleTabChange(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === item.id 
                ? 'bg-primary text-primary-foreground font-medium shadow-md' 
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>
      <div className="p-4 border-t border-slate-800">
        <Button 
          variant="ghost" 
          onClick={handleLogout} 
          className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800"
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sair do Sistema
        </Button>
      </div>
    </div>
  );

  const renderActiveContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-6">
            {authMethod === 'local' && (
              <Alert className="bg-amber-50 border-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-700">
                  Você está usando o método de acesso alternativo. Algumas funcionalidades podem estar limitadas.
                </AlertDescription>
              </Alert>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {dashboardStats.map((stat, index) => (
                <Card key={index} className="border-none shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                    <div className={`${stat.color} p-2 rounded-full bg-slate-50`}>
                      {stat.icon}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stat.value}</div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Atividade Recente</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Dados de atividade recente do sistema.</p>
                </CardContent>
              </Card>
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Status do Sistema</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-green-500 shadow-sm shadow-green-500/50"></div>
                    <span className="font-medium">Todos os serviços operacionais</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-blue-500 shadow-sm shadow-blue-500/50"></div>
                    <span className="font-medium">Autenticação: {authMethod === 'supabase' ? 'Supabase (Completa)' : 'Local (Limitada)'}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );
      case 'users':
        return <UserManagement />;
      case 'clients':
        return <ClientModule />;
      case 'finance':
        return <SuperAdminSubscriptionsPage />;
      case 'settings':
        return <SystemSettings />;
      case 'monitoring':
        return <SystemMonitoring />;
      case 'whatsapp':
        return <WhatsAppConnectionNew />;
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex w-72 flex-col flex-shrink-0 border-r border-slate-800">
        <SidebarContent />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header Mobile / Topbar */}
        <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between md:hidden z-10 shadow-sm">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" />
            <h1 className="font-bold text-lg">Super Admin</h1>
          </div>
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72 border-r-slate-800 bg-slate-900">
              <SidebarContent />
            </SheetContent>
          </Sheet>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 relative">
          <div className="mx-auto max-w-7xl">
            {/* Header Content */}
            <div className="hidden md:flex justify-between items-center mb-8">
              <div>
                <h1 className="text-3xl font-bold text-slate-900">{menuItems.find(m => m.id === activeTab)?.label}</h1>
                <p className="text-slate-500 mt-1">Gerencie e monitore o ambiente administrativo</p>
              </div>
              <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-sm font-medium text-slate-600">Sistema Online</span>
              </div>
            </div>
            
            {/* Active Module Render */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              {renderActiveContent()}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default UnifiedSuperAdminDashboard;
