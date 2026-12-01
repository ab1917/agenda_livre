import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, RefreshCw, Search, Filter, Download, CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-react';
import { supabase as supabaseClient } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { PaymentStatus } from './PaymentStatus';

interface PaymentAdminPanelProps {
  professionalId: string;
}

export function PaymentAdminPanel({ professionalId }: PaymentAdminPanelProps) {
  const [activeTab, setActiveTab] = useState<string>('transactions');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [payments, setPayments] = useState<any[]>([]);
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<string | null>(null);
  
  // Filtros
  const [filters, setFilters] = useState({
    status: '',
    provider: '',
    dateFrom: '',
    dateTo: '',
    search: ''
  });
  
  // Paginação
  const [pagination, setPagination] = useState({
    page: 0,
    pageSize: 10,
    total: 0
  });

  // Carregar dados
  useEffect(() => {
    loadData();
  }, [professionalId, activeTab, pagination.page, pagination.pageSize, filters]);

  // Função para carregar dados
  const loadData = async () => {
    if (!professionalId) return;
    
    setIsLoading(true);
    
    try {
      // Calcular offset para paginação
      const offset = pagination.page * pagination.pageSize;
      
      // Construir query base
      let query;
      
      if (activeTab === 'transactions') {
        query = supabaseClient
          .from('payments')
          .select('*, appointments(id, client_name, appointment_date, appointment_time)', { count: 'exact' })
          .eq('professional_id', professionalId)
          .order('created_at', { ascending: false });
          
        // Aplicar filtros
        if (filters.status) {
          query = query.eq('status', filters.status);
        }
        
        if (filters.provider) {
          query = query.eq('provider', filters.provider);
        }
        
        if (filters.dateFrom) {
          query = query.gte('created_at', filters.dateFrom);
        }
        
        if (filters.dateTo) {
          query = query.lte('created_at', filters.dateTo);
        }
        
        if (filters.search) {
          query = query.or(`external_payment_id.ilike.%${filters.search}%,id.ilike.%${filters.search}%`);
        }
        
        // Aplicar paginação
        const { data, error, count } = await query
          .range(offset, offset + pagination.pageSize - 1);
          
        if (error) throw error;
        
        setPayments(data || []);
        setPagination(prev => ({ ...prev, total: count || 0 }));
      } else if (activeTab === 'webhooks') {
        // Buscar webhooks relacionados aos pagamentos do profissional
        const { data: professionalPayments, error: paymentsError } = await supabaseClient
          .from('payments')
          .select('id')
          .eq('professional_id', professionalId);
          
        if (paymentsError) throw paymentsError;
        
        const paymentIds = professionalPayments?.map(p => p.id) || [];
        
        if (paymentIds.length === 0) {
          setWebhooks([]);
          setPagination(prev => ({ ...prev, total: 0 }));
          return;
        }
        
        query = supabaseClient
          .from('payment_webhooks')
          .select('*', { count: 'exact' })
          .eq('provider', filters.provider || 'pagbank') // Filtro padrão se não especificado
          .order('created_at', { ascending: false });
          
        // Aplicar filtros
        if (filters.dateFrom) {
          query = query.gte('created_at', filters.dateFrom);
        }
        
        if (filters.dateTo) {
          query = query.lte('created_at', filters.dateTo);
        }
        
        // Aplicar paginação
        const { data, error, count } = await query
          .range(offset, offset + pagination.pageSize - 1);
          
        if (error) throw error;
        
        setWebhooks(data || []);
        setPagination(prev => ({ ...prev, total: count || 0 }));
      } else if (activeTab === 'logs') {
        // Buscar logs relacionados aos pagamentos do profissional
        if (selectedPayment) {
          query = supabaseClient
            .from('payment_logs')
            .select('*', { count: 'exact' })
            .eq('payment_id', selectedPayment)
            .order('created_at', { ascending: false });
            
          // Aplicar filtros
          if (filters.dateFrom) {
            query = query.gte('created_at', filters.dateFrom);
          }
          
          if (filters.dateTo) {
            query = query.lte('created_at', filters.dateTo);
          }
          
          // Aplicar paginação
          const { data, error, count } = await query
            .range(offset, offset + pagination.pageSize - 1);
            
          if (error) throw error;
          
          setLogs(data || []);
          setPagination(prev => ({ ...prev, total: count || 0 }));
        } else {
          setLogs([]);
          setPagination(prev => ({ ...prev, total: 0 }));
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar os dados de pagamento.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Função para atualizar dados
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  };

  // Função para exportar dados
  const handleExport = () => {
    try {
      let dataToExport: any[] = [];
      let filename = '';
      
      if (activeTab === 'transactions') {
        dataToExport = payments.map(p => ({
          ID: p.id,
          'ID Externo': p.external_payment_id || '',
          Provedor: p.provider,
          Valor: p.amount,
          Status: p.status,
          'Método': p.payment_method || '',
          'Data': new Date(p.created_at).toLocaleString(),
          'Cliente': p.appointments?.client_name || '',
          'Data Agendamento': p.appointments?.appointment_date || '',
          'Hora Agendamento': p.appointments?.appointment_time || ''
        }));
        filename = 'pagamentos';
      } else if (activeTab === 'webhooks') {
        dataToExport = webhooks.map(w => ({
          ID: w.id,
          Provedor: w.provider,
          Processado: w.processed ? 'Sim' : 'Não',
          'Erro': w.error_message || '',
          'Data': new Date(w.created_at).toLocaleString()
        }));
        filename = 'webhooks';
      } else if (activeTab === 'logs') {
        dataToExport = logs.map(l => ({
          ID: l.id,
          'ID Pagamento': l.payment_id,
          'Tipo': l.event_type,
          'Data': new Date(l.created_at).toLocaleString()
        }));
        filename = 'logs';
      }
      
      // Converter para CSV
      const headers = Object.keys(dataToExport[0] || {}).join(',');
      const rows = dataToExport.map(obj => Object.values(obj).map(v => `"${v}"`).join(','));
      const csv = [headers, ...rows].join('\n');
      
      // Criar blob e link para download
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Erro ao exportar dados:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível exportar os dados.',
        variant: 'destructive'
      });
    }
  };

  // Função para renderizar status
  const renderStatus = (status: string) => {
    switch (status) {
      case 'paid':
        return (
          <Badge variant="success" className="flex items-center">
            <CheckCircle className="h-3 w-3 mr-1" />
            Pago
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="destructive" className="flex items-center">
            <XCircle className="h-3 w-3 mr-1" />
            Falhou
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="outline" className="flex items-center">
            <AlertCircle className="h-3 w-3 mr-1" />
            Cancelado
          </Badge>
        );
      case 'pending':
      default:
        return (
          <Badge variant="secondary" className="flex items-center">
            <Clock className="h-3 w-3 mr-1" />
            Pendente
          </Badge>
        );
    }
  };

  // Função para renderizar método de pagamento
  const renderPaymentMethod = (method: string) => {
    switch (method) {
      case 'credit_card':
        return 'Cartão de Crédito';
      case 'pix':
        return 'PIX';
      case 'boleto':
        return 'Boleto';
      case 'cash':
        return 'Dinheiro';
      default:
        return method || 'Não especificado';
    }
  };

  // Função para renderizar provedor
  const renderProvider = (provider: string) => {
    switch (provider) {
      case 'pagbank':
        return 'PagBank';
      case 'mercadopago':
        return 'Mercado Pago';
      default:
        return provider;
    }
  };

  // Função para formatar data
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  // Função para lidar com mudança de página
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  // Função para lidar com mudança de filtros
  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 0 })); // Resetar página ao filtrar
  };

  // Função para limpar filtros
  const handleClearFilters = () => {
    setFilters({
      status: '',
      provider: '',
      dateFrom: '',
      dateTo: '',
      search: ''
    });
    setPagination(prev => ({ ...prev, page: 0 }));
  };

  // Função para verificar status de pagamento
  const handleCheckPaymentStatus = async (paymentId: string) => {
    try {
      setIsRefreshing(true);
      
      // Chamar função de monitoramento
      const response = await fetch('/api/payment-monitor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          paymentId,
          eventType: 'manual_check',
          details: {
            source: 'admin_panel'
          }
        })
      });
      
      if (!response.ok) {
        throw new Error('Erro ao verificar status do pagamento');
      }
      
      // Recarregar dados
      await loadData();
      
      toast({
        title: 'Status verificado',
        description: 'O status do pagamento foi verificado com sucesso.',
        variant: 'default'
      });
    } catch (error) {
      console.error('Erro ao verificar status do pagamento:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível verificar o status do pagamento.',
        variant: 'destructive'
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Administração de Pagamentos</CardTitle>
        <CardDescription>
          Gerencie e monitore pagamentos, webhooks e logs
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="transactions">Transações</TabsTrigger>
            <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
          </TabsList>
          
          {/* Filtros */}
          <div className="flex flex-wrap gap-2 mt-4 mb-6">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-40 h-8"
              />
            </div>
            
            {activeTab === 'transactions' && (
              <>
                <Select
                  value={filters.status}
                  onValueChange={(value) => handleFilterChange('status', value)}
                >
                  <SelectTrigger className="w-32 h-8">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Todos</SelectItem>
                    <SelectItem value="pending">Pendente</SelectItem>
                    <SelectItem value="paid">Pago</SelectItem>
                    <SelectItem value="failed">Falhou</SelectItem>
                    <SelectItem value="cancelled">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select
                  value={filters.provider}
                  onValueChange={(value) => handleFilterChange('provider', value)}
                >
                  <SelectTrigger className="w-36 h-8">
                    <SelectValue placeholder="Provedor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Todos</SelectItem>
                    <SelectItem value="pagbank">PagBank</SelectItem>
                    <SelectItem value="mercadopago">Mercado Pago</SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}
            
            <div className="flex items-center space-x-2">
              <Label htmlFor="dateFrom" className="text-xs">De:</Label>
              <Input
                id="dateFrom"
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                className="w-32 h-8"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Label htmlFor="dateTo" className="text-xs">Até:</Label>
              <Input
                id="dateTo"
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                className="w-32 h-8"
              />
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
              className="h-8"
            >
              Limpar
            </Button>
            
            <div className="ml-auto flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="h-8"
              >
                {isRefreshing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span className="ml-1">Atualizar</span>
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                className="h-8"
              >
                <Download className="h-4 w-4 mr-1" />
                Exportar
              </Button>
            </div>
          </div>
          
          {/* Conteúdo das abas */}
          <TabsContent value="transactions">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2">Carregando transações...</span>
              </div>
            ) : payments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma transação encontrada.
              </div>
            ) : (
              <>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Método</TableHead>
                        <TableHead>Provedor</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>
                            <div className="font-medium">{formatDate(payment.created_at)}</div>
                            <div className="text-xs text-muted-foreground truncate max-w-[120px]">
                              {payment.id}
                            </div>
                          </TableCell>
                          <TableCell>R$ {payment.amount.toFixed(2)}</TableCell>
                          <TableCell>{renderStatus(payment.status)}</TableCell>
                          <TableCell>{renderPaymentMethod(payment.payment_method)}</TableCell>
                          <TableCell>{renderProvider(payment.provider)}</TableCell>
                          <TableCell>
                            {payment.appointments?.client_name || '-'}
                            {payment.appointments && (
                              <div className="text-xs text-muted-foreground">
                                {new Date(payment.appointments.appointment_date).toLocaleDateString()} {payment.appointments.appointment_time}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedPayment(payment.id)}
                              >
                                Logs
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleCheckPaymentStatus(payment.id)}
                                disabled={isRefreshing}
                              >
                                {isRefreshing ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  'Verificar'
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                
                {/* Paginação */}
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Mostrando {pagination.page * pagination.pageSize + 1} a {Math.min((pagination.page + 1) * pagination.pageSize, pagination.total)} de {pagination.total} transações
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page === 0}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={(pagination.page + 1) * pagination.pageSize >= pagination.total}
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              </>
            )}
          </TabsContent>
          
          <TabsContent value="webhooks">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2">Carregando webhooks...</span>
              </div>
            ) : webhooks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Nenhum webhook encontrado.
              </div>
            ) : (
              <>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Provedor</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Erro</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {webhooks.map((webhook) => (
                        <TableRow key={webhook.id}>
                          <TableCell>
                            <div className="font-medium">{formatDate(webhook.created_at)}</div>
                            <div className="text-xs text-muted-foreground truncate max-w-[120px]">
                              {webhook.id}
                            </div>
                          </TableCell>
                          <TableCell>{renderProvider(webhook.provider)}</TableCell>
                          <TableCell>
                            {webhook.processed ? (
                              <Badge variant="success" className="flex items-center">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Processado
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="flex items-center">
                                <XCircle className="h-3 w-3 mr-1" />
                                Não processado
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                              {webhook.error_message || '-'}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                
                {/* Paginação */}
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Mostrando {pagination.page * pagination.pageSize + 1} a {Math.min((pagination.page + 1) * pagination.pageSize, pagination.total)} de {pagination.total} webhooks
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page === 0}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={(pagination.page + 1) * pagination.pageSize >= pagination.total}
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              </>
            )}
          </TabsContent>
          
          <TabsContent value="logs">
            {!selectedPayment ? (
              <div className="text-center py-8 text-muted-foreground">
                Selecione uma transação para ver os logs.
              </div>
            ) : isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2">Carregando logs...</span>
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Nenhum log encontrado para esta transação.
              </div>
            ) : (
              <>
                <div className="mb-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedPayment(null)}
                  >
                    Voltar para transações
                  </Button>
                </div>
                
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Tipo de Evento</TableHead>
                        <TableHead>Detalhes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell>
                            <div className="font-medium">{formatDate(log.created_at)}</div>
                            <div className="text-xs text-muted-foreground truncate max-w-[120px]">
                              {log.id}
                            </div>
                          </TableCell>
                          <TableCell>{log.event_type}</TableCell>
                          <TableCell>
                            <div className="text-xs text-muted-foreground truncate max-w-[300px]">
                              {log.details ? JSON.stringify(log.details) : '-'}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                
                {/* Paginação */}
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Mostrando {pagination.page * pagination.pageSize + 1} a {Math.min((pagination.page + 1) * pagination.pageSize, pagination.total)} de {pagination.total} logs
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page === 0}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={(pagination.page + 1) * pagination.pageSize >= pagination.total}
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}