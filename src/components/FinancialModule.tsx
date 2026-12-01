import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { DollarSign, TrendingUp, TrendingDown, Calendar, Filter, Download, Crown, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { usePlanLimits } from '@/hooks/usePlanLimits';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import PlanUpgrade from './PlanUpgrade';

interface FinancialModuleProps {
  isGlobal?: boolean;
}

const FinancialModule = ({ isGlobal = false }: FinancialModuleProps) => {
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [professionalData, setProfessionalData] = useState<any>(null);
  const [monthlyBookingsCount, setMonthlyBookingsCount] = useState(0);
  const [pendingCashPayments, setPendingCashPayments] = useState<any[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [financialStats, setFinancialStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { planLimits, checkFeatureAccess, isLoading: planLoading } = usePlanLimits(professionalData?.plan);

  useEffect(() => {
    if (!isGlobal && user) {
      fetchProfessionalData();
    }
  }, [user, isGlobal]);

  useEffect(() => {
    if (professionalData?.id) {
      fetchFinancialData();
    }
  }, [professionalData]);

  const fetchProfessionalData = async () => {
    try {
      const { data, error } = await supabase
        .from('professionals')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (error) throw error;
      setProfessionalData(data);
    } catch (error) {
      console.error('Erro ao buscar dados do profissional:', error);
    }
  };

  const fetchFinancialData = async () => {
    if (!professionalData?.id) return;
    
    setIsLoading(true);
    try {
      // Buscar agendamentos do mês atual
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
      const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59).toISOString();
      
      const { data: appointments, error: appointmentsError } = await supabase
        .from('appointments')
        .select(`
          *,
          services:service_id (
            name,
            price
          )
        `)
        .eq('professional_id', professionalData.id)
        .gte('created_at', startOfMonth)
        .lte('created_at', endOfMonth)
        .order('created_at', { ascending: false });

      if (appointmentsError) throw appointmentsError;

      // Calcular estatísticas
      const totalAppointments = appointments?.length || 0;
      const paidAppointments = appointments?.filter(apt => apt.payment_status === 'paid') || [];
      const pendingCash = appointments?.filter(apt => 
        apt.payment_method === 'cash' && apt.payment_status === 'pending'
      ) || [];
      
      const monthlyRevenue = paidAppointments.reduce((sum, apt) => sum + (apt.total_price || 0), 0);
      const uniqueClients = new Set(appointments?.map(apt => apt.client_phone)).size;
      
      setMonthlyBookingsCount(totalAppointments);
      setPendingCashPayments(pendingCash);
      setRecentTransactions(appointments?.slice(0, 10) || []);
      setFinancialStats({
        revenue: monthlyRevenue,
        transactions: totalAppointments,
        clients: uniqueClients,
        paidCount: paidAppointments.length,
        pendingCount: pendingCash.length
      });
      
    } catch (error) {
      console.error('Erro ao buscar dados financeiros:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const confirmCashPayment = async (appointmentId: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ 
          payment_status: 'paid',
          updated_at: new Date().toISOString()
        })
        .eq('id', appointmentId);

      if (error) throw error;
      
      // Atualizar dados após confirmação
      await fetchFinancialData();
      
    } catch (error) {
      console.error('Erro ao confirmar pagamento:', error);
    }
  };

  const handleUpgrade = async (planName: string) => {
    console.log('Upgrade para:', planName);
    // Implementar lógica de upgrade
    setShowUpgrade(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const financialData = isGlobal ? {
    revenue: 'R$ 45.980',
    growth: '+12%',
    transactions: 1247,
    clients: 892
  } : {
    revenue: financialStats ? formatCurrency(financialStats.revenue) : 'R$ 0,00',
    growth: '+8%', // TODO: Calcular crescimento real
    transactions: financialStats?.transactions || 0,
    clients: financialStats?.clients || 0
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return { variant: 'default' as const, className: 'bg-green-100 text-green-800', label: 'Pago' };
      case 'pending':
        return { variant: 'secondary' as const, className: 'bg-yellow-100 text-yellow-800', label: 'Pendente' };
      case 'failed':
        return { variant: 'destructive' as const, className: 'bg-red-100 text-red-800', label: 'Falhou' };
      default:
        return { variant: 'secondary' as const, className: 'bg-gray-100 text-gray-800', label: 'Desconhecido' };
    }
  };

  const transactions = isGlobal ? [
    { id: 1, client: 'Ana Silva - Salão Beleza', amount: 'R$ 150', status: 'Pago', date: '2024-01-20', type: 'subscription' },
    { id: 2, client: 'Carlos Santos - Barbearia', amount: 'R$ 89', status: 'Pendente', date: '2024-01-19', type: 'service' },
    { id: 3, client: 'Maria Costa - Clínica', amount: 'R$ 300', status: 'Pago', date: '2024-01-18', type: 'subscription' },
  ] : recentTransactions.map(transaction => ({
    id: transaction.id,
    client: transaction.client_name,
    service: transaction.services?.name || 'Serviço não especificado',
    amount: formatCurrency(transaction.total_price || 0),
    status: transaction.payment_status || 'pending',
    date: formatDate(transaction.created_at),
    paymentMethod: transaction.payment_method
  }));

  // Verificar se está próximo do limite
  const isNearLimit = planLimits?.monthly_bookings_limit && 
    monthlyBookingsCount >= (planLimits.monthly_bookings_limit * 0.8);
  
  const isAtLimit = planLimits?.monthly_bookings_limit && 
    monthlyBookingsCount >= planLimits.monthly_bookings_limit;

  if (showUpgrade) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Upgrade de Plano</h2>
            <p className="text-gray-600">Escolha o plano ideal para seu negócio</p>
          </div>
          <Button variant="outline" onClick={() => setShowUpgrade(false)}>
            Voltar
          </Button>
        </div>
        <PlanUpgrade 
          currentPlan={professionalData?.plan || 'free'} 
          onUpgrade={handleUpgrade}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {isGlobal ? 'Financeiro Global' : 'Meu Financeiro'}
          </h2>
          <p className="text-gray-600">
            {isGlobal ? 'Visão geral de toda a plataforma' : 'Controle suas receitas e pagamentos'}
          </p>
        </div>
        <div className="flex space-x-2">
          {!isGlobal && (
            <Button variant="outline" size="sm" onClick={() => setShowUpgrade(true)}>
              <Crown className="w-4 h-4 mr-2" />
              Planos
            </Button>
          )}
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 mr-2" />
            Filtros
          </Button>
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Card de Status do Plano (só para não-global) */}
      {!isGlobal && planLimits && (
        <Card className={isAtLimit ? 'border-red-500' : isNearLimit ? 'border-yellow-500' : ''}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <Crown className="w-5 h-5 mr-2 text-green-600" />
                <h3 className="font-semibold">
                  Plano {professionalData?.plan === 'free' ? 'Grátis' : 
                         professionalData?.plan === 'start' ? 'Start' : 'Pro Plus'}
                </h3>
              </div>
              {(isNearLimit || isAtLimit) && (
                <AlertTriangle className={`w-5 h-5 ${isAtLimit ? 'text-red-500' : 'text-yellow-500'}`} />
              )}
            </div>
            
            {planLimits.monthly_bookings_limit && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Agendamentos este mês</span>
                  <span>{monthlyBookingsCount} / {planLimits.monthly_bookings_limit}</span>
                </div>
                <Progress 
                  value={(monthlyBookingsCount / planLimits.monthly_bookings_limit) * 100} 
                  className="h-2"
                />
                {isAtLimit && (
                  <p className="text-red-600 text-sm">
                    Você atingiu o limite do seu plano. Faça upgrade para continuar.
                  </p>
                )}
                {isNearLimit && !isAtLimit && (
                  <p className="text-yellow-600 text-sm">
                    Você está próximo do limite do seu plano.
                  </p>
                )}
              </div>
            )}
            
            <div className="flex flex-wrap gap-2 mt-3">
              <Badge variant={checkFeatureAccess('whatsapp_automation') ? 'default' : 'secondary'}>
                WhatsApp {checkFeatureAccess('whatsapp_automation') ? '✓' : '✗'}
              </Badge>
              <Badge variant={checkFeatureAccess('payment_integration') ? 'default' : 'secondary'}>
                Pagamentos {checkFeatureAccess('payment_integration') ? '✓' : '✗'}
              </Badge>
              <Badge variant={checkFeatureAccess('reminders') ? 'default' : 'secondary'}>
                Lembretes {checkFeatureAccess('reminders') ? '✓' : '✗'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Receita do Mês</p>
                <p className="text-2xl font-bold text-gray-900">{financialData.revenue}</p>
                <p className="text-sm text-green-600">{financialData.growth} vs mês anterior</p>
              </div>
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Transações</p>
                <p className="text-2xl font-bold text-gray-900">{financialData.transactions}</p>
                <p className="text-sm text-blue-600">+15% vs mês anterior</p>
              </div>
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  {isGlobal ? 'Clientes Ativos' : 'Clientes Únicos'}
                </p>
                <p className="text-2xl font-bold text-gray-900">{financialData.clients}</p>
                <p className="text-sm text-purple-600">+5% vs mês anterior</p>
              </div>
              <Calendar className="w-6 h-6 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Taxa de Conversão</p>
                <p className="text-2xl font-bold text-gray-900">94%</p>
                <p className="text-sm text-red-600">-2% vs mês anterior</p>
              </div>
              <TrendingDown className="w-6 h-6 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pagamentos Pendentes em Dinheiro */}
      {!isGlobal && pendingCashPayments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              Pagamentos Pendentes (Dinheiro)
              <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                {pendingCashPayments.length}
              </Badge>
            </CardTitle>
            <CardDescription>
              Confirme os pagamentos em dinheiro para incluí-los no financeiro
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingCashPayments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between p-3 border rounded-lg bg-yellow-50">
                  <div className="flex-1">
                    <div className="font-medium">{payment.client_name}</div>
                    <div className="text-sm text-gray-600">
                      {payment.services?.name || 'Serviço não especificado'} • {formatDate(payment.created_at)}
                    </div>
                    <div className="text-sm font-medium text-green-600">
                      {formatCurrency(payment.total_price || 0)}
                    </div>
                  </div>
                  <Button
                    onClick={() => confirmCashPayment(payment.id)}
                    size="sm"
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Confirmar
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Transações Recentes */}
      <Card>
        <CardHeader>
          <CardTitle>Transações Recentes</CardTitle>
          <CardDescription>
            {isGlobal ? 'Últimas transações de todos os clientes' : 'Seus últimos recebimentos'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium">
                    {isGlobal ? 'Cliente/Negócio' : 'Cliente'}
                  </th>
                  {!isGlobal && <th className="text-left py-3 px-4 font-medium">Serviço</th>}
                  <th className="text-left py-3 px-4 font-medium">Valor</th>
                  <th className="text-left py-3 px-4 font-medium">Status</th>
                  <th className="text-left py-3 px-4 font-medium">Data</th>
                  <th className="text-right py-3 px-4 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={isGlobal ? 5 : 6} className="text-center py-8">
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                        <span className="ml-2">Carregando transações...</span>
                      </div>
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={isGlobal ? 5 : 6} className="text-center py-8 text-gray-500">
                      Nenhuma transação encontrada
                    </td>
                  </tr>
                ) : (
                  transactions.map((transaction) => {
                    const statusBadge = getStatusBadge(transaction.status);
                    return (
                      <tr key={transaction.id} className="border-b border-gray-100">
                        <td className="py-3 px-4 font-medium">{transaction.client}</td>
                        {!isGlobal && <td className="py-3 px-4 text-gray-600">{transaction.service}</td>}
                        <td className="py-3 px-4 font-medium text-green-600">{transaction.amount}</td>
                        <td className="py-3 px-4">
                          <Badge className={statusBadge.className}>
                            {statusBadge.label}
                          </Badge>
                          {!isGlobal && transaction.paymentMethod === 'cash' && transaction.status === 'pending' && (
                            <span className="ml-2 text-xs text-yellow-600">(Dinheiro)</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-gray-600">{transaction.date}</td>
                        <td className="py-3 px-4 text-right">
                          <Button variant="outline" size="sm">
                            Ver Detalhes
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FinancialModule;
