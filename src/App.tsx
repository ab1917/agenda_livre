import React, { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { SuperAdminProvider } from "@/contexts/SuperAdminContext";
import { SubscriptionProvider } from "@/contexts/SubscriptionContext";
import { NavigationProvider } from "@/components/NavigationProvider";
import { useAutoLogout } from "@/hooks/useAutoLogout";
import { useIOSCompatibility, useIOSOrientationFix, useIOSPerformanceOptimization } from "@/hooks/useIOSCompatibility";
import { useIOSKeyboard } from "@/hooks/useIOSKeyboard";
import { useMobileDetection } from "@/hooks/useMobileDetection";
import { MOBILE_CONFIG } from "@/config/mobile";
import SuperAdminProtectedRoute from "./components/SuperAdminProtectedRoute";
import { SUPER_ADMIN_CONFIG } from "@/config/superAdmin";
import { Loader2 } from "lucide-react";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { STRIPE_CONFIG } from "@/config/stripe";
import ErrorBoundary from "@/utils/errorBoundary";
import { useVersionCheck } from "@/hooks/useVersionCheck";

// Inicializa o Stripe
const stripePromise = STRIPE_CONFIG.publishableKey 
  ? loadStripe(STRIPE_CONFIG.publishableKey)
  : null;

// Log para debug
console.log('Stripe publishable key:', STRIPE_CONFIG.publishableKey ? 'Configurada' : 'NÃO CONFIGURADA');

const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <Loader2 className="h-10 w-10 animate-spin text-primary" />
  </div>
);

// Lazy imports com error boundaries
const Index = lazy(() => import("./pages/Index").catch(() => ({ default: () => <div>Erro ao carregar página inicial</div> })));
const Auth = lazy(() => import("./pages/Auth").catch(() => ({ default: () => <div>Erro ao carregar autenticação</div> })));
const AppRoutes = lazy(() => import("./components/AppRoutes").catch(() => ({ default: () => <div>Erro ao carregar rotas do app</div> })));
const NotFound = lazy(() => import("./pages/NotFound").catch(() => ({ default: () => <div>Página não encontrada</div> })));
const PublicBookingPage = lazy(() => import("./pages/PublicBookingPage").catch(() => ({ default: () => <div>Erro ao carregar página de agendamento</div> })));
const MobileBookingPage = lazy(() => import("./components/MobileBookingPage").catch(() => ({ default: () => <div>Erro ao carregar página mobile</div> })));
const EmailConfirmation = lazy(() => import("@/components/EmailConfirmation").catch(() => ({ default: () => <div>Erro ao carregar confirmação de email</div> })));
const SuperAdminLoginPage = lazy(() => import("./pages/SuperAdminLoginPage").catch(() => ({ default: () => <div>Erro ao carregar login admin</div> })));
const EmergencyAccessPage = lazy(() => import("./pages/EmergencyAccessPage").catch(() => ({ default: () => <div>Erro ao carregar acesso de emergência</div> })));
const ConfirmSuperAdminPage = lazy(() => import("./pages/ConfirmSuperAdminPage").catch(() => ({ default: () => <div>Erro ao carregar confirmação admin</div> })));
const AdminAccess = lazy(() => import("./pages/AdminAccess").catch(() => ({ default: () => <div>Erro ao carregar acesso admin</div> })));
const AuthDiagnostic = lazy(() => import("./pages/AuthDiagnostic").catch(() => ({ default: () => <div>Erro ao carregar diagnóstico</div> })));
const ResetPassword = lazy(() => import("./pages/ResetPassword").catch(() => ({ default: () => <div>Erro ao carregar reset de senha</div> })));
const SuperAdminDashboardPage = lazy(() => import("./pages/SuperAdminDashboardPage").catch(() => ({ default: () => <div>Erro ao carregar dashboard admin</div> })));
const AlternativeDashboardPage = lazy(() => import("./pages/AlternativeDashboardPage").catch(() => ({ default: () => <div>Erro ao carregar dashboard alternativo</div> })));
const ProfessionalSetup = lazy(() => import("@/components/ProfessionalSetup").catch(() => ({ default: () => <div>Erro ao carregar setup profissional</div> })));
const SubscriptionPage = lazy(() => import("./pages/SubscriptionPage").catch(() => ({ default: () => <div>Erro ao carregar página de assinatura</div> })));
const SubscriptionSuccessPage = lazy(() => import("./pages/SubscriptionSuccessPage").catch(() => ({ default: () => <div>Erro ao carregar sucesso da assinatura</div> })));
const SubscriptionCancelPage = lazy(() => import("./pages/SubscriptionCancelPage").catch(() => ({ default: () => <div>Erro ao carregar cancelamento</div> })));
const SuperAdminSubscriptionsPage = lazy(() => import("./pages/SuperAdminSubscriptionsPage").catch(() => ({ default: () => <div>Erro ao carregar assinaturas admin</div> })));
const PlansPage = lazy(() => import("./pages/PlansPage").catch(() => ({ default: () => <div>Erro ao carregar página de planos</div> })));
const TestWhatsAppConnection = lazy(() => import("./pages/TestWhatsAppConnection").catch(() => ({ default: () => <div>Erro ao carregar teste WhatsApp</div> })));
const TestReminderSettings = lazy(() => import("./pages/TestReminderSettings").catch(() => ({ default: () => <div>Erro ao carregar teste de lembretes</div> })));
const ReminderSettingsPage = lazy(() => import("./pages/ReminderSettingsPage").catch(() => ({ default: () => <div>Erro ao carregar configurações de lembretes</div> })));
const WhatsAppConnectionNew = lazy(() => import("./components/admin/WhatsAppConnectionNew").catch(() => ({ default: () => <div>Erro ao carregar conexão WhatsApp</div> })));
const ClientModule = lazy(() => import("./components/admin/ClientModule").catch(() => ({ default: () => <div>Erro ao carregar módulo de clientes</div> })));
const LegalPage = lazy(() => import("./pages/LegalPage").catch(() => ({ default: () => <div>Erro ao carregar página legal</div> })));
const LegalTerms = lazy(() => import("./pages/legal/Terms").catch(() => ({ default: () => <div>Erro ao carregar termos</div> })));
const LegalPrivacy = lazy(() => import("./pages/legal/Privacy").catch(() => ({ default: () => <div>Erro ao carregar privacidade</div> })));
const LegalCookies = lazy(() => import("./pages/legal/Cookies").catch(() => ({ default: () => <div>Erro ao carregar cookies</div> })));
const LegalLgpd = lazy(() => import("./pages/legal/Lgpd").catch(() => ({ default: () => <div>Erro ao carregar LGPD</div> })));
const LegalRefunds = lazy(() => import("./pages/legal/Refunds").catch(() => ({ default: () => <div>Erro ao carregar reembolsos</div> })));
const LegalSla = lazy(() => import("./pages/legal/Sla").catch(() => ({ default: () => <div>Erro ao carregar SLA</div> })));
const ComingSoon = lazy(() => import("./pages/ComingSoon").catch(() => ({ default: () => <div>Erro ao carregar página em breve</div> })));
const CareersPage = lazy(() => import("./pages/CareersPage").catch(() => ({ default: () => <div>Erro ao carregar página de carreiras</div> })));
const AboutPage = lazy(() => import("./pages/AboutPage").catch(() => ({ default: () => <div>Erro ao carregar página sobre nós</div> })));
const BlogPage = lazy(() => import("./pages/BlogPage").catch(() => ({ default: () => <div>Erro ao carregar página de blog</div> })));
const BlogPostPage = lazy(() => import("./pages/BlogPostPage").catch(() => ({ default: () => <div>Erro ao carregar artigo</div> })));
const HelpCenterPage = lazy(() => import("./pages/HelpCenterPage").catch(() => ({ default: () => <div>Erro ao carregar central de ajuda</div> })));
const NewsPage = lazy(() => import("./pages/NewsPage").catch(() => ({ default: () => <div>Erro ao carregar página de novidades</div> })));
const RoadmapPage = lazy(() => import("./pages/RoadmapPage").catch(() => ({ default: () => <div>Erro ao carregar roadmap</div> })));
const IntegrationsPage = lazy(() => import("./pages/IntegrationsPage").catch(() => ({ default: () => <div>Erro ao carregar integrações</div> })));
const TutorialsPage = lazy(() => import("./pages/TutorialsPage").catch(() => ({ default: () => <div>Erro ao carregar tutoriais</div> })));
const MercadoPagoCallbackPage = lazy(() => import("./pages/MercadoPagoCallbackPage").catch(() => ({ default: () => <div>Erro ao carregar callback MP</div> })));
const PagBankCallbackPage = lazy(() => import("./pages/PagBankCallbackPage").catch(() => ({ default: () => <div>Erro ao carregar callback PagBank</div> })));
const BookingSuccessPage = lazy(() => import("./pages/BookingSuccessPage").catch(() => ({ default: () => <div>Erro</div> })));
const AppointmentManagePage = lazy(() => import("./pages/AppointmentManagePage").catch(() => ({ default: () => <div>Erro ao carregar gerenciamento de agendamento</div> })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

const AppRoutesWithAutoLogout = () => {
  useAutoLogout();
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AppRoutes />
    </Suspense>
  );
};

// Componente removido

const AppContent = () => {
  // Aplicar correções de compatibilidade com iOS
  useIOSCompatibility();
  useIOSOrientationFix();
  useIOSPerformanceOptimization();
  useIOSKeyboard();
  
  // Detectar dispositivo mobile
  const { isMobile, shouldUseMobileVersion } = useMobileDetection();
  
  // Verificar se está no subdomínio mobile
  const isMobileSubdomain = window.location.hostname.startsWith(`${MOBILE_CONFIG.MOBILE_SUBDOMAIN}.`);
  
  // Detecção automática de versão
  useVersionCheck();
  
  return (
    <AuthProvider>
      <SuperAdminProvider>
        <SubscriptionProvider>
          <TooltipProvider>
            <Elements stripe={stripePromise} options={{ appearance: { theme: 'stripe' } }}>
              <BrowserRouter
                basename=""
                future={{
                  v7_startTransition: true,
                }}
              >
                <NavigationProvider>
                  <Routes>
          <Route path="/" element={
            <Suspense fallback={<LoadingFallback />}>
              <Index />
            </Suspense>
          } />
          <Route path="/plans" element={
            <Suspense fallback={<LoadingFallback />}>
              <PlansPage />
            </Suspense>
          } />
          <Route path="/login" element={
            <Suspense fallback={<LoadingFallback />}>
              <Auth />
            </Suspense>
          } />
          {/* Manter a rota antiga para compatibilidade */}
          <Route path="/auth" element={<Navigate to="/login" replace />} />
          <Route path="/login/callback" element={
            <Suspense fallback={<LoadingFallback />}>
              <EmailConfirmation />
            </Suspense>
          } />
          <Route path="/auth/callback" element={<Navigate to="/login/callback" replace />} />
          <Route path="/login/confirm" element={
            <Suspense fallback={<LoadingFallback />}>
              <EmailConfirmation />
            </Suspense>
          } />
          <Route path="/auth/confirm" element={<Navigate to="/login/confirm" replace />} />
          <Route path="/reset-password" element={
            <Suspense fallback={<LoadingFallback />}>
              <ResetPassword />
            </Suspense>
          } />
          <Route path="/setup-profile" element={
            <Suspense fallback={<LoadingFallback />}>
              <ProfessionalSetup />
            </Suspense>
          } />
          {/* Rota para agendamentos públicos - versão desktop */}
          <Route path="/agenda/:slug" element={
            <Suspense fallback={<LoadingFallback />}>
              {isMobileSubdomain ? <MobileBookingPage /> : <PublicBookingPage />}
            </Suspense>
          } />
          <Route path="agenda/:slug" element={
            <Suspense fallback={<LoadingFallback />}>
              {isMobileSubdomain ? <MobileBookingPage /> : <PublicBookingPage />}
            </Suspense>
          } />
          <Route path="/app/*" element={<AppRoutesWithAutoLogout />} />
          
          {/* Callback OAuth Mercado Pago */}
          <Route path="/app/mercadopago/callback" element={
            <Suspense fallback={<LoadingFallback />}>
              <MercadoPagoCallbackPage />
            </Suspense>
          } />

          {/* Callback OAuth PagBank */}
          <Route path="/app/pagbank/callback" element={
            <Suspense fallback={<LoadingFallback />}>
              <PagBankCallbackPage />
            </Suspense>
          } />
          
          {/* Rotas de Assinatura - Success e Cancel fora do layout */}
          <Route path="/app/subscription/success" element={
            <Suspense fallback={<LoadingFallback />}>
              <SubscriptionSuccessPage />
            </Suspense>
          } />
          <Route path="/app/subscription/cancel" element={
            <Suspense fallback={<LoadingFallback />}>
              <SubscriptionCancelPage />
            </Suspense>
          } />
          
          {/* Rotas do Super Admin */}
          <Route path="/admin/login" element={
            <Suspense fallback={<LoadingFallback />}>
              <SuperAdminLoginPage />
            </Suspense>
          } />
          <Route path="/super-access" element={
            <Suspense fallback={<LoadingFallback />}>
              <EmergencyAccessPage />
            </Suspense>
          } />
          <Route path="/admin/confirm-email" element={
            <Suspense fallback={<LoadingFallback />}>
              <ConfirmSuperAdminPage />
            </Suspense>
          } />
          <Route path="/admin/access" element={
            <Suspense fallback={<LoadingFallback />}>
              <AdminAccess />
            </Suspense>
          } />
          <Route path="/admin/diagnostic" element={
            <Suspense fallback={<LoadingFallback />}>
              <AuthDiagnostic />
            </Suspense>
          } />
          <Route path="/admin/reset-password" element={
            <Suspense fallback={<LoadingFallback />}>
              <ResetPassword />
            </Suspense>
          } />
          <Route path="/admin/dashboard" element={
            <SuperAdminProtectedRoute requiredLevel="full">
              <Suspense fallback={<LoadingFallback />}>
                <SuperAdminDashboardPage />
              </Suspense>
            </SuperAdminProtectedRoute>
          } />
          <Route path="/admin/subscriptions" element={
            <SuperAdminProtectedRoute requiredLevel="full">
              <Suspense fallback={<LoadingFallback />}>
                <SuperAdminSubscriptionsPage />
              </Suspense>
            </SuperAdminProtectedRoute>
          } />
          <Route path="/admin/dashboard-alt" element={
            <Suspense fallback={<LoadingFallback />}>
              <AlternativeDashboardPage />
            </Suspense>
          } />
          
          {/* Rota específica para gestão de clientes do Super Admin */}
          <Route path="/admin/clients" element={
            <SuperAdminProtectedRoute requiredLevel="full">
              <Suspense fallback={<LoadingFallback />}>
                <div className="min-h-screen bg-background p-6">
                  <div className="max-w-7xl mx-auto">
                    <ClientModule />
                  </div>
                </div>
              </Suspense>
            </SuperAdminProtectedRoute>
          } />
          
          {/* Link para acesso ao painel administrativo isolado */}
          <Route path="/admin" element={<Navigate to={SUPER_ADMIN_CONFIG.routes.login} replace />} />
          <Route path="/super-admin" element={<Navigate to={SUPER_ADMIN_CONFIG.routes.login} replace />} />
          <Route path="/test-whatsapp" element={
            <Suspense fallback={<LoadingFallback />}>
              <TestWhatsAppConnection />
            </Suspense>
          } />
          <Route path="/test-reminder-settings" element={
            <Suspense fallback={<LoadingFallback />}>
              <TestReminderSettings />
            </Suspense>
          } />

          {/* Rotas Institucionais */}
          <Route path="/terms" element={
            <Suspense fallback={<LoadingFallback />}>
              <LegalTerms />
            </Suspense>
          } />
          <Route path="/privacy" element={
            <Suspense fallback={<LoadingFallback />}>
              <LegalPrivacy />
            </Suspense>
          } />
          <Route path="/cookies" element={
            <Suspense fallback={<LoadingFallback />}>
              <LegalCookies />
            </Suspense>
          } />
          <Route path="/lgpd" element={
            <Suspense fallback={<LoadingFallback />}>
              <LegalLgpd />
            </Suspense>
          } />
          <Route path="/refunds" element={
            <Suspense fallback={<LoadingFallback />}>
              <LegalRefunds />
            </Suspense>
          } />
          <Route path="/sla" element={
            <Suspense fallback={<LoadingFallback />}>
              <LegalSla />
            </Suspense>
          } />
          <Route path="/coming-soon" element={
            <Suspense fallback={<LoadingFallback />}>
              <ComingSoon />
            </Suspense>
          } />
          <Route path="/careers" element={
            <Suspense fallback={<LoadingFallback />}>
              <CareersPage />
            </Suspense>
          } />
          <Route path="/sobre-nos" element={
            <Suspense fallback={<LoadingFallback />}>
              <AboutPage />
            </Suspense>
          } />
          <Route path="/blog" element={
            <Suspense fallback={<LoadingFallback />}>
              <BlogPage />
            </Suspense>
          } />
          <Route path="/blog/:slug" element={
            <Suspense fallback={<LoadingFallback />}>
              <BlogPostPage />
            </Suspense>
          } />
          <Route path="/help" element={
            <Suspense fallback={<LoadingFallback />}>
              <HelpCenterPage />
            </Suspense>
          } />
          <Route path="/tutorials" element={
            <Suspense fallback={<LoadingFallback />}>
              <TutorialsPage />
            </Suspense>
          } />
          <Route path="/news" element={
            <Suspense fallback={<LoadingFallback />}>
              <NewsPage />
            </Suspense>
          } />
          <Route path="/roadmap" element={
            <Suspense fallback={<LoadingFallback />}>
              <RoadmapPage />
            </Suspense>
          } />
          <Route path="/integrations" element={
            <Suspense fallback={<LoadingFallback />}>
              <IntegrationsPage />
            </Suspense>
          } />
          <Route path="/status" element={<Navigate to="/coming-soon" replace />} />

          {/* Gerenciamento de agendamento via link */}
          <Route path="/appointment/manage" element={
            <Suspense fallback={<LoadingFallback />}>
              <AppointmentManagePage />
            </Suspense>
          } />

          {/* Retorno do Mercado Pago após pagamento com cartão */}
          <Route path="/booking-success" element={
            <Suspense fallback={<LoadingFallback />}>
              <BookingSuccessPage />
            </Suspense>
          } />
          <Route path="/booking-failure" element={
            <Suspense fallback={<LoadingFallback />}>
              <BookingSuccessPage />
            </Suspense>
          } />
          <Route path="/booking-pending" element={
            <Suspense fallback={<LoadingFallback />}>
              <BookingSuccessPage />
            </Suspense>
          } />

          <Route path="*" element={
            <Suspense fallback={<LoadingFallback />}>
              <NotFound />
            </Suspense>
          } />
                  </Routes>
                </NavigationProvider>
              </BrowserRouter>
            </Elements>
          </TooltipProvider>
        </SubscriptionProvider>
      </SuperAdminProvider>
    </AuthProvider>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ErrorBoundary>
      <Suspense fallback={<LoadingFallback />}>
        <AppContent />
      </Suspense>
      <Toaster />
      <Sonner />
    </ErrorBoundary>
  </QueryClientProvider>
);

export default App;
