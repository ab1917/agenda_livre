import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useProfessional } from '../hooks/useProfessional';
import { safeSupabaseCall } from '../utils/networkUtils';
import { ProtectedFeature } from './ProtectedFeature';
import { 
  Phone, 
  MessageSquare, 
  Clock, 
  Settings, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  QrCode,
  Send,
  BarChart3,
  RefreshCw,
  Copy,
  Eye,
  EyeOff,
  Trash2
} from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { ToastContainer } from './ui/toast';
import ReminderCentralizationAlert from './reminder/ReminderCentralizationAlert';
import ResponsiveContainer from './ui/responsive-container';
import AdaptiveHeader from './ui/adaptive-header';
import ResponsiveTabNavigation from './ui/responsive-tabs';
import { MobileButton, MobileTextarea, MobileToggle, MobileFormGroup } from './ui/mobile-form';
import MobileTemplateEditor from './ui/mobile-template-editor';
import MobileStatsGrid from './ui/mobile-stats-grid';
import MobileTable from './ui/mobile-table';
import '../styles/mobile-responsive.css';

const WhatsAppConfig = () => {
  const { user } = useAuth();
  const { professional } = useProfessional();
  const { toasts, success, error: toastError, warning, info, removeToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [config, setConfig] = useState({
    confirmation_enabled: true,
    confirmation_template: '',
    reminder_enabled: true,
    reminder_template: '',
    reminder_delay_hours: 24
  });
  const [connection, setConnection] = useState(null);
  const [stats, setStats] = useState({
    total_sent: 0,
    success_rate: 0,
    pending_reminders: 0
  });
  const [showTemplatePreview, setShowTemplatePreview] = useState(false);
  const [activeTab, setActiveTab] = useState('config');
  const [logs, setLogs] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(null);

  
  // Ref para controlar se os dados já foram carregados
  const dataLoadedRef = useRef(false);
  // Ref para o interval de polling
  const pollingIntervalRef = useRef(null);

  // Cache local para configurações
  const cacheKey = useMemo(() => `whatsapp_config_${user?.id}`, [user?.id]);
  
  // Funções otimizadas com useCallback
  const loadConfig = useCallback(async () => {
    try {
      // Verificar cache local primeiro
      const cachedConfig = localStorage.getItem(`${cacheKey}_config`);
      if (cachedConfig) {
        const parsed = JSON.parse(cachedConfig);
        if (Date.now() - parsed.timestamp < 5 * 60 * 1000) { // Cache válido por 5 minutos
          setConfig(parsed.data);
        }
      }

      // Buscar dados do profissional primeiro
      if (!professional) {
        console.log('Profissional não encontrado para configuração:', user?.id);
        return;
      }

      const { data, error } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professional.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setConfig(data);
        // Atualizar cache local
        localStorage.setItem(`${cacheKey}_config`, JSON.stringify({
          data,
          timestamp: Date.now()
        }));
      } else {
        // Criar configuração padrão
        await createDefaultConfig(professional.id);
      }
    } catch (err) {
      console.error('Erro ao carregar configuração:', err);
    }
  }, [user?.id, professional?.id, cacheKey]);

  const loadConnection = useCallback(async () => {
    try {
      // Verificar cache local primeiro
      const cachedConnection = localStorage.getItem(`${cacheKey}_connection`);
      if (cachedConnection) {
        const parsed = JSON.parse(cachedConnection);
        if (Date.now() - parsed.timestamp < 2 * 60 * 1000) { // Cache válido por 2 minutos
          setConnection(parsed.data);
          setLoading(false);
          return;
        }
      }

      // Buscar dados do profissional primeiro
      if (!professional) {
        console.log('Profissional não encontrado para o usuário:', user?.id);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('professional_id', professional.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      setConnection(data);
      setLastUpdate(Date.now());
      
      // Atualizar cache local
      if (data) {
        localStorage.setItem(`${cacheKey}_connection`, JSON.stringify({
          data,
          timestamp: Date.now()
        }));
      }
    } catch (err) {
      console.error('Erro ao carregar conexão:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id, professional?.id, cacheKey]);

  const loadStats = useCallback(async () => {
    try {
      // Verificar cache local primeiro
      const cachedStats = localStorage.getItem(`${cacheKey}_stats`);
      if (cachedStats) {
        const parsed = JSON.parse(cachedStats);
        if (Date.now() - parsed.timestamp < 10 * 60 * 1000) { // Cache válido por 10 minutos
          setStats(parsed.data);
          return;
        }
      }

      if (!professional) return;

      const { data: logsResult } = await safeSupabaseCall(() => supabase
        .from('automation_logs')
        .select(`
          *,
          appointments!inner(professional_id)
        `)
        .eq('appointments.professional_id', professional.id)
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()), { data: [] });

      const logsData = logsResult?.data || [];

      const totalSent = logsData?.filter(log => log.status === 'sent').length || 0;
      const totalAttempts = logsData?.length || 0;
      const successRate = totalAttempts > 0 ? (totalSent / totalAttempts * 100).toFixed(1) : 0;
      
      const pendingReminders = logsData?.filter(log => 
        log.action_type === 'reminder' && log.status === 'scheduled'
      ).length || 0;

      const statsData = {
        total_sent: totalSent,
        success_rate: successRate,
        pending_reminders: pendingReminders
      };

      setStats(statsData);
      
      // Atualizar cache local
      localStorage.setItem(`${cacheKey}_stats`, JSON.stringify({
        data: statsData,
        timestamp: Date.now()
      }));
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  }, [professional?.id, cacheKey]);

  const loadLogs = useCallback(async () => {
    try {
      if (!professional) {
        console.log('Profissional não encontrado para logs:', user?.id);
        return;
      }

      const { data, error } = await safeSupabaseCall(() => supabase
        .from('automation_logs')
        .select(`
          id,
          event_type,
          status,
          event_data,
          metadata,
          error_message,
          created_at
        `)
        .eq('professional_id', professional.id)
        .order('created_at', { ascending: false })
        .limit(50), { data: [] });

      if (error) {
        console.error('Erro ao carregar logs:', error);
        return;
      }

      // Processar logs para exibição
      const processedLogs = data?.map(log => ({
        ...log,
        client_name: log.event_data?.client_name || 'N/A',
        phone: log.event_data?.phone || log.metadata?.phone || 'N/A'
      })) || [];

      setLogs(processedLogs);
    } catch (error) {
      console.error('Erro ao carregar logs:', error);
    }
  }, [user?.id, professional?.id]);

  useEffect(() => {
    if (user?.id && professional?.id && !dataLoadedRef.current) {
      dataLoadedRef.current = true;
      loadConfig();
      loadConnection();
      loadStats();
      loadLogs();
    }
  }, [user?.id, professional?.id, loadConfig, loadConnection, loadStats, loadLogs]);

  // Helper: chama a Edge Function whatsapp-qr (evita CSP bloqueando chamadas diretas)
  const callWhatsAppQR = useCallback(async (action, instanceName) => {
    const { data: { session } } = await supabase.auth.getSession();
    const response = await fetch('https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/whatsapp-qr', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session?.access_token}`,
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4dXJjd3B1bndyemlzcGRja2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5MDI2ODQsImV4cCI6MjA4MTQ3ODY4NH0.UmL_GFqbiLHJsvUOvhAuAYAAf8rYXx5TONcUJpeDvAw'
      },
      body: JSON.stringify({ instanceName, action })
    });
    if (!response.ok) {
      const err = await response.text();
      throw new Error(`whatsapp-qr error: ${response.status} ${err}`);
    }
    return response.json();
  }, []);

  // Sistema de monitoramento em tempo real
  const checkConnectionStatus = useCallback(async () => {
    if (!connection?.instance_name) return;

    try {
      const data = await callWhatsAppQR('status', connection.instance_name);
      const isConnected = data.connected;
      
      if (connection.status !== (isConnected ? 'connected' : 'disconnected')) {
        await loadConnection();
      }
    } catch (err) {
      console.error('Erro ao verificar status da conexão:', err);
    }
  }, [connection?.instance_name, connection?.status, callWhatsAppQR, loadConnection]);

  const createDefaultConfig = async (professionalId) => {
    const defaultConfig = {
      professional_id: professionalId,
      confirmation_enabled: true,
      confirmation_template: `Olá {clientName}! 👋

Confirmamos seu agendamento:
📅 Data: {date}
⏰ Horário: {time}
💼 Serviço: {serviceName}
👨‍⚕️ Profissional: {professionalName}

Responda SIM para confirmar ou NÃO para cancelar.`,
      reminder_enabled: true,
      reminder_template: `Oi {clientName}! ⏰

Lembramos que você tem um agendamento amanhã:
📅 {date} às {time}
💼 {serviceName}

Confirme sua presença respondendo SIM.
Para cancelar, responda NÃO.`,
      reminder_delay_hours: 24
    };

    const { data, error } = await supabase
      .from('whatsapp_configs')
      .insert(defaultConfig)
      .select()
      .single();

    if (error) throw error;
    setConfig(data);
  };

  // Sistema de polling inteligente para monitoramento de conexão
  useEffect(() => {
    // Limpar interval anterior se existir
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    if (connection && connection.status !== 'connected') {
      // Iniciar polling apenas se a conexão não estiver ativa
      pollingIntervalRef.current = setInterval(() => {
        checkConnectionStatus();
      }, 30000); // Verificar a cada 30 segundos
    }

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [connection?.status, checkConnectionStatus]);

  // Cleanup do polling quando o componente for desmontado
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, []);

  const saveConfig = async () => {
    setSaving(true);
    try {
      if (!professional) {
        throw new Error('Profissional não encontrado');
      }

      const { error } = await supabase
        .from('whatsapp_configs')
        .upsert({
          ...config,
          professional_id: professional.id
        });

      if (error) throw error;
      
      success('Configuração salva com sucesso!');
    } catch (err) {
      console.error('Erro ao salvar configuração:', err);
      toastError('Erro ao salvar configuração', err.message);
    } finally {
      setSaving(false);
    }
  };

  const createConnection = async () => {
    try {
      const instanceName = `agenda_livre_${user.id.replace(/-/g, '_')}`;
      
      if (!professional) {
        throw new Error('Profissional não encontrado');
      }
      
      const newConnection = {
        professional_id: professional.id,
        professional_name: professional.name,
        instance_name: instanceName,
        status: 'disconnected',
        evolution_api_url: import.meta.env.VITE_EVOLUTION_API_URL || 'http://localhost:8080',
        evolution_api_key: import.meta.env.VITE_EVOLUTION_API_KEY || ''
      };

      const { data, error } = await supabase
        .from('whatsapp_connection')
        .insert(newConnection)
        .select()
        .single();

      if (error) throw error;
      setConnection(data);
      
      // Criar instância na Evolution API
      await createEvolutionInstance(instanceName, data);
    } catch (err) {
      console.error('Erro ao criar conexão:', err);
      toastError('Erro ao criar conexão WhatsApp', err.message);
    }
  };

  const createEvolutionInstance = async (instanceName) => {
    try {
      const data = await callWhatsAppQR('create', instanceName);
      console.log('Instância criada:', data);
      
      if (data.qrCode) {
        await supabase
          .from('whatsapp_connection')
          .update({ qr_code: data.qrCode, status: 'qr_ready' })
          .eq('instance_name', instanceName);
        
        setConnection(prev => ({ ...prev, qr_code: data.qrCode, status: 'qr_ready' }));
      }
    } catch (err) {
      console.error('Erro na Evolution API:', err);
    }
  };

  const refreshConnection = async () => {
    await loadConnection();
    await loadStats();
  };



  // Gerar novo QR Code
  const generateNewQRCode = useCallback(async () => {
    const instanceName = connection?.instance_name;
    if (!instanceName) {
      toastError('Erro', 'Nome da instância não encontrado');
      return;
    }

    try {
      setLoading(true);
      const data = await callWhatsAppQR('qr', instanceName);
      
      if (data.qrCode) {
        await supabase
          .from('whatsapp_connection')
          .update({ qr_code: data.qrCode, status: 'qr_ready', updated_at: new Date().toISOString() })
          .eq('id', connection.id);

        setConnection(prev => ({ ...prev, qr_code: data.qrCode, status: 'qr_ready' }));
        success('Novo QR Code gerado!', 'Escaneie com seu WhatsApp.');
      } else {
        // Sem QR, tentar recriar
        await recreateInstance(instanceName);
      }
    } catch (err) {
      console.error('Erro ao gerar novo QR Code:', err);
      toastError('Erro ao gerar QR Code', 'Tentando recriar instância...');
      await recreateInstance(instanceName);
    } finally {
      setLoading(false);
    }
  }, [connection?.instance_name, connection?.id, callWhatsAppQR]);

  // Recriar instância completamente
  const recreateInstance = useCallback(async (instanceNameParam) => {
    const finalInstanceName = typeof instanceNameParam === 'string' ? instanceNameParam : connection?.instance_name;
    
    if (!finalInstanceName) {
      toastError('Erro', 'Nome da instância não encontrado');
      return;
    }

    try {
      setLoading(true);
      
      // delete + create via Edge Function
      await callWhatsAppQR('delete', finalInstanceName).catch(() => {});
      const data = await callWhatsAppQR('create', finalInstanceName);
      
      if (data.qrCode && connection?.id) {
        await supabase
          .from('whatsapp_connection')
          .update({ qr_code: data.qrCode, status: 'qr_ready' })
          .eq('id', connection.id);
        
        setConnection(prev => ({ ...prev, qr_code: data.qrCode, status: 'qr_ready' }));
      }
      
      success('Instância recriada!', 'Novo QR Code disponível.');
    } catch (err) {
      console.error('Erro ao recriar instância:', err instanceof Error ? err.message : String(err));
      toastError('Erro', 'Não foi possível recriar a instância. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [connection?.instance_name, connection?.id, callWhatsAppQR]);

  // Excluir conexão
  const deleteConnection = useCallback(async () => {
    if (!connection?.id) {
      toastError('Erro', 'ID da conexão não encontrado');
      return;
    }

    try {
      setLoading(true);
      
      // Deletar instância na Evolution via Edge Function
      if (connection.instance_name) {
        await callWhatsAppQR('delete', connection.instance_name).catch(err => {
          console.log('Erro ao deletar instância na API (ignorado):', err.message);
        });
      }

      // Deletar do banco de dados
      const { error: dbError } = await supabase
        .from('whatsapp_connection')
        .delete()
        .eq('id', connection.id);

      if (dbError) throw dbError;

      setConnection(null);
      success('Conexão excluída!', 'A conexão WhatsApp foi removida com sucesso.');
    } catch (err) {
      console.error('Erro ao excluir conexão:', err);
      toastError('Erro ao excluir', 'Não foi possível excluir a conexão.');
    } finally {
      setLoading(false);
    }
  }, [connection?.id, connection?.instance_name, callWhatsAppQR, success, toastError]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'qr_ready':
        return <QrCode className="w-5 h-5 text-yellow-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'connected':
        return 'Conectado';
      case 'qr_ready':
        return 'Aguardando QR Code';
      case 'error':
        return 'Erro na conexão';
      default:
        return 'Desconectado';
    }
  };

  const previewTemplate = (template) => {
    const sampleData = {
      clientName: 'João Silva',
      date: '15/12/2024',
      time: '14:30',
      serviceName: 'Consulta',
      professionalName: 'Dr. Maria',
      hoursUntil: '24'
    };

    return template.replace(/\{(\w+)\}/g, (match, key) => {
      return sampleData[key] || match;
    });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Copiado para a área de transferência!');
  };

  // Preparar dados das estatísticas para o componente responsivo
  const statsData = [
    {
      label: 'Mensagens Enviadas',
      value: stats.total_sent,
      subtitle: 'Últimos 30 dias',
      icon: Send,
      color: 'blue'
    },
    {
      label: 'Taxa de Sucesso',
      value: `${stats.success_rate}%`,
      subtitle: 'Entregas bem-sucedidas',
      icon: CheckCircle,
      color: 'green'
    },
    {
      label: 'Lembretes Pendentes',
      value: stats.pending_reminders,
      subtitle: 'Agendados para envio',
      icon: Clock,
      color: 'yellow'
    }
  ];

  // Preparar dados dos logs para a tabela responsiva
  const logColumns = [
    { key: 'event_type', label: 'Tipo', priority: 'high' },
    { key: 'status', label: 'Status', priority: 'high' },
    { key: 'created_at', label: 'Data', priority: 'medium' },
    { key: 'metadata', label: 'Detalhes', priority: 'low' }
  ];

  const tabsData = [
    { id: 'config', label: 'Configuração', icon: Settings },
    { id: 'connection', label: 'Conexão', icon: Phone },
    { id: 'stats', label: 'Estatísticas', icon: BarChart3 },
    { id: 'logs', label: 'Logs', icon: MessageSquare }
  ];

  if (loading) {
    return (
      <ResponsiveContainer>
        <div className="mobile-loading">
          <RefreshCw className="mobile-loading-spinner" />
          <span className="ml-2 mobile-text-responsive">Carregando configurações...</span>
        </div>
      </ResponsiveContainer>
    );
  }

  return (
    <ProtectedFeature feature="whatsapp" requiredPlan="start">
      <ResponsiveContainer maxWidth="xl" padding="md">
        <div className="bg-white rounded-lg shadow-lg">
        {/* Header Responsivo */}
        <AdaptiveHeader
          title="Configuração WhatsApp"
          subtitle="Gerencie automações de confirmação e lembretes"
          icon={Phone}
          actions={
            <MobileButton
              onClick={refreshConnection}
              variant="primary"
              size="sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Atualizar</span>
            </MobileButton>
          }
        />

        {/* Navegação por Tabs Responsiva */}
        <ResponsiveTabNavigation
          tabs={tabsData}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        {/* Content */}
        <div className="p-6">
          {/* Configuração Tab */}
          {activeTab === 'config' && (
            <div className="space-y-6">
              {/* Confirmação */}
              <div className="mobile-card">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 space-y-2 sm:space-y-0">
                  <div className="flex items-center space-x-3">
                    <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                    <h3 className="text-lg font-semibold">Confirmação Automática</h3>
                  </div>
                  <MobileToggle
                    checked={config.confirmation_enabled}
                    onChange={(checked) => setConfig(prev => ({ ...prev, confirmation_enabled: checked }))}
                  />
                </div>
                
                <MobileTemplateEditor
                  value={config.confirmation_template}
                  onChange={(value) => setConfig(prev => ({ ...prev, confirmation_template: value }))}
                  label="Template da Mensagem de Confirmação"
                  placeholder="Digite o template da mensagem..."
                  variables={['clientName', 'date', 'time', 'serviceName', 'professionalName']}
                  previewData={{
                    clientName: 'João Silva',
                    date: '15/12/2024',
                    time: '14:30',
                    serviceName: 'Consulta',
                    professionalName: 'Dr. Maria'
                  }}
                />
              </div>

              {/* Redirecionamento para Módulo de Lembretes */}
              <ReminderCentralizationAlert variant="full" showNote={true} />

              {/* Botão Salvar */}
              <div className="flex justify-end">
                <MobileButton
                  onClick={saveConfig}
                  disabled={saving}
                  variant="success"
                  size="md"
                >
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>{saving ? 'Salvando...' : 'Salvar Configuração'}</span>
                </MobileButton>
              </div>
            </div>
          )}

          {/* Conexão Tab */}
          {activeTab === 'connection' && (
            <div className="space-y-6">
              {connection ? (
                <div className="bg-gray-50 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(connection.status)}
                      <div>
                        <h3 className="text-lg font-semibold">{getStatusText(connection.status)}</h3>
                        <p className="text-gray-600">Instância: {connection.instance_name}</p>
                      </div>
                    </div>
                    {connection.phone_number && (
                      <div className="text-right">
                        <p className="text-sm text-gray-600">Número conectado:</p>
                        <p className="font-semibold">{connection.phone_number}</p>
                      </div>
                    )}
                  </div>

                  {connection.status === 'qr_ready' && connection.qr_code && (
                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                      <h4 className="font-medium text-gray-900 mb-3">Escaneie o QR Code com seu WhatsApp:</h4>
                      <div className="flex justify-center">
                        <img 
                          src={connection.qr_code} 
                          alt="QR Code WhatsApp" 
                          className="max-w-xs border border-gray-300 rounded-lg"
                        />
                      </div>
                      <p className="text-sm text-gray-600 text-center mt-3">
                        Abra o WhatsApp → Menu → Dispositivos conectados → Conectar dispositivo
                      </p>
                    </div>
                  )}

                  {connection.status === 'connected' && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <span className="text-green-800 font-medium">WhatsApp conectado com sucesso!</span>
                      </div>
                      <p className="text-green-700 text-sm mt-1">
                        Suas automações estão ativas e funcionando.
                      </p>
                    </div>
                  )}

                  {connection.status === 'error' && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-center space-x-2">
                        <XCircle className="w-5 h-5 text-red-600" />
                        <span className="text-red-800 font-medium">Erro na conexão</span>
                      </div>
                      <p className="text-red-700 text-sm mt-1">
                        Verifique sua conexão e tente novamente.
                      </p>
                    </div>
                  )}

                  {/* Botões de Ação */}
                  <div className="flex flex-wrap gap-3 mt-6">
                    <MobileButton
                      onClick={checkConnectionStatus}
                      variant="secondary"
                      disabled={loading}
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{loading ? 'Verificando...' : 'Verificar Status'}</span>
                    </MobileButton>

                    {connection.status !== 'connected' && (
                      <MobileButton
                        onClick={generateNewQRCode}
                        variant="primary"
                        disabled={loading}
                      >
                        <QrCode className="w-4 h-4" />
                        <span>{loading ? 'Gerando...' : 'Gerar Novo QR Code'}</span>
                      </MobileButton>
                    )}

                    <MobileButton
                      onClick={recreateInstance}
                      variant="secondary"
                      disabled={loading}
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{loading ? 'Recriando...' : 'Recriar Instância'}</span>
                    </MobileButton>

                    <MobileButton
                      onClick={() => {
                        if (window.confirm('Tem certeza que deseja excluir esta conexão WhatsApp? Esta ação não pode ser desfeita.')) {
                          deleteConnection();
                        }
                      }}
                      variant="destructive"
                      disabled={loading}
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Excluir Conexão</span>
                    </MobileButton>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Phone className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Nenhuma conexão configurada</h3>
                  <p className="text-gray-600 mb-6">Configure uma conexão WhatsApp para começar a usar as automações.</p>
                  <button
                    onClick={createConnection}
                    className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 mx-auto"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Configurar WhatsApp</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Estatísticas Tab */}
          {activeTab === 'stats' && (
            <MobileStatsGrid stats={statsData} />
          )}

          {/* Logs Tab */}
          {activeTab === 'logs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Últimas Atividades</h3>
                <MobileButton
                  onClick={loadLogs}
                  variant="secondary"
                  size="sm"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Atualizar</span>
                </MobileButton>
              </div>
              
              <MobileTable
                columns={[
                  { 
                    key: 'client_name', 
                    label: 'Cliente', 
                    priority: 'high',
                    render: (value, row) => (
                      <div>
                        <div className="text-sm font-medium text-gray-900">{value || 'N/A'}</div>
                        <div className="text-sm text-gray-500">{row.phone || ''}</div>
                      </div>
                    )
                  },
                  { 
                    key: 'event_type', 
                    label: 'Ação', 
                    priority: 'high',
                    render: (value) => (
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        value === 'confirmation' ? 'bg-blue-100 text-blue-800' :
                        value === 'reminder' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {value === 'confirmation' ? 'Confirmação' :
                         value === 'reminder' ? 'Lembrete' : value}
                      </span>
                    )
                  },
                  { 
                    key: 'status', 
                    label: 'Status', 
                    priority: 'high',
                    render: (value) => (
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        value === 'sent' ? 'bg-green-100 text-green-800' :
                        value === 'failed' ? 'bg-red-100 text-red-800' :
                        value === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {value === 'sent' ? 'Enviado' :
                         value === 'failed' ? 'Falhou' :
                         value === 'pending' ? 'Pendente' : value}
                      </span>
                    )
                  },
                  { 
                    key: 'created_at', 
                    label: 'Data', 
                    priority: 'medium',
                    render: (value) => value ? new Date(value).toLocaleString('pt-BR') : 'N/A'
                  },
                  { 
                    key: 'metadata', 
                    label: 'Detalhes', 
                    priority: 'low',
                    render: (value) => (
                      <button
                        onClick={() => copyToClipboard(JSON.stringify(value, null, 2))}
                        className="text-blue-600 hover:text-blue-700"
                        title="Copiar dados do evento"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )
                  }
                ]}
                data={logs}
                emptyMessage="Nenhuma atividade encontrada"
                emptyIcon={MessageSquare}
              />
            </div>
          )}
        </div>
      </div>
    </ResponsiveContainer>
    </ProtectedFeature>
  );
};

export default WhatsAppConfig;