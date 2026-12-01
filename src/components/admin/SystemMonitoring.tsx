import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, RefreshCw, AlertTriangle, CheckCircle, Clock, Database, Activity, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/supabaseManager';

interface SystemLog {
  id: string;
  level: 'info' | 'warning' | 'error';
  message: string;
  source: string;
  created_at: string;
  user_id?: string;
  metadata?: any;
}

interface SystemMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
  created_at: string;
}

const SystemMonitoring: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('logs');
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [metrics, setMetrics] = useState<SystemMetric[]>([]);
  const [logLevel, setLogLevel] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<string>('24h');
  
  // Agrupar métricas por nome para exibição
  const groupedMetrics = metrics.reduce<Record<string, SystemMetric[]>>((acc, metric) => {
    if (!acc[metric.name]) {
      acc[metric.name] = [];
    }
    acc[metric.name].push(metric);
    return acc;
  }, {});

  // Carregar dados
  useEffect(() => {
    fetchData();
  }, [logLevel, timeRange]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Determinar o timestamp para filtrar por período
      const now = new Date();
      let startDate = new Date();
      
      switch (timeRange) {
        case '1h':
          startDate.setHours(now.getHours() - 1);
          break;
        case '6h':
          startDate.setHours(now.getHours() - 6);
          break;
        case '24h':
          startDate.setDate(now.getDate() - 1);
          break;
        case '7d':
          startDate.setDate(now.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(now.getDate() - 30);
          break;
        default:
          startDate.setDate(now.getDate() - 1); // Padrão: 24h
      }
      
      // Buscar dados reais de logs de automação do Supabase
      let realLogs: SystemLog[] = [];
      
      try {
        const { data: automationLogs, error: logsError } = await supabase
          .from('automation_logs')
          .select('*')
          .gte('created_at', startDate.toISOString())
          .order('created_at', { ascending: false })
          .limit(50);
        
        if (!logsError && automationLogs) {
          realLogs = automationLogs.map(log => ({
            id: log.id,
            level: log.status === 'failed' ? 'error' : log.status === 'processing' ? 'warning' : 'info',
            message: `${log.event_type}: ${log.status}`,
            source: log.instance_name || 'automation_service',
            created_at: log.created_at,
            user_id: log.professional_id,
            metadata: log.metadata
          }));
        }
      } catch (error) {
        console.error('Erro ao buscar logs de automação:', error);
      }
      
      const allLogs = [...realLogs];
       
       // Filtrar logs por período e nível
       const filteredLogs = allLogs.filter(log => {
         const logDate = new Date(log.created_at);
         const isInTimeRange = logDate >= startDate;
         const matchesLevel = logLevel === 'all' || log.level === logLevel;
         return isInTimeRange && matchesLevel;
       });
       
       setLogs(filteredLogs);
       
       // Buscar métricas reais do sistema
       const { count: totalProfessionals } = await supabase
         .from('professionals')
         .select('*', { count: 'exact', head: true });
       
       const { count: totalAppointments } = await supabase
         .from('appointments')
         .select('*', { count: 'exact', head: true })
         .gte('created_at', startDate.toISOString());
       
       const { count: activeServices } = await supabase
         .from('services')
         .select('*', { count: 'exact', head: true })
         .eq('is_active', true);
       
       // Calcular métricas baseadas em dados reais
       const realMetrics: SystemMetric[] = [
         {
           id: '1',
           name: 'Total Profissionais',
           value: totalProfessionals || 0,
           unit: 'usuários',
           created_at: new Date().toISOString()
         },
         {
           id: '2',
           name: 'Agendamentos Período',
           value: totalAppointments || 0,
           unit: 'agendamentos',
           created_at: new Date().toISOString()
         },
         {
           id: '3',
           name: 'Serviços Ativos',
           value: activeServices || 0,
           unit: 'serviços',
           created_at: new Date().toISOString()
         },
         {
           id: '4',
           name: 'Logs de Automação',
           value: realLogs.length,
           unit: 'eventos',
           created_at: new Date().toISOString()
         },
         {
           id: '5',
           name: 'Taxa de Sucesso',
           value: realLogs.length > 0 ? Math.round((realLogs.filter(log => log.level === 'info').length / realLogs.length) * 100) : 100,
           unit: '%',
           created_at: new Date().toISOString()
         }
       ];
       
       setMetrics(realMetrics);
      
    } catch (err: any) {
      console.error('Erro ao carregar dados de monitoramento:', err);
      setError(err.message || 'Erro ao carregar dados de monitoramento');
    } finally {
      setLoading(false);
    }
  };

  // Função para formatar data/hora
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Função para obter cor do badge baseado no nível do log
  const getLogLevelColor = (level: string) => {
    switch (level) {
      case 'error':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'info':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  // Função para obter ícone do log baseado no nível
  const getLogLevelIcon = (level: string) => {
    switch (level) {
      case 'error':
        return <AlertTriangle className="h-3 w-3" />;
      case 'warning':
        return <AlertTriangle className="h-3 w-3" />;
      case 'info':
        return <CheckCircle className="h-3 w-3" />;
      default:
        return <Clock className="h-3 w-3" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Monitoramento do Sistema</h2>
        <div className="flex space-x-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1h">Última hora</SelectItem>
              <SelectItem value="6h">Últimas 6 horas</SelectItem>
              <SelectItem value="24h">Últimas 24 horas</SelectItem>
              <SelectItem value="7d">Últimos 7 dias</SelectItem>
              <SelectItem value="30d">Últimos 30 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={fetchData} variant="outline" title="Atualizar">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Monitoramento do Sistema</CardTitle>
          <CardDescription>
            Visualize logs e métricas do sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid grid-cols-2 mb-8">
                <TabsTrigger value="logs">
                  <FileText className="h-4 w-4 mr-2" />
                  Logs do Sistema
                </TabsTrigger>
                <TabsTrigger value="metrics">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Métricas
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="logs" className="space-y-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium">Logs do Sistema</h3>
                  <Select value={logLevel} onValueChange={setLogLevel}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Nível de Log" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os níveis</SelectItem>
                      <SelectItem value="info">Informação</SelectItem>
                      <SelectItem value="warning">Aviso</SelectItem>
                      <SelectItem value="error">Erro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left py-3 px-4 font-medium">Data/Hora</th>
                        <th className="text-left py-3 px-4 font-medium">Nível</th>
                        <th className="text-left py-3 px-4 font-medium">Fonte</th>
                        <th className="text-left py-3 px-4 font-medium">Mensagem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-gray-500">
                            Nenhum log encontrado para o período e filtro selecionados.
                          </td>
                        </tr>
                      ) : (
                        logs.map((log) => (
                          <tr key={log.id} className="border-b border-gray-100">
                            <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                              {formatDateTime(log.created_at)}
                            </td>
                            <td className="py-3 px-4">
                              <Badge 
                                variant="outline"
                                className={getLogLevelColor(log.level)}
                              >
                                <span className="flex items-center">
                                  {getLogLevelIcon(log.level)}
                                  <span className="ml-1 capitalize">{log.level}</span>
                                </span>
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-gray-600">{log.source}</td>
                            <td className="py-3 px-4">{log.message}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </TabsContent>
              
              <TabsContent value="metrics" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {Object.keys(groupedMetrics).length === 0 ? (
                    <div className="col-span-2 py-6 text-center text-gray-500">
                      Nenhuma métrica encontrada para o período selecionado.
                    </div>
                  ) : (
                    Object.entries(groupedMetrics).map(([metricName, metricValues]) => {
                      // Pegar o valor mais recente
                      const latestMetric = metricValues[0];
                      
                      return (
                        <Card key={metricName} className="overflow-hidden">
                          <CardHeader className="bg-gray-50 pb-2">
                            <CardTitle className="text-base flex items-center">
                              <Activity className="h-4 w-4 mr-2 text-blue-600" />
                              {metricName}
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-6">
                            <div className="text-3xl font-bold text-center">
                              {latestMetric.value}
                              <span className="text-sm font-normal text-gray-500 ml-1">
                                {latestMetric.unit}
                              </span>
                            </div>
                          </CardContent>
                          <CardFooter className="bg-gray-50 text-xs text-gray-500 justify-between">
                            <span>Última atualização:</span>
                            <span>{formatDateTime(latestMetric.created_at)}</span>
                          </CardFooter>
                        </Card>
                      );
                    })
                  )}
                </div>
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SystemMonitoring;
