import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { useProfessional } from '@/hooks/useProfessional';
import { Calendar, Settings, LogOut, User, Briefcase, MessageCircle, BarChart3, CreditCard } from 'lucide-react';
import ScheduleModule from './ScheduleModule';
import WhatsAppAutomation from './WhatsAppAutomation';
import ProfessionalSetup from './ProfessionalSetup';
import SafetyBRServices from './SafetyBRServices';
import FinancialModule from './FinancialModule';

const ClientDashboard = () => {
  const { user, logout } = useAuth();
  const { professional, isLoading, error } = useProfessional();
  const [activeTab, setActiveTab] = useState('dashboard');

  console.log('📊 ClientDashboard - Professional:', professional, 'Loading:', isLoading, 'Error:', error);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Erro no logout:', error);
    }
  };

  const getPlanBadgeColor = (plan: string) => {
    switch (plan) {
      case 'free': return 'bg-gray-100 text-gray-800';
      case 'start': return 'bg-green-100 text-green-800';
      case 'pro_plus': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPlanName = (plan: string) => {
    switch (plan) {
      case 'free': return 'Gratuito';
      case 'start': return 'Start';
      case 'pro_plus': return 'Pro Plus';
      default: return 'Gratuito';
    }
  };

  // Verificar se o perfil está completo (campos obrigatórios preenchidos)
  const isProfileComplete = (prof: any): boolean => {
    if (!prof) return false;
    return !!(prof.name && prof.slug && prof.phone && prof.address);
  };

  const navigation = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'profile', label: 'Perfil', icon: <User className="w-4 h-4" /> },
    { id: 'services', label: 'Serviços', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'schedule', label: 'Agenda', icon: <Calendar className="w-4 h-4" /> },
    { id: 'whatsapp', label: 'WhatsApp', icon: <MessageCircle className="w-4 h-4" /> },
    { id: 'financial', label: 'Financeiro', icon: <CreditCard className="w-4 h-4" /> },
  ];

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando seu perfil...</p>
        </div>
      </div>
    );
  }

  // Se não tem perfil ou há erro, AppRoutes já redirecionou para setup
  // Este componente só é renderizado quando tem perfil válido
  const showProfileIncompleteWarning = professional && !isProfileComplete(professional);

  const renderContent = () => {
    switch (activeTab) {
      case 'profile':
        return <ProfessionalSetup />;
      case 'services':
        return <SafetyBRServices />;
      case 'schedule':
        return <ScheduleModule />;
      case 'whatsapp':
        return <WhatsAppAutomation />;
      case 'financial':
        return <FinancialModule />;
      default:
        return (
          <div className="space-y-6">
            {showProfileIncompleteWarning && (
              <Card className="border-yellow-200 bg-yellow-50">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-3">
                    <div className="text-yellow-600">
                      <User className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-yellow-800">Perfil Incompleto</h3>
                      <p className="text-sm text-yellow-700">
                        Complete seu perfil com telefone e endereço para ativar todos os recursos.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab('profile')}
                      className="border-yellow-300 text-yellow-700 hover:bg-yellow-100"
                    >
                      Completar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Link público de agendamento */}
            {professional?.slug && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-3">
                    <div className="text-green-600">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-green-800">Seu Link de Agendamento</h3>
                      <p className="text-sm text-green-700 break-all">
                        {window.location.origin}/agenda/{professional.slug}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/agenda/${professional.slug}`);
                        alert('Link copiado!');
                      }}
                      className="border-green-300 text-green-700 hover:bg-green-100"
                    >
                      Copiar Link
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Consultorias Hoje</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600">3</div>
                  <p className="text-sm text-gray-600">+1 em relação a ontem</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Faturamento Mensal</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600">R$ 12.350</div>
                  <p className="text-sm text-gray-600">Meta: R$ 15.000</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Taxa de Ocupação</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-purple-600">92%</div>
                  <p className="text-sm text-gray-600">Excelente!</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Próximas Consultorias</CardTitle>
                <CardDescription>Seus próximos agendamentos de hoje</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { time: '09:00', client: 'Cliente Exemplo 1', service: 'Consulta Inicial', status: 'confirmed' },
                    { time: '14:00', client: 'Cliente Exemplo 2', service: 'Consultoria Padrão', status: 'confirmed' },
                    { time: '16:30', client: 'Cliente Exemplo 3', service: 'Consulta Inicial', status: 'pending' }
                  ].map((appointment, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="text-sm font-medium w-16">{appointment.time}</div>
                        <div>
                          <p className="font-medium">{appointment.client}</p>
                          <p className="text-sm text-gray-600">{appointment.service}</p>
                        </div>
                      </div>
                      <Badge 
                        variant={appointment.status === 'confirmed' ? 'default' : 'secondary'}
                      >
                        {appointment.status === 'confirmed' ? 'Confirmado' : 'Pendente'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="border-b bg-white">
        <div className="flex items-center justify-between h-16 px-6">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-semibold text-gray-900">
              {professional?.name || user?.name || 'Minha Agenda'}
            </h1>
            {professional && (
              <Badge className={getPlanBadgeColor(professional.plan)}>
                Plano {getPlanName(professional.plan)}
              </Badge>
            )}
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              Olá, {professional?.name || user?.name}
            </span>
            <Button variant="ghost" size="sm">
              <Settings className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-white border-r min-h-screen">
          <nav className="p-4 space-y-2">
            {navigation.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.id
                    ? 'bg-green-100 text-green-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-6">
          {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
