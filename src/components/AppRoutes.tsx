import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { 
  LayoutDashboard, 
  User, 
  Calendar, 
  Users, 
  MessageSquare, 
  CreditCard,
  Settings,
  Clock,
  Crown,
  Briefcase,
  Tag,
  Bell,
  TrendingUp
} from 'lucide-react';
import { Loader2 } from 'lucide-react';

// Loading component
const LoadingComponent = () => (
  <div className="flex items-center justify-center min-h-[400px]">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

// Lazy imports para melhor performance
const NotFound = lazy(() => import('@/pages/NotFound'));
const PaymentSettingsPage = lazy(() => import('@/components/PaymentSettingsPage'));
const UserSettingsPage = lazy(() => import('@/components/UserSettingsPage').then(module => ({ default: module.UserSettingsPage })));
const PlansPage = lazy(() => import('@/pages/PlansPage'));
const StatsPage = lazy(() => import('@/pages/StatsPage').then(module => ({ default: module.StatsPage })));
const SubscriptionPage = lazy(() => import('@/pages/SubscriptionPage'));
const CashFlowPage = lazy(() => import('@/pages/CashFlowPage'));
const TeamManagementPage = lazy(() => import('@/pages/TeamManagementPage'));

// Layout e componentes protegidos
const AppLayoutNew = lazy(() => import('@/components/AppLayoutNew'));
const DashboardNew = lazy(() => import('@/components/DashboardNew'));
const ProfilePage = lazy(() => import('@/components/ProfilePage').then(module => ({ default: module.ProfilePage })));
const ServiceManagement = lazy(() => import('@/components/ServiceManagement'));
const AvailabilityManager = lazy(() => import('@/components/AvailabilityManager'));
const ClientManagement = lazy(() => import('@/components/ClientManagement'));
const CouponManagement = lazy(() => import('@/components/CouponManagement'));
const WhatsAppConfig = lazy(() => import('@/components/WhatsAppConfig'));
const ScheduleModule = lazy(() => import('@/components/ScheduleModule'));
const NewAppointmentPage = lazy(() => import('@/components/NewAppointmentPage'));
const ReminderSettingsPage = lazy(() => import('@/pages/ReminderSettingsPage'));

// Componente para rotas protegidas
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div>Carregando...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default function AppRoutes() {
  // Definir itens do menu sidebar
  const sidebarItems = [
    {
      icon: LayoutDashboard,
      label: 'Dashboard',
      path: '/app',
      section: 'PRINCIPAL'
    },
    {
      icon: Calendar,
      label: 'Agendamentos',
      path: '/app/schedule',
      section: 'PRINCIPAL'
    },
    {
      icon: User,
      label: 'Perfil',
      path: '/app/profile',
      section: 'PRINCIPAL'
    },
    {
      icon: Crown,
      label: 'Upgrade de Plano',
      path: '/app/plans',
      section: 'PRINCIPAL'
    },
    {
      icon: CreditCard,
      label: 'Assinatura',
      path: '/app/subscription',
      section: 'PRINCIPAL'
    },
    {
      icon: Briefcase,
      label: 'Serviços',
      path: '/app/services',
      section: 'CONFIGURAÇÕES'
    },
    {
      icon: Clock,
      label: 'Disponibilidade',
      path: '/app/availability',
      section: 'CONFIGURAÇÕES'
    },
    {
      icon: Users,
      label: 'Clientes',
      path: '/app/clients',
      section: 'GESTÃO'
    },
    {
      icon: Users,
      label: 'Equipe',
      path: '/app/team',
      section: 'GESTÃO',
      requiredPlan: 'start'
    },
    {
      icon: Tag,
      label: 'Cupons',
      path: '/app/coupons',
      section: 'GESTÃO'
    },
    {
      icon: MessageSquare,
      label: 'WhatsApp',
      path: '/app/whatsapp',
      section: 'INTEGRAÇÕES',
      requiredPlan: 'start'
    },
    {
      icon: Bell,
      label: 'Lembretes',
      path: '/app/reminders',
      section: 'INTEGRAÇÕES',
      requiredPlan: 'start'
    },
    {
      icon: CreditCard,
      label: 'Configurações de Pagamento',
      path: '/app/payment-settings',
      section: 'FINANCEIRO'
    },
    {
      icon: TrendingUp,
      label: 'Fluxo de Caixa',
      path: '/app/cash-flow',
      section: 'FINANCEIRO',
      requiredPlan: 'pro'
    },
    {
      icon: Settings,
      label: 'Configurações',
      path: '/app/settings',
      section: 'CONFIGURAÇÕES'
    }
  ];

  return (
    <Routes>
      {/* Rotas protegidas */}
      <Route path="" element={
        <ProtectedRoute>
          <Suspense fallback={<LoadingComponent />}>
            <AppLayoutNew items={sidebarItems} />
          </Suspense>
        </ProtectedRoute>
      }>
        <Route index element={
          <Suspense fallback={<LoadingComponent />}>
            <DashboardNew />
          </Suspense>
        } />
        <Route path="dashboard" element={
          <Suspense fallback={<LoadingComponent />}>
            <DashboardNew />
          </Suspense>
        } />
        <Route path="dashboard/stats" element={
          <Suspense fallback={<LoadingComponent />}>
            <StatsPage />
          </Suspense>
        } />
        <Route path="schedule" element={
          <Suspense fallback={<LoadingComponent />}>
            <ScheduleModule />
          </Suspense>
        } />
        <Route path="schedule/new" element={
          <Suspense fallback={<LoadingComponent />}>
            <NewAppointmentPage />
          </Suspense>
        } />
        <Route path="profile" element={
          <Suspense fallback={<LoadingComponent />}>
            <ProfilePage />
          </Suspense>
        } />
        <Route path="plans" element={
          <Suspense fallback={<LoadingComponent />}>
            <PlansPage />
          </Suspense>
        } />
        <Route path="subscription" element={
          <Suspense fallback={<LoadingComponent />}>
            <SubscriptionPage />
          </Suspense>
        } />
        <Route path="services" element={
          <Suspense fallback={<LoadingComponent />}>
            <ServiceManagement />
          </Suspense>
        } />
        <Route path="availability" element={
          <Suspense fallback={<LoadingComponent />}>
            <AvailabilityManager />
          </Suspense>
        } />
        <Route path="clients" element={
          <Suspense fallback={<LoadingComponent />}>
            <ClientManagement />
          </Suspense>
        } />
        <Route path="team" element={
          <Suspense fallback={<LoadingComponent />}>
            <TeamManagementPage />
          </Suspense>
        } />
        <Route path="coupons" element={
          <Suspense fallback={<LoadingComponent />}>
            <CouponManagement />
          </Suspense>
        } />
        <Route path="whatsapp" element={
          <Suspense fallback={<LoadingComponent />}>
            <WhatsAppConfig />
          </Suspense>
        } />
        <Route path="reminders" element={
          <Suspense fallback={<LoadingComponent />}>
            <ReminderSettingsPage />
          </Suspense>
        } />
        <Route path="payment-settings" element={
          <Suspense fallback={<LoadingComponent />}>
            <PaymentSettingsPage />
          </Suspense>
        } />
        <Route path="cash-flow" element={
          <Suspense fallback={<LoadingComponent />}>
            <CashFlowPage />
          </Suspense>
        } />
        <Route path="settings" element={
          <Suspense fallback={<LoadingComponent />}>
            <UserSettingsPage />
          </Suspense>
        } />
      </Route>
      
      {/* Rota 404 */}
      <Route path="*" element={
        <Suspense fallback={<LoadingComponent />}>
          <NotFound />
        </Suspense>
      } />
    </Routes>
  );
}
