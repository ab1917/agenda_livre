import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/singletonClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, RefreshCw, CheckCircle, XCircle, AlertTriangle, ChevronLeft } from 'lucide-react';
import { formatPrice } from '@/config/stripe';
import { useNavigate } from 'react-router-dom';

interface Subscription {
  id: string;
  user_id: string;
  stripe_subscription_id: string;
  plan_id: string;
  status: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
  user_email?: string;
  user_name?: string;
}

interface Payment {
  id: string;
  user_id: string;
  subscription_id: string;
  stripe_payment_intent_id: string;
  stripe_invoice_id: string;
  amount: number;
  currency: string;
  status: string;
  payment_method_type: string;
  created_at: string;
  user_email?: string;
  user_name?: string;
}

const SuperAdminSubscriptionsPage: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoadingSubscriptions, setIsLoadingSubscriptions] = useState(true);
  const [isLoadingPayments, setIsLoadingPayments] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Carregar assinaturas
  const fetchSubscriptions = async () => {
    setIsLoadingSubscriptions(true);
    setError(null);

    try {
      // Buscar assinaturas com informações do usuário
      const { data, error } = await supabase
        .from('subscriptions')
        .select(`
          *,
          users:user_id (
            email,
            raw_user_meta_data
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Formatar dados para exibição
      const formattedData = data.map((item: any) => ({
        ...item,
        user_email: item.users?.email || 'N/A',
        user_name: item.users?.raw_user_meta_data?.name || 'N/A',
      }));

      setSubscriptions(formattedData);
    } catch (err: any) {
      console.error('Erro ao buscar assinaturas:', err);
      setError('Não foi possível carregar as assinaturas.');
    } finally {
      setIsLoadingSubscriptions(false);
    }
  };

  // Carregar histórico de pagamentos
  const fetchPayments = async () => {
    setIsLoadingPayments(true);
    setError(null);

    try {
      // Buscar pagamentos com informações do usuário
      const { data, error } = await supabase
        .from('payment_history')
        .select(`
          *,
          users:user_id (
            email,
            raw_user_meta_data
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Formatar dados para exibição
      const formattedData = data.map((item: any) => ({
        ...item,
        user_email: item.users?.email || 'N/A',
        user_name: item.users?.raw_user_meta_data?.name || 'N/A',
      }));

      setPayments(formattedData);
    } catch (err: any) {
      console.error('Erro ao buscar histórico de pagamentos:', err);
      setError('Não foi possível carregar o histórico de pagamentos.');
    } finally {
      setIsLoadingPayments(false);
    }
  };

  // Carregar dados ao montar o componente
  useEffect(() => {
    fetchSubscriptions();
    fetchPayments();
  }, []);

  // Filtrar assinaturas com base na pesquisa
  const filteredSubscriptions = subscriptions.filter(
    (sub) =>
      sub.user_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.plan_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.status.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filtrar pagamentos com base na pesquisa
  const filteredPayments = payments.filter(
    (payment) =>
      payment.user_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payment.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payment.status.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Formatar data para exibição
  const formatDate = (dateString: string) => {
    if (!dateString) {
      console.warn('Data não fornecida');
      return 'Data não disponível';
    }
    
    const date = new Date(dateString);
    
    // Verificar se a data é válida
    if (isNaN(date.getTime())) {
      console.error('Data inválida:', dateString);
      return 'Data inválida';
    }
    
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  // Renderizar badge de status
  const renderStatusBadge = (status: string, cancelAtPeriodEnd?: boolean) => {
    if (status === 'active' && !cancelAtPeriodEnd) {
      return (
        <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
          <CheckCircle className="h-3 w-3 mr-1" /> Ativa
        </Badge>
      );
    } else if (status === 'active' && cancelAtPeriodEnd) {
      return (
        <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-200">
          <AlertTriangle className="h-3 w-3 mr-1" /> Cancelamento agendado
        </Badge>
      );
    } else if (['past_due', 'incomplete'].includes(status)) {
      return (
        <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">
          <AlertTriangle className="h-3 w-3 mr-1" /> Problema
        </Badge>
      );
    } else if (status === 'canceled') {
      return (
        <Badge variant="outline" className="bg-gray-100 text-gray-800 border-gray-200">
          <XCircle className="h-3 w-3 mr-1" /> Cancelada
        </Badge>
      );
    } else if (status === 'succeeded') {
      return (
        <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
          <CheckCircle className="h-3 w-3 mr-1" /> Sucesso
        </Badge>
      );
    } else if (status === 'failed') {
      return (
        <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">
          <XCircle className="h-3 w-3 mr-1" /> Falha
        </Badge>
      );
    } else {
      return (
        <Badge variant="outline">
          {status}
        </Badge>
      );
    }
  };

  return (
    <div className="container py-8 max-w-7xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Gerenciamento de Assinaturas</h1>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por email, nome ou status..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          onClick={() => {
            fetchSubscriptions();
            fetchPayments();
          }}
          disabled={isLoadingSubscriptions || isLoadingPayments}
        >
          {(isLoadingSubscriptions || isLoadingPayments) ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Atualizar
        </Button>
      </div>

      {error && (
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardContent className="p-4">
            <p className="text-red-800">{error}</p>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="subscriptions">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="subscriptions">Assinaturas</TabsTrigger>
          <TabsTrigger value="payments">Histórico de Pagamentos</TabsTrigger>
        </TabsList>

        <TabsContent value="subscriptions">
          <Card>
            <CardHeader>
              <CardTitle>Assinaturas</CardTitle>
              <CardDescription>
                Lista de todas as assinaturas de usuários
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingSubscriptions ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : filteredSubscriptions.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Usuário</TableHead>
                        <TableHead>Plano</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Início</TableHead>
                        <TableHead>Próxima cobrança</TableHead>
                        <TableHead>ID Stripe</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSubscriptions.map((sub) => (
                        <TableRow key={sub.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{sub.user_name}</div>
                              <div className="text-sm text-muted-foreground">{sub.user_email}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{sub.plan_id}</Badge>
                          </TableCell>
                          <TableCell>
                            {renderStatusBadge(sub.status, sub.cancel_at_period_end)}
                          </TableCell>
                          <TableCell>{formatDate(sub.current_period_start)}</TableCell>
                          <TableCell>{formatDate(sub.current_period_end)}</TableCell>
                          <TableCell>
                            <span className="text-xs font-mono">{sub.stripe_subscription_id}</span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Nenhuma assinatura encontrada.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Pagamentos</CardTitle>
              <CardDescription>
                Registro de todas as transações de pagamento
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingPayments ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : filteredPayments.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Usuário</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Método</TableHead>
                        <TableHead>ID Pagamento</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPayments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{payment.user_name}</div>
                              <div className="text-sm text-muted-foreground">{payment.user_email}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {formatPrice(payment.amount)}
                          </TableCell>
                          <TableCell>
                            {renderStatusBadge(payment.status)}
                          </TableCell>
                          <TableCell>{formatDate(payment.created_at)}</TableCell>
                          <TableCell>{payment.payment_method_type}</TableCell>
                          <TableCell>
                            <span className="text-xs font-mono">{payment.stripe_payment_intent_id}</span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Nenhum pagamento encontrado.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SuperAdminSubscriptionsPage;
