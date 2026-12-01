import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Users, DollarSign, TrendingUp, MessageSquare, Phone, User, Crown, Settings, Bell, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import PlanLimitsCard from './PlanLimitsCard';
import SubscriptionStatusCard from '@/components/subscription/SubscriptionStatusCard';
import DashboardStatsCard from './DashboardStatsCard';
import BillingCycleSummary from './BillingCycleSummary';
import { PaymentSettingsSummary } from '@/components/payment/PaymentSettingsSummary';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useProfessional } from '@/hooks/useProfessional';
import { supabase } from '@/integrations/supabase/client';
import { subDays, format, startOfMonth, endOfMonth, parseISO, isToday, isTomorrow, isYesterday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { LazyEChart } from '@/components/ui/lazy-echarts';
import { calculateSubscriptionCycle } from '@/utils/subscriptionUtils';
import { useEnhancedDashboardMetrics } from '@/hooks/useEnhancedDashboardMetrics';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { usePaymentBlock } from '@/hooks/usePaymentBlock';
import { ProtectedFeature } from '@/components/ProtectedFeature';
import { retrySupabaseCall } from '@/utils/networkUtils';

// Componentes memoizados para evitar re-renders desnecessários
const MemoizedSubscriptionStatusCard = React.memo(SubscriptionStatusCard);
const MemoizedDashboardStatsCard = React.memo(DashboardStatsCard);
const MemoizedBillingCycleSummary = React.memo(BillingCycleSummary);
const MemoizedPlanLimitsCard = React.memo(PlanLimitsCard);
const MemoizedPaymentSettingsSummary = React.memo(PaymentSettingsSummary);
// Removido: alerta local de pagamento para evitar duplicidade com GlobalPaymentAlert no layout

interface ProcessedActivity {
  id: string;
  description: string;
  status: 'success' | 'error' | 'info';
  relativeTime: string;
  errorMessage?: string;
  clientName?: string;
  clientPhone?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  service?: string;
  confirmationCode?: string;
  metadata?: any;
  type: 'whatsapp' | 'general';
}

interface DashboardData {
  chartData: any;
  stats: {
    revenue: number;
    appointments: number;
    clients: number;
    conversionRate: number;
  };
  upcomingAppointments: any[];
  recentActivities: ProcessedActivity[];
  revenueGrowth?: number;
  appointmentGrowth?: number;
  clientGrowth?: number;
  conversionGrowth?: number;
}

interface WhatsAppActivityCardProps {
  activity: ProcessedActivity;
}

const WhatsAppActivityCard: React.FC<WhatsAppActivityCardProps> = ({ activity }) => {
  const isError = activity.status === 'error';

  return (
    <div className={`relative overflow-hidden rounded-xl p-4 border transition-all duration-300 hover:shadow-lg ${isError
      ? 'bg-gradient-to-br from-red-50 to-red-100 border-red-200 hover:border-red-300'
      : 'bg-gradient-to-br from-green-50 to-green-100 border-green-200 hover:border-green-300'
      }`}>
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full flex-shrink-0 ${isError ? 'bg-red-100' : 'bg-green-100'
              }`}>
              <CheckCircle className={`h-4 w-4 ${isError ? 'text-red-600' : 'text-green-600'
                }`} />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-900">
                {activity.description}
              </h4>
              <p className="text-xs text-gray-500 mt-0.5">{activity.relativeTime}</p>
            </div>
          </div>
          <Badge
            variant={isError ? 'destructive' : 'default'}
            className="shadow-sm"
          >
            {activity.status === 'error' ? 'Erro' : 'Enviado'}
          </Badge>
        </div>

        {activity.errorMessage && (
          <div className="mb-3 p-3 bg-red-100 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
              <div>
                <p className="text-xs font-medium text-red-800">Erro detectado</p>
                <p className="text-xs text-red-700 mt-1">{activity.errorMessage}</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3 border border-white/50">
            <div className="flex items-center gap-2 mb-2">
              <User className="h-3 w-3 text-gray-500" />
              <span className="text-xs font-medium text-gray-600">Cliente</span>
            </div>
            <p className="text-sm font-medium text-gray-900 truncate">{activity.clientName}</p>
            <p className="text-xs text-gray-600">{activity.clientPhone}</p>
          </div>

          <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3 border border-white/50">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="h-3 w-3 text-gray-500" />
              <span className="text-xs font-medium text-gray-600">Agendamento</span>
            </div>
            <p className="text-sm font-medium text-gray-900">
              {activity.appointmentDate === 'Data não disponível' && activity.appointmentTime === 'Horário não disponível'
                ? 'Data e horário não disponíveis'
                : activity.appointmentDate === 'Data não disponível'
                  ? `Data não disponível - ${activity.appointmentTime}`
                  : activity.appointmentTime === 'Horário não disponível'
                    ? activity.appointmentDate
                    : `${activity.appointmentDate}`
              }
            </p>
            {activity.appointmentTime !== 'Horário não disponível' && (
              <p className="text-xs text-gray-600">às {activity.appointmentTime}</p>
            )}
          </div>

          <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3 border border-white/50 md:col-span-2">
            <div className="flex items-center gap-2 mb-2">
              <Settings className="h-3 w-3 text-gray-500" />
              <span className="text-xs font-medium text-gray-600">Serviço</span>
            </div>
            <p className="text-sm font-medium text-gray-900">
              {activity.service || 'Serviço não especificado'}
            </p>
          </div>
        </div>

        {activity.confirmationCode && (
          <div className="mt-3 bg-white/80 backdrop-blur-sm rounded-lg p-3 border border-white/50">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-3 w-3 text-green-600" />
              <span className="text-xs font-medium text-gray-600">Código de Confirmação</span>
            </div>
            <p className="text-sm font-mono font-medium text-gray-900">{activity.confirmationCode}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const DashboardNew: React.FC = () => {
  const { user } = useAuth();
  const { professional } = useProfessional();
  const { subscription, planLimits } = useSubscription();

  // Hook para verificar status de pagamento
  const paymentStatus = usePaymentStatus();
  const { isBlocked, shouldShowAlert, overdueStatus, daysOverdue } = usePaymentBlock();

  // NOVA FUNCIONALIDADE: Métricas aprimoradas com service role
  const {
    metrics: cycleMetrics,
    isLoading: metricsLoading,
    error: metricsError,
    refreshMetrics,
    getCycleProgress,
    getWhatsAppUsage,
    getAppointmentUsage,
    getClientsInfo,
    getFinancialInfo,
    getDataQuality,
    hasData: hasMetricsData,
    isHighQuality,
    shouldShowLimitAlert,
    getUsageColor
  } = useEnhancedDashboardMetrics();

  const [dashboardData, setDashboardData] = useState<DashboardData>({
    chartData: { monthlyRevenue: new Array(12).fill(0), monthlyAppointments: new Array(12).fill(0) },
    stats: { revenue: 0, appointments: 0, clients: 0, conversionRate: 0 },
    upcomingAppointments: [],
    recentActivities: []
  });
  const [whatsappData, setWhatsappData] = useState({
    isConnected: false,
    messageCount: 0,
    autoConfirmEnabled: false,
    remindersEnabled: false
  });
  const [isDashboardLoading, setIsDashboardLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [cycleData, setCycleData] = useState<{ formattedEndDate: string; daysRemaining: number } | null>(null);
  const planNameForAlert = overdueStatus?.planName || subscription?.plan_name || 'Plano Atual';
  const amountForAlert = overdueStatus?.amount
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(overdueStatus.amount / 100)
    : (subscription?.price
        ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(subscription.price)
        : 'R$ 0,00');
  const nextBillingForAlert = overdueStatus?.nextBillingDate || paymentStatus.nextBillingDate || '';

  useEffect(() => {
    console.log('Professional data in dashboard:', professional);
    if (professional?.id) {
      console.log('Dashboard will fetch data for professional ID:', professional.id);
      fetchDashboardData();
      setRetryCount(0); // Reset retry count on successful professional load
    } else {
      console.log('No professional ID available for dashboard');
      
      // Auto-retry loading professional data up to 5 times with exponential backoff
      if (retryCount < 5) {
        const retryDelay = Math.min(1000 * Math.pow(2, retryCount), 10000); // Max 10 seconds
        console.log(`Retrying to load professional data (attempt ${retryCount + 1}/5) in ${retryDelay}ms`);
        
        const timeoutId = setTimeout(() => {
          setRetryCount(prev => prev + 1);
        }, retryDelay);
        
        return () => clearTimeout(timeoutId);
      } else {
        // After 5 retries, stop loading state
        console.log('Max retries reached, stopping loading state');
        setIsDashboardLoading(false);
      }
    }
  }, [professional?.id, retryCount]);

  // Calcular dados do ciclo de forma assíncrona
  useEffect(() => {
    const calculateCycleData = async () => {
      if (subscription && planLimits && user?.id) {
        try {
          const cycle = await calculateSubscriptionCycle(subscription, planLimits, user.id);
          setCycleData({
            formattedEndDate: cycle.formattedEndDate,
            daysRemaining: cycle.daysRemaining
          });
        } catch (error) {
          console.error('Erro ao calcular dados do ciclo:', error);
          // Fallback para dados básicos
          setCycleData({
            formattedEndDate: 'Data não disponível',
            daysRemaining: 0
          });
        }
      }
    };

    calculateCycleData();
  }, [subscription, planLimits, user?.id]);

  const getRelativeTime = (timestamp: string) => {
    const date = parseISO(timestamp);
    if (isToday(date)) {
      return `Hoje às ${format(date, 'HH:mm')}`;
    } else if (isYesterday(date)) {
      return `Ontem às ${format(date, 'HH:mm')}`;
    } else {
      return format(date, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR });
    }
  };

  const getEventDescription = (eventType: string, eventData: any) => {
    const descriptions: { [key: string]: string } = {
      'REMINDER_SENT': 'Lembrete enviado via WhatsApp',
      'CONFIRMATION_SENT': 'Confirmação enviada via WhatsApp',
      'MESSAGE_SENT': 'Mensagem enviada via WhatsApp',
      'whatsapp_reminder_sent': 'Lembrete enviado via WhatsApp',
      'whatsapp_confirmation_sent': 'Confirmação enviada via WhatsApp',
      'whatsapp_message_sent': 'Mensagem enviada via WhatsApp',
      'reminder_sent': 'Lembrete enviado via WhatsApp',
      'confirmation_sent': 'Confirmação enviada via WhatsApp',
      'appointment_confirmed': 'Agendamento confirmado',
      'appointment_cancelled': 'Agendamento cancelado',
      'appointment_rescheduled': 'Agendamento reagendado'
    };
    return descriptions[eventType] || eventType;
  };

  const processRecentActivities = (logs: any[], appointments: any[] = []): ProcessedActivity[] => {
    return logs.map(log => {
      // Parse event_data and metadata if they are strings
      let eventData: any = {};
      let metadata: any = {};

      try {
        eventData = typeof log.event_data === 'string' ? JSON.parse(log.event_data) : log.event_data || {};
      } catch (e) {
        console.warn('Failed to parse event_data:', log.event_data);
      }

      try {
        metadata = typeof log.metadata === 'string' ? JSON.parse(log.metadata) : log.metadata || {};
      } catch (e) {
        console.warn('Failed to parse metadata:', log.metadata);
      }

      // metadata pode ter response aninhado com formatted_date/time
      const metaResponse = metadata.response ? {} : metadata;
      const formattedDate = metaResponse.formatted_date || metadata.formatted_date;
      const formattedTime = metaResponse.formatted_time || metadata.formatted_time;

      const isWhatsAppActivity = log.event_type?.includes('REMINDER') ||
        log.event_type?.includes('CONFIRMATION') ||
        log.event_type?.includes('MESSAGE') ||
        log.event_type?.includes('whatsapp') ||
        log.event_type?.includes('reminder') ||
        log.event_type?.includes('confirmation');

      const status = log.error_message ? 'error' :
        log.status === 'success' ? 'success' :
          log.status === 'failed' ? 'error' : 'success';

      // Tentar encontrar o agendamento relacionado pelo appointment_id
      const relatedAppointment = eventData.appointment_id
        ? appointments.find(apt => apt.id === eventData.appointment_id)
        : null;

      // Extrair nome do cliente: event_data > appointment
      const clientName = eventData.client_name?.trim() ||
        relatedAppointment?.client_name ||
        'Cliente não identificado';

      // Extrair telefone: event_data > appointment
      const rawPhone = eventData.phone || relatedAppointment?.client_phone || '';
      const clientPhone = rawPhone
        ? rawPhone
            .replace(/@s\.whatsapp\.net$/, '')
            .replace(/^55(\d{2})(\d{4,5})(\d{4})$/, '+55 $1 $2-$3')
        : 'Telefone não disponível';

      // Extrair data/hora: metadata > appointment
      let appointmentDate = 'Data não disponível';
      let appointmentTime = 'Horário não disponível';

      if (formattedDate) {
        appointmentDate = formattedDate;
      } else if (relatedAppointment?.appointment_date) {
        appointmentDate = format(parseISO(relatedAppointment.appointment_date), "dd/MMMM/yyyy", { locale: ptBR });
      }

      if (formattedTime) {
        appointmentTime = formattedTime.substring(0, 5);
      } else if (relatedAppointment?.appointment_time) {
        appointmentTime = relatedAppointment.appointment_time.substring(0, 5);
      }

      // Extrair serviço: event_data > metadata > appointment
      const serviceName = eventData.service_name ||
        eventData.service ||
        metadata.service_name ||
        relatedAppointment?.service_name ||
        null;

      return {
        id: log.id,
        description: getEventDescription(log.event_type, eventData),
        status,
        relativeTime: getRelativeTime(log.created_at),
        errorMessage: log.error_message,
        clientName,
        clientPhone,
        appointmentDate,
        appointmentTime,
        service: serviceName,
        confirmationCode: eventData.confirmation_code,
        metadata: { ...eventData, ...metadata },
        type: isWhatsAppActivity ? 'whatsapp' : 'general'
      };
    });
  };

  const fetchDashboardData = async () => {
    try {
      setIsDashboardLoading(true);

      // Fetch appointments for the entire current year for 12-month chart
      const currentYear = new Date().getFullYear();
      const yearStart = `${currentYear}-01-01`;
      const yearEnd = `${currentYear}-12-31`;

      console.log('Fetching appointments for professional:', professional?.id);

      const { data: appointments, error: appointmentsError } = await retrySupabaseCall(() => 
        supabase
          .from('appointments')
          .select('*, services(name)')
          .eq('professional_id', professional?.id)
          .gte('appointment_date', yearStart)
          .lte('appointment_date', yearEnd)
          .order('appointment_date', { ascending: false })
      );

      // Normalize service_name from join for main appointments array
      const normalizedAppointments = (appointments || []).map((apt: any) => ({
        ...apt,
        service_name: apt.services?.name || apt.service_name || null
      }));

      console.log('Appointments query result:', { appointments: normalizedAppointments?.length || 0, error: appointmentsError });

      if (appointmentsError) {
        console.error('Error fetching appointments:', appointmentsError);
        // Don't throw - continue with empty data
      }

      // Fetch automation logs
      const { data: automationLogs, error: logsError } = await retrySupabaseCall(() => 
        supabase
          .from('automation_logs')
          .select('*')
          .eq('professional_id', professional?.id)
          .order('created_at', { ascending: false })
          .limit(10)
      );

      if (logsError) {
        console.error('Error fetching automation logs:', logsError);
      }

      // Buscar appointments referenciados nos logs que podem não estar no array do ano atual
      let allAppointments = [...normalizedAppointments];
      if (automationLogs && automationLogs.length > 0) {
        const logAppointmentIds = automationLogs
          .map(log => {
            try {
              const data = typeof log.event_data === 'string' ? JSON.parse(log.event_data) : log.event_data || {};
              return data.appointment_id;
            } catch { return null; }
          })
          .filter(Boolean);

        const missingIds = logAppointmentIds.filter(id => !allAppointments.find(apt => apt.id === id));

        if (missingIds.length > 0) {
          const { data: extraAppointments } = await supabase
            .from('appointments')
            .select('id, client_name, client_phone, appointment_date, appointment_time, service_id, services(name)')
            .in('id', missingIds);
          if (extraAppointments) {
            // Normalize service_name from join
            const normalized = extraAppointments.map((apt: any) => ({
              ...apt,
              service_name: apt.services?.name || apt.service_name || null
            }));
            allAppointments = [...allAppointments, ...normalized];
          }
        }
      }

      // Fetch WhatsApp connection status
      const { data: whatsappConnection, error: connectionError } = await retrySupabaseCall(() => 
        supabase
          .from('whatsapp_connection')
          .select('status')
          .eq('professional_id', professional?.id)
          .single()
      );

      if (connectionError) {
        console.error('Error fetching WhatsApp connection:', connectionError);
        // Don't throw - continue with default data
      }

      // Fetch WhatsApp configs
      const { data: whatsappConfig, error: configError } = await retrySupabaseCall(() => 
        supabase
          .from('whatsapp_configs')
          .select('confirmation_enabled, is_active')
          .eq('professional_id', professional?.id)
          .single()
      );

      if (configError) {
        console.error('Error fetching WhatsApp config:', configError);
        // Don't throw - continue with default data
      }

      // Fetch reminder settings from reminder_settings table
      const { data: reminderSettings, error: reminderError } = await retrySupabaseCall(() => 
        supabase
          .from('reminder_settings')
          .select('is_active')
          .eq('professional_id', professional?.id)
          .single()
      );

      if (reminderError) {
        console.error('Error fetching reminder settings:', reminderError);
        // Don't throw - continue with default data
      }

      // Count sent messages from automation_logs
      const { count: messageCount } = await retrySupabaseCall(() => 
        supabase
          .from('automation_logs')
          .select('*', { count: 'exact', head: true })
          .eq('professional_id', professional?.id)
          .eq('event_type', 'confirmation')
          .gte('created_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString())
      );

      // Use plan limits data for message count to match PlanSummaryCard
      const whatsappMessageCount = messageCount || 0;

      setWhatsappData({
        isConnected: whatsappConnection?.status === 'connected',
        messageCount: whatsappMessageCount,
        autoConfirmEnabled: whatsappConfig?.confirmation_enabled || false,
        remindersEnabled: reminderSettings?.is_active || false
      });

      // Process monthly data
      const monthlyData = processMonthlyData(normalizedAppointments);
      console.log('Monthly data processed:', monthlyData);
      console.log('Appointments data:', normalizedAppointments?.length || 0, 'appointments');

      // Calculate current month stats
      const currentMonth = new Date();
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(currentMonth);

      // Calculate previous month stats
      const previousMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
      const prevMonthStart = startOfMonth(previousMonth);
      const prevMonthEnd = endOfMonth(previousMonth);

      const currentMonthAppointments = normalizedAppointments.filter(apt => {
        const aptDate = parseISO(apt.appointment_date);
        return aptDate >= monthStart && aptDate <= monthEnd;
      });

      const previousMonthAppointments = normalizedAppointments.filter(apt => {
        const aptDate = parseISO(apt.appointment_date);
        return aptDate >= prevMonthStart && aptDate <= prevMonthEnd;
      });

      const revenue = currentMonthAppointments.reduce((sum, apt) => sum + (apt.total_price || apt.price || 0), 0);

      // Use plan limits data for appointment count to match PlanSummaryCard
      const appointmentCount = currentMonthAppointments.length;

      const uniqueClients = new Set(currentMonthAppointments.map(apt => apt.client_id || apt.client_name)).size;
      const conversionRate = appointmentCount > 0 ? (appointmentCount / (appointmentCount + 5)) * 100 : 0;

      // Calculate previous month stats for comparison
      const prevRevenue = previousMonthAppointments.reduce((sum, apt) => sum + (apt.total_price || apt.price || 0), 0);
      const prevAppointmentCount = previousMonthAppointments.length;
      const prevUniqueClients = new Set(previousMonthAppointments.map(apt => apt.client_id || apt.client_name)).size;
      const prevConversionRate = prevAppointmentCount > 0 ? (prevAppointmentCount / (prevAppointmentCount + 5)) * 100 : 0;

      // Calculate growth percentages
      const revenueGrowth = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0;

      // For appointment growth, use a more realistic calculation based on plan limits
      // If we have plan limits data, calculate growth based on the difference from previous period
      const appointmentGrowth = prevAppointmentCount > 0 ? ((appointmentCount - prevAppointmentCount) / prevAppointmentCount) * 100 :
        (appointmentCount > 0 ? 100 : 0); // If no previous data but current appointments exist, show 100% growth
      const clientGrowth = prevUniqueClients > 0 ? ((uniqueClients - prevUniqueClients) / prevUniqueClients) * 100 : 0;
      const conversionGrowth = prevConversionRate > 0 ? ((conversionRate - prevConversionRate) / prevConversionRate) * 100 : 0;

      // Process upcoming appointments
      const upcoming = normalizedAppointments
        .filter(apt => new Date(apt.appointment_date) > new Date())
        .slice(0, 5)
        .map(apt => ({
          ...apt,
          formattedDate: format(parseISO(apt.appointment_date), "dd 'de' MMMM", { locale: ptBR }),
          formattedTime: apt.appointment_time
        }));

      // Process recent activities
      const processedActivities = (automationLogs || []).map(log => {
        let description = 'Atividade de automação';
        let status = 'info';

        switch (log.event_type) {
          case 'appointment_created':
            description = 'Novo agendamento criado';
            status = 'success';
            break;
          case 'reminder_sent':
            description = 'Lembrete enviado ao cliente';
            status = 'info';
            break;
          case 'whatsapp_message':
            description = 'Mensagem WhatsApp enviada';
            status = 'success';
            break;
          default:
            description = log.event_type || 'Atividade de automação';
        }

        return {
          id: log.id,
          description,
          timestamp: log.created_at,
          status,
          relativeTime: getRelativeTime(log.created_at)
        };
      });

      // Process recent activities using the new function
      const recentActivities = processRecentActivities(automationLogs || [], allAppointments).slice(0, 6);
      console.log('Processed recent activities:', recentActivities);

      console.log('Setting dashboard data with chartData:', monthlyData);

      setDashboardData({
        chartData: monthlyData,
        stats: {
          revenue,
          appointments: appointmentCount,
          clients: uniqueClients,
          conversionRate
        },
        upcomingAppointments: upcoming,
        recentActivities,
        revenueGrowth,
        appointmentGrowth,
        clientGrowth,
        conversionGrowth
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setIsDashboardLoading(false);
    }
  };

  const processMonthlyData = (appointments: any[]) => {
    const monthlyRevenue = new Array(12).fill(0);
    const monthlyAppointments = new Array(12).fill(0);

    // Get current year
    const currentYear = new Date().getFullYear();

    appointments.forEach(apt => {
      const aptDate = parseISO(apt.appointment_date);
      // Only include appointments from current year
      if (aptDate.getFullYear() === currentYear) {
        const month = aptDate.getMonth();
        monthlyRevenue[month] += apt.total_price || apt.price || 0;
        monthlyAppointments[month] += 1;
      }
    });

    return { monthlyRevenue, monthlyAppointments };
  };



  const getChartOptions = (data: any) => ({
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      }
    },
    legend: {
      data: ['Receita', 'Agendamentos']
    },
    xAxis: {
      type: 'category',
      data: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
    },
    yAxis: [
      {
        type: 'value',
        name: 'Receita (R$)',
        position: 'left'
      },
      {
        type: 'value',
        name: 'Agendamentos',
        position: 'right'
      }
    ],
    series: [
      {
        name: 'Receita',
        type: 'bar',
        data: data.monthlyRevenue,
        itemStyle: {
          color: '#3b82f6'
        }
      },
      {
        name: 'Agendamentos',
        type: 'line',
        yAxisIndex: 1,
        data: data.monthlyAppointments,
        itemStyle: {
          color: '#10b981'
        }
      }
    ]
  });

  if (isDashboardLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Show message when no professional data is available
  if (!professional?.id) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-gray-400 mb-4">
            <User className="h-16 w-16 mx-auto mb-4" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Perfil Profissional Não Encontrado
          </h3>
          <p className="text-gray-500 mb-4">
            Não foi possível carregar os dados do seu perfil profissional.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Recarregar Página
          </button>
        </div>
      </div>
    );
  }

  console.log('Rendering dashboard with chartData:', dashboardData.chartData);

  return (
    <div className="space-y-6">
      {/* Alerta removido: GlobalPaymentAlert já cobre o aviso de bloqueio/atraso */}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <ProtectedFeature feature="view_analytics">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Receita do Mês</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                R$ {dashboardData.stats.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground">
                <TrendingUp className="inline h-3 w-3 mr-1" />
                {dashboardData.revenueGrowth > 0 ? '+' : ''}{dashboardData.revenueGrowth?.toFixed(1) || 0}% em relação ao mês anterior
              </p>
            </CardContent>
          </Card>
        </ProtectedFeature>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Agendamentos</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.stats.appointments}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              {dashboardData.appointmentGrowth > 0 ? '+' : ''}{dashboardData.appointmentGrowth?.toFixed(1) || 0}% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clientes Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.stats.clients}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              {dashboardData.clientGrowth > 0 ? '+' : ''}{dashboardData.clientGrowth?.toFixed(1) || 0}% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Conversão</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.stats.conversionRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              {dashboardData.conversionGrowth > 0 ? '+' : ''}{dashboardData.conversionGrowth?.toFixed(1) || 0}% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Small Cards - Cards menores organizados acima */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Subscription Status Card */}
        <SubscriptionStatusCard />

        {/* Plan Summary Card - ATUALIZADO com métricas do ciclo */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resumo do Plano</CardTitle>
            <Crown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{subscription?.plan_name || planLimits?.plan_name || 'Plano Básico'}</div>
            <p className="text-xs text-muted-foreground mb-3">
              {(() => {
                const cycleProgress = getCycleProgress();
                if (hasMetricsData && cycleProgress) {
                  return `${cycleProgress.daysRemaining} dias restantes no ciclo`;
                }
                if (cycleData) {
                  return `Válido até ${cycleData.formattedEndDate}`;
                }
                return 'Carregando dados do ciclo...';
              })()}
            </p>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Agendamentos no ciclo</span>
                <span className="font-medium">
                  {(() => {
                    const appointmentUsage = getAppointmentUsage();
                    if (hasMetricsData && appointmentUsage) {
                      return `${appointmentUsage.used}/${appointmentUsage.limit}`;
                    }
                    return `${dashboardData.stats.appointments}/${planLimits?.appointments_limit || 100}`;
                  })()}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{
                    width: `${(() => {
                      const appointmentUsage = getAppointmentUsage();
                      if (hasMetricsData && appointmentUsage) {
                        return Math.min(appointmentUsage.percentage, 100);
                      }
                      return Math.min((dashboardData.stats.appointments / (planLimits?.appointments_limit || 100)) * 100, 100);
                    })()}%`
                  }}
                ></div>
              </div>

              {/* Mostrar progresso do ciclo se disponível */}
              {hasMetricsData && getCycleProgress() && (
                <div className="mt-2 pt-2 border-t border-gray-100">
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Progresso do ciclo</span>
                    <span>{getCycleProgress()?.percentage}%</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* WhatsApp Status Card - ATUALIZADO com métricas do ciclo */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">WhatsApp</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2 mb-3">
              {whatsappData.isConnected ? (
                <>
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="text-sm font-medium text-green-600">Conectado</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-red-600" />
                  <span className="text-sm font-medium text-red-600">Desconectado</span>
                </>
              )}
            </div>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>Mensagens no ciclo</span>
                <span className="font-medium">
                  {(() => {
                    const whatsappUsage = getWhatsAppUsage();
                    if (hasMetricsData && whatsappUsage) {
                      return `${whatsappUsage.used}/${whatsappUsage.limit}`;
                    }
                    return `${whatsappData.messageCount}/${planLimits?.whatsapp_messages_limit || 500}`;
                  })()}
                </span>
              </div>

              {/* Mostrar confirmações se disponível */}
              {hasMetricsData && getWhatsAppUsage()?.confirmations > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">↳ Confirmações</span>
                  <span className="font-medium text-blue-600">{getWhatsAppUsage()?.confirmations}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Confirmações automáticas</span>
                <Badge variant={whatsappData.autoConfirmEnabled ? "default" : "secondary"} className="text-xs">
                  {whatsappData.autoConfirmEnabled ? 'Ativo' : 'Inativo'}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span>Lembretes</span>
                <Badge variant={whatsappData.remindersEnabled ? "default" : "secondary"} className="text-xs">
                  {whatsappData.remindersEnabled ? 'Ativo' : 'Inativo'}
                </Badge>
              </div>

              {/* Barra de progresso para WhatsApp */}
              {hasMetricsData && getWhatsAppUsage() && getWhatsAppUsage()!.limit > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-100">
                  <div className="w-full bg-gray-200 rounded-full h-1">
                    <div
                      className="bg-green-600 h-1 rounded-full"
                      style={{ width: `${Math.min(getWhatsAppUsage()!.percentage, 100)}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Uso do limite</span>
                    <span>{getWhatsAppUsage()?.percentage}%</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Notifications Settings Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Notificações</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="h-4 w-4 text-green-600" />
                  <span className="text-sm">WhatsApp</span>
                </div>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">Email</span>
                </div>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Phone className="h-4 w-4 text-orange-600" />
                  <span className="text-sm">SMS</span>
                </div>
                <XCircle className="h-4 w-4 text-gray-400" />
              </div>
              <button className="w-full mt-2 text-xs text-blue-600 hover:text-blue-800">
                Configurar notificações
              </button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dashboard Statistics - Estatísticas principais */}
      <div className="space-y-6">
        {/* Estatísticas de uso */}
        <DashboardStatsCard />
        
        {/* Resumo do ciclo de cobrança */}
        <BillingCycleSummary />
      </div>

      {/* Large Cards - Cards maiores organizados abaixo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {/* Plan Limits Card */}
        <PlanLimitsCard />

        {/* Payment Settings Summary Card */}
        <PaymentSettingsSummary professionalId={professional?.id || ''} />
      </div>

      {/* Chart and Activities - Receita e Agendamentos em largura total */}
      <ProtectedFeature feature="view_analytics">
        <Card>
          <CardHeader>
            <CardTitle>Receita e Agendamentos</CardTitle>
            <CardDescription>Visão geral dos últimos 12 meses</CardDescription>
          </CardHeader>
          <CardContent>
            <div style={{ height: '300px' }}>
              <LazyEChart
                options={getChartOptions(dashboardData.chartData)}
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          </CardContent>
        </Card>
      </ProtectedFeature>

      {/* Upcoming Appointments and Activities - Agora em grid de 2 colunas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Próximos Agendamentos</CardTitle>
            <CardDescription>Agendamentos confirmados para os próximos dias</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData.upcomingAppointments.length > 0 ? (
                dashboardData.upcomingAppointments.map((appointment) => (
                  <div key={appointment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Calendar className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="text-sm font-medium">{appointment.client_name}</p>
                        <p className="text-xs text-gray-500">{appointment.service_name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{appointment.formattedDate}</p>
                      <p className="text-xs text-gray-500">{appointment.formattedTime}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">
                  Nenhum agendamento próximo encontrado
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle>Atividades Recentes</CardTitle>
            <CardDescription>Últimas atividades do sistema de automação</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData.recentActivities.length > 0 ? (
                dashboardData.recentActivities.map((activity) => (
                  <div key={activity.id}>
                    {activity.type === 'whatsapp' ? (
                      <WhatsAppActivityCard activity={activity} />
                    ) : (
                      <div className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all duration-300 hover:border-gray-300">
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-full flex-shrink-0 ${activity.status === 'success' ? 'bg-green-100' :
                            activity.status === 'error' ? 'bg-red-100' :
                              'bg-yellow-100'
                            }`}>
                            {activity.status === 'success' ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : activity.status === 'error' ? (
                              <XCircle className="h-4 w-4 text-red-600" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-yellow-600" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-medium text-gray-900">
                                {activity.description}
                              </h4>
                              <Badge variant={activity.status === 'success' ? 'default' : activity.status === 'error' ? 'destructive' : 'secondary'}>
                                {activity.status === 'success' ? 'Sucesso' : activity.status === 'error' ? 'Erro' : 'Info'}
                              </Badge>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">{activity.relativeTime}</p>
                            {activity.errorMessage && (
                              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                                {activity.errorMessage}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-sm text-gray-500">Nenhuma atividade recente</p>
                  <p className="text-xs text-gray-400 mt-1">As atividades do sistema aparecerão aqui</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardNew;
