
import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MessageCircle, Send, Settings, Zap, Clock, Users, AlertCircle, CheckCircle, QrCode, Smartphone, Edit3, Save, Phone, MessageSquare, Bot, BarChart3, Trash2, Copy, RefreshCw, Loader2, Plus, Lock } from 'lucide-react';
import { useProfessional } from '@/hooks/useProfessional';
import { evolutionApi } from '@/utils/evolutionApi';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { safeSupabaseCall } from '../utils/networkUtils';
import { useSubscription } from '@/contexts/SubscriptionContext';

// Interfaces para configurações
interface WhatsAppConfig {
  id?: string;
  professional_id: string;
  instance_id: string;
  phone_number?: string;
  is_active: boolean;
  confirmation_enabled: boolean;
  reminder_enabled: boolean;
  confirmation_delay_minutes: number;
  reminder_delay_hours: number;
  confirmation_template: string;
  reminder_template: string;
  webhook_url?: string;
  created_at?: string;
  updated_at?: string;
}

interface MessageTemplate {
  id: string;
  name: string;
  content: string;
  variables: string[];
  type: 'confirmation' | 'reminder' | 'custom';
}

const WhatsAppAutomation = () => {
  const { professional, updateProfessional } = useProfessional();
  const { currentPlan } = useSubscription();
  const isFreePlan = currentPlan === 'FREE';
  
  // Ref para controlar carregamento
  const configLoadedRef = useRef(false);
  
  // Estados de conexão
  const [isConnected, setIsConnected] = useState(false);
  const [instanceId, setInstanceId] = useState('');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'unknown' | 'connected' | 'disconnected'>('unknown');
  const [isCreatingInstance, setIsCreatingInstance] = useState(false);
  
  // Estados de configuração
  const [config, setConfig] = useState<WhatsAppConfig>({
    professional_id: professional?.id || '',
    instance_id: '',
    is_active: false,
    confirmation_enabled: true,
    reminder_enabled: true,
    confirmation_delay_minutes: 5,
    reminder_delay_hours: 24,
    confirmation_template: '',
    reminder_template: ''
  });
  
  // Estados de interface
  const [activeTab, setActiveTab] = useState('connection');
  const [editingTemplate, setEditingTemplate] = useState<string | null>(null);
  const [testPhone, setTestPhone] = useState('');
  const [testMessage, setTestMessage] = useState('');
  
  // Estados de templates
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  
  // Estados de estatísticas
  const [automationStats, setAutomationStats] = useState({
    totalSent: 0,
    confirmationsSent: 0,
    remindersSent: 0,
    successRate: 0,
    lastWeekSent: 0,
    avgResponseTime: 0
  });

  // Carregar configurações ao montar o componente
  useEffect(() => {
    if (professional?.id && !configLoadedRef.current) {
      configLoadedRef.current = true;
      loadWhatsAppConfig();
      loadTemplates();
      loadAutomationStats();
    }
  }, [professional?.id]); // Dependência mais específica para evitar re-renders desnecessários

  // Verificar status da instância quando instanceId mudar
  useEffect(() => {
    if (config.instance_id) {
      checkInstanceStatus();
    }
  }, [config.instance_id]); // Já otimizado - depende apenas do instance_id

  // Carregar configurações do WhatsApp
  const loadWhatsAppConfig = async () => {
    if (!professional?.id) return;
    
    try {
      console.log('🔍 Tentando carregar configuração do banco...');
      const { data, error } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professional.id)
        .single();
      
      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao carregar configuração:', error);
        
        // Solução alternativa: usar configuração temporária
        console.log('🔧 Usando configuração temporária devido ao erro...');
        await loadTemporaryConfig();
        return;
      }
      
      if (data) {
        console.log('✅ Configuração carregada do banco:', data);
        setConfig(data);
        setInstanceId(data.instance_id);
        setPhoneNumber(data.phone_number || '');
      } else {
        console.log('📝 Nenhuma configuração encontrada, criando padrão...');
        // Criar configuração padrão se não existir
        await createDefaultConfig();
      }
    } catch (error) {
      console.error('Erro ao carregar configuração:', error);
      // Solução alternativa: usar configuração temporária
      console.log('🔧 Usando configuração temporária devido ao erro...');
      await loadTemporaryConfig();
    }
  };

  // Carregar configuração temporária (solução alternativa para RLS)
  const loadTemporaryConfig = async () => {
    try {
      // Usar configuração hardcoded como fallback
      const tempConfig: WhatsAppConfig = {
        professional_id: professional?.id || '',
        instance_id: professional?.id ? `agenda_livre_${professional.id.replace(/-/g, '_')}` : '',
        is_active: true,
        confirmation_enabled: true,
        reminder_enabled: true,
        confirmation_delay_minutes: 5,
        reminder_delay_hours: 24,
        confirmation_template: getDefaultConfirmationTemplate(),
        reminder_template: getDefaultReminderTemplate()
      };
      
      setConfig(tempConfig);
      setInstanceId(tempConfig.instance_id);
      
      toast({
        title: "Configuração Carregada",
        description: "Usando configuração temporária para WhatsApp",
        variant: "default"
      });
      
      console.log('Configuração temporária carregada:', tempConfig);
    } catch (error) {
      console.error('Erro ao carregar configuração temporária:', error);
    }
  };

  // Criar configuração padrão
  const createDefaultConfig = async () => {
    if (!professional?.id) return;
    
    const defaultConfig: Partial<WhatsAppConfig> = {
      professional_id: professional.id,
      instance_id: '',
      is_active: false,
      confirmation_enabled: true,
      reminder_enabled: true,
      confirmation_delay_minutes: 5,
      reminder_delay_hours: 24,
      confirmation_template: getDefaultConfirmationTemplate(),
      reminder_template: getDefaultReminderTemplate()
    };
    
    try {
      const { data, error } = await supabase
        .from('whatsapp_configs')
        .insert(defaultConfig)
        .select()
        .single();
      
      if (error) {
        console.error('Erro ao criar configuração padrão:', error);
        // Usar configuração temporária como fallback
        await loadTemporaryConfig();
        return;
      }
      
      if (data) {
        setConfig(data);
      }
    } catch (error) {
      console.error('Erro ao criar configuração padrão:', error);
      // Usar configuração temporária como fallback
      await loadTemporaryConfig();
    }
  };

  // Chama a Edge Function whatsapp-qr (server-side, sem CSP)
  const callWhatsAppQR = async (action: string, instanceName: string) => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://dxurcwpunwrzispdckdh.supabase.co';
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
    const res = await fetch(`${supabaseUrl}/functions/v1/whatsapp-qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${anonKey}`,
        'apikey': anonKey,
      },
      body: JSON.stringify({ instanceName, action })
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`whatsapp-qr error: ${res.status} ${err}`);
    }
    return res.json();
  };

  const checkInstanceStatus = async () => {
    if (!config.instance_id) return;
    
    try {
      setIsLoading(true);

      // 1. Verificar status via Edge Function (server-side, sem CSP)
      const statusResult = await callWhatsAppQR('status', config.instance_id);
      
      if (statusResult.connected) {
        setIsConnected(true);
        setConnectionStatus('connected');
        setPhoneNumber(statusResult.phoneNumber || '');
        if (statusResult.phoneNumber && statusResult.phoneNumber !== config.phone_number) {
          await updateConfig({ phone_number: statusResult.phoneNumber });
        }
      } else {
        setIsConnected(false);
        setConnectionStatus('disconnected');
        // 2. Buscar QR code via Edge Function
        const qrResult = await callWhatsAppQR('qr', config.instance_id);
        if (qrResult.qrCode) {
          setQrCode(qrResult.qrCode);
        } else {
          // 3. Fallback: ler do banco (pode ter sido salvo anteriormente)
          const { data } = await supabase
            .from('whatsapp_connection')
            .select('qr_code, status')
            .eq('instance_name', config.instance_id)
            .single();
          if (data?.qr_code) setQrCode(data.qr_code);
        }
      }
    } catch (error) {
      console.error('Erro ao verificar status da instância:', error);
      setConnectionStatus('disconnected');
      // Fallback: ler QR do banco
      try {
        const { data } = await supabase
          .from('whatsapp_connection')
          .select('qr_code, status')
          .eq('instance_name', config.instance_id)
          .single();
        if (data?.qr_code) setQrCode(data.qr_code);
      } catch {}
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestartInstance = async () => {
    if (!config.instance_id) {
      toast({ title: 'Erro', description: 'Nenhuma instância configurada', variant: 'destructive' });
      return;
    }
    setIsLoading(true);
    try {
      // Buscar novo QR após restart
      const result = await callWhatsAppQR('qr', config.instance_id);
      if (result.qrCode) {
        setQrCode(result.qrCode);
        setConnectionStatus('disconnected');
      }
      await checkInstanceStatus();
      toast({ title: 'Instância atualizada', description: 'Status verificado com sucesso', variant: 'default' });
    } catch (error) {
      console.error('❌ Erro ao reiniciar instância:', error);
      toast({ title: 'Erro', description: 'Não foi possível reiniciar a instância', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  // Carregar templates
  const loadTemplates = async () => {
    // Templates padrão
    const defaultTemplates: MessageTemplate[] = [
      {
        id: 'default_confirmation',
        name: 'Confirmação Padrão',
        content: getDefaultConfirmationTemplate(),
        variables: ['clientName', 'date', 'time', 'professionalName', 'serviceName', 'confirmationCode'],
        type: 'confirmation'
      },
      {
        id: 'default_reminder',
        name: 'Lembrete Padrão',
        content: getDefaultReminderTemplate(),
        variables: ['clientName', 'date', 'time', 'professionalName', 'serviceName'],
        type: 'reminder'
      }
    ];
    
    setTemplates(defaultTemplates);
  };

  // Carregar estatísticas
  const loadAutomationStats = async () => {
    if (!professional?.id) return;
    
    try {
      const { data, error } = await safeSupabaseCall(
        () => supabase
          .from('automation_logs')
          .select('*')
          .eq('professional_id', professional.id)
          .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      );
      
      if (error) {
        console.error('Erro ao carregar estatísticas:', error);
        return;
      }
      
      const stats = {
        totalSent: data?.length || 0,
        confirmationsSent: data?.filter(log => log.event_type === 'confirmation').length || 0,
        remindersSent: data?.filter(log => log.event_type === 'reminder').length || 0,
        successRate: data?.length ? (data.filter(log => log.status === 'sent').length / data.length) * 100 : 0,
        lastWeekSent: data?.filter(log => 
          new Date(log.created_at) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        ).length || 0,
        avgResponseTime: 0 // Implementar se necessário
      };
      
      setAutomationStats(stats);
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  // Atualizar configuração
  const updateConfig = async (updates: Partial<WhatsAppConfig>) => {
    if (!config.id) return;
    
    try {
      const { data, error } = await supabase
        .from('whatsapp_configs')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', config.id)
        .select()
        .single();
      
      if (error) {
        console.error('Erro ao atualizar configuração:', error);
        toast({
          title: 'Erro',
          description: 'Não foi possível salvar as configurações',
          variant: 'destructive'
        });
        return;
      }
      
      if (data) {
        setConfig(data);
        toast({
          title: 'Sucesso',
          description: 'Configurações salvas com sucesso!',
          variant: 'default'
        });
      }
    } catch (error) {
      console.error('Erro ao atualizar configuração:', error);
    }
  };

  // Templates padrão
  const getDefaultConfirmationTemplate = () => {
    return `Olá {clientName}! 👋

Seu agendamento foi confirmado com sucesso!

📅 Data: {date}
⏰ Horário: {time}
👨‍⚕️ Profissional: {professionalName}
🔧 Serviço: {serviceName}
📍 Endereço: {professionalAddress}

✅ Código de confirmação: {confirmationCode}

Em caso de dúvidas, entre em contato conosco.

Obrigado!`;
  };

  const getDefaultReminderTemplate = () => {
    return `Olá {clientName}! 👋

⏰ Este é um lembrete do seu agendamento:

📅 Data: {date}
⏰ Horário: {time}
👨‍⚕️ Profissional: {professionalName}
🔧 Serviço: {serviceName}

Nos vemos em breve!

Em caso de dúvidas ou necessidade de reagendamento, entre em contato conosco.`;
  };

  const handleTestConnection = async () => {
    if (!instanceId.trim()) {
      toast({
        title: 'Erro',
        description: 'Digite o ID da instância para testar.',
        variant: 'destructive'
      });
      return;
    }

    setIsTestingConnection(true);
    try {
      const isConnected = await evolutionApi.testConnection(instanceId);
      setConnectionStatus(isConnected ? 'connected' : 'disconnected');
      
      toast({
        title: isConnected ? 'Conexão OK!' : 'Falha na conexão',
        description: isConnected 
          ? 'A integração está funcionando corretamente.' 
          : 'Verifique o ID da instância e tente novamente.',
        variant: isConnected ? 'default' : 'destructive'
      });
    } catch (error) {
      console.error('Erro ao testar conexão:', error);
      setConnectionStatus('disconnected');
      toast({
        title: 'Erro',
        description: 'Não foi possível testar a conexão.',
        variant: 'destructive'
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleCreateInstance = async () => {
    if (!professional?.id) {
      toast({ title: 'Erro', description: 'Dados do profissional não encontrados.', variant: 'destructive' });
      return;
    }

    setIsCreatingInstance(true);
    try {
      const instanceName = `agenda_livre_${professional.id.replace(/-/g, '_')}`;
      console.log('🔧 Criando instância via Edge Function:', instanceName);

      // Registrar no banco antes de criar na Evolution
      await supabase.from('whatsapp_connection').upsert({
        instance_name: instanceName,
        professional_id: professional.id,
        professional_name: professional.name,
        status: 'qr_ready',
        updated_at: new Date().toISOString()
      }, { onConflict: 'instance_name' });

      // Criar instância via Edge Function (server-side, sem CSP)
      const result = await callWhatsAppQR('create', instanceName);
      console.log('📋 Resultado da criação:', result);

      // Atualizar profissional
      await updateProfessional({ evolution_instance_id: instanceName });

      // Atualizar config
      if (config.id) {
        await updateConfig({ instance_id: instanceName, is_active: true });
      } else {
        setConfig(prev => ({ ...prev, instance_id: instanceName, is_active: true }));
      }

      setInstanceId(instanceName);
      setConnectionStatus('disconnected');

      if (result.qrCode) {
        setQrCode(result.qrCode);
        // Salvar QR no banco
        await supabase.from('whatsapp_connection').update({
          qr_code: result.qrCode,
          status: 'qr_ready',
          updated_at: new Date().toISOString()
        }).eq('instance_name', instanceName);
      }

      toast({ title: 'Instância criada!', description: 'Escaneie o QR Code para conectar seu WhatsApp.' });
      setActiveTab('connection');
    } catch (error) {
      console.error('❌ Erro ao criar instância:', error);
      toast({ title: 'Erro', description: error.message || 'Não foi possível criar a instância WhatsApp.', variant: 'destructive' });
    } finally {
      setIsCreatingInstance(false);
    }
  };

  const handleDeleteInstance = async () => {
    if (!config.instance_id) return;
    
    try {
      setIsLoading(true);
      console.log('🗑️ Removendo instância:', config.instance_id);

      // Deletar via Edge Function (server-side)
      await callWhatsAppQR('delete', config.instance_id).catch(e => console.warn('Delete error (ignorado):', e));

      // Limpar banco
      await supabase.from('whatsapp_connection').delete().eq('instance_name', config.instance_id);
      await supabase.from('professionals').update({ evolution_instance_id: null }).eq('id', professional?.id);

      await updateConfig({ instance_id: '', is_active: false, phone_number: '' });
      setInstanceId('');
      setQrCode(null);
      setPhoneNumber('');
      setConnectionStatus('unknown');
      setIsConnected(false);

      toast({ title: 'Sucesso', description: 'Instância removida com sucesso!', variant: 'default' });
    } catch (error) {
      console.error('Erro ao remover instância:', error);
      toast({ title: 'Erro', description: error.message || 'Não foi possível remover a instância', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const getQRCode = async () => {
    if (!config.instance_id) return;
    try {
      const result = await callWhatsAppQR('qr', config.instance_id);
      if (result.qrCode) setQrCode(result.qrCode);
    } catch (error) {
      console.error('Erro ao obter QR Code:', error);
    }
  };

  const handleRefreshQR = async () => {
    if (!config.instance_id) {
      toast({ title: 'Erro', description: 'Nenhuma instância configurada', variant: 'destructive' });
      return;
    }

    setIsLoading(true);
    try {
      const result = await callWhatsAppQR('qr', config.instance_id);
      if (result.qrCode) {
        setQrCode(result.qrCode);
        toast({ title: 'QR Code atualizado', description: 'Escaneie o novo código para conectar', variant: 'default' });
      } else {
        throw new Error('QR Code não disponível');
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar QR Code:', error);
      toast({ title: 'Erro', description: 'Não foi possível atualizar o QR Code', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      await updateConfig({
        confirmation_enabled: config.confirmation_enabled,
        reminder_enabled: config.reminder_enabled,
        confirmation_delay_minutes: config.confirmation_delay_minutes,
        reminder_delay_hours: config.reminder_delay_hours,
        confirmation_template: config.confirmation_template,
        reminder_template: config.reminder_template
      });
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
    }
  };

  const handleSendTestMessage = async () => {
    if (!testPhone.trim() || !testMessage.trim()) {
      toast({
        title: 'Erro',
        description: 'Preencha o número e a mensagem de teste',
        variant: 'destructive'
      });
      return;
    }

    if (!config.instance_id) {
      toast({
        title: 'Erro',
        description: 'Instância WhatsApp não configurada',
        variant: 'destructive'
      });
      return;
    }

    try {
      setIsLoading(true);
      
      const result = await evolutionApi.sendWhatsAppMessage({
        phone: testPhone,
        message: testMessage,
        isGroup: false
      });

      if (result && typeof result === 'object' && result !== null && 'success' in result && result.success) {
        toast({
          title: 'Sucesso',
          description: 'Mensagem de teste enviada com sucesso!',
          variant: 'default'
        });
        setTestPhone('');
        setTestMessage('');
      } else {
        const errorMessage = result && typeof result === 'object' && result !== null && 'error' in result ? (result as any).error : 'Erro ao enviar mensagem';
        throw new Error(errorMessage || 'Erro ao enviar mensagem');
      }
    } catch (error) {
      console.error('Erro ao enviar mensagem de teste:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível enviar a mensagem de teste',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTemplateChange = (field: 'confirmation_template' | 'reminder_template', value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleConfigChange = (field: keyof WhatsAppConfig, value: any) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copiado!',
      description: 'Texto copiado para a área de transferência',
      variant: 'default'
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Automação WhatsApp</h2>
          <p className="text-gray-600">Configure mensagens automáticas via Evolution API</p>
        </div>
        <div className="flex items-center space-x-2">
          {phoneNumber && (
            <div className="flex items-center text-sm text-gray-600">
              <Smartphone className="w-4 h-4 mr-1" />
              {phoneNumber}
            </div>
          )}
          <Badge className={
            connectionStatus === 'connected' 
              ? 'bg-green-100 text-green-800' 
              : connectionStatus === 'disconnected'
              ? 'bg-red-100 text-red-800'
              : 'bg-gray-100 text-gray-800'
          }>
            <div className={`w-2 h-2 rounded-full mr-2 ${
              connectionStatus === 'connected' 
                ? 'bg-green-500' 
                : connectionStatus === 'disconnected'
                ? 'bg-red-500'
                : 'bg-gray-500'
            }`}></div>
            {connectionStatus === 'connected' ? 'Conectado' : 
             connectionStatus === 'disconnected' ? 'Desconectado' : 'Não testado'}
          </Badge>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Mensagens Enviadas (30d)</p>
                <p className="text-2xl font-bold text-gray-900">{automationStats.totalSent}</p>
              </div>
              <div className="text-green-600">
                <Send className="w-5 h-5" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Confirmações</p>
                <p className="text-2xl font-bold text-gray-900">{automationStats.confirmationsSent}</p>
              </div>
              <div className="text-blue-600">
                <CheckCircle className="w-5 h-5" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Lembretes</p>
                <p className="text-2xl font-bold text-gray-900">{automationStats.remindersSent}</p>
              </div>
              <div className="text-orange-600">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Taxa de Sucesso</p>
                <p className="text-2xl font-bold text-gray-900">{automationStats.successRate.toFixed(1)}%</p>
              </div>
              <div className="text-purple-600">
                <BarChart3 className="w-5 h-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'connection', label: 'Conexão', icon: <QrCode className="w-4 h-4" /> },
            { id: 'settings', label: 'Configurações', icon: <Settings className="w-4 h-4" /> },
            { id: 'templates', label: 'Templates', icon: <MessageCircle className="w-4 h-4" /> },
            { id: 'automation', label: 'Automação', icon: <Zap className="w-4 h-4" /> },
            { id: 'analytics', label: 'Relatórios', icon: <Users className="w-4 h-4" /> }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="connection" className="flex items-center space-x-2">
            <Smartphone className="w-4 h-4" />
            <span>Conexão</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center space-x-2">
            <Settings className="w-4 h-4" />
            <span>Configurações</span>
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center space-x-2">
            <MessageSquare className="w-4 h-4" />
            <span>Templates</span>
          </TabsTrigger>
          <TabsTrigger value="automation" className="flex items-center space-x-2">
            <Bot className="w-4 h-4" />
            <span>Automação</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center space-x-2">
            <BarChart3 className="w-4 h-4" />
            <span>Relatórios</span>
          </TabsTrigger>
        </TabsList>
        
        {/* Aba de Conexão */}
        <TabsContent value="connection" className="space-y-6 mt-6">
          {!config.instance_id ? (
            <div className="space-y-6">
              {/* Card de Informações sobre WhatsApp */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <MessageCircle className="w-8 h-8 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Automação WhatsApp</h3>
                      <p className="text-gray-600 mb-4">
                        Configure sua instância do WhatsApp para enviar mensagens automáticas de confirmação e lembrete para seus clientes.
                      </p>
                      <div className="space-y-2 text-sm text-gray-600">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>Confirmações automáticas de agendamento</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>Lembretes antes dos compromissos</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>Templates personalizáveis de mensagem</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>Integração com Evolution API</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Card de Criação de Instância */}
              <Card>
                <CardContent className="p-6">
                  <div className="text-center">
                    <div className="mb-4">
                      <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                        <Smartphone className="w-8 h-8 text-blue-600" />
                      </div>
                    </div>
                    <h3 className="text-lg font-medium mb-2">Criar Instância WhatsApp</h3>
                    <p className="text-gray-600 mb-6">
                      Para começar a usar a automação, você precisa criar uma instância do WhatsApp vinculada ao seu perfil.
                    </p>
                    
                    {/* Passos para criação */}
                    <div className="mb-6 text-left max-w-md mx-auto">
                      <h4 className="font-medium mb-3 text-center">Como funciona:</h4>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs font-medium text-blue-600">1</div>
                          <p className="text-sm text-gray-600">Criamos uma instância única para você</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs font-medium text-blue-600">2</div>
                          <p className="text-sm text-gray-600">Você escaneia o QR Code com seu WhatsApp</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs font-medium text-blue-600">3</div>
                          <p className="text-sm text-gray-600">Configuramos as mensagens automáticas</p>
                        </div>
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs font-medium text-blue-600">4</div>
                          <p className="text-sm text-gray-600">Seus clientes recebem mensagens automáticas</p>
                        </div>
                      </div>
                    </div>

                    <Button 
                      onClick={handleCreateInstance} 
                      disabled={isCreatingInstance}
                      size="lg"
                      className="w-full max-w-xs"
                    >
                      {isCreatingInstance ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Criando Instância...
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 mr-2" />
                          Criar Instância WhatsApp
                        </>
                      )}
                    </Button>
                    
                    {isCreatingInstance && (
                      <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                        <p className="text-sm text-blue-700">
                          Aguarde enquanto criamos sua instância... Isso pode levar alguns segundos.
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium">Status da Conexão</h3>
                  <p className="text-gray-600">Escaneie o QR Code para conectar seu WhatsApp</p>
                </div>
                <Badge variant={connectionStatus === 'connected' ? 'default' : 'destructive'}>
                  {connectionStatus === 'connected' ? 'Conectado' : 'Desconectado'}
                </Badge>
              </div>
              
              {connectionStatus !== 'connected' && qrCode && (
                <div className="flex flex-col items-center justify-center p-6 border rounded-lg">
                  <div className="mb-4">
                    <img src={qrCode} alt="QR Code" className="w-64 h-64" />
                  </div>
                  <p className="text-sm text-gray-600 mb-4">Abra o WhatsApp no seu celular e escaneie o QR Code acima</p>
                  <Button onClick={handleRefreshQR} variant="outline" size="sm" disabled={isLoading}>
                     <RefreshCw className="w-4 h-4 mr-2" />
                     {isLoading ? 'Atualizando...' : 'Atualizar QR Code'}
                   </Button>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <QrCode className="w-5 h-5 text-gray-600" />
                    <span className="font-medium">ID da Instância</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <p className="text-sm text-gray-600">{config.instance_id}</p>
                    <Button variant="ghost" size="sm" onClick={() => copyToClipboard(config.instance_id)}>
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Phone className="w-5 h-5 text-gray-600" />
                    <span className="font-medium">Número de Telefone</span>
                  </div>
                  <p className="text-sm text-gray-600">{phoneNumber || 'Não conectado'}</p>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2">
                <Button onClick={checkInstanceStatus} disabled={isLoading}>
                  {isLoading ? 'Verificando...' : 'Verificar Status'}
                </Button>
                <Button onClick={handleRefreshQR} variant="outline" disabled={isLoading}>
                   {isLoading ? 'Atualizando...' : 'Gerar QR Code'}
                 </Button>
                <Button onClick={handleRestartInstance} variant="secondary" disabled={isLoading}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  {isLoading ? 'Reiniciando...' : 'Reiniciar Instância'}
                </Button>
                <Button onClick={handleDeleteInstance} variant="destructive" disabled={isLoading}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Remover Instância
                </Button>
              </div>
            </div>
          )}
        </TabsContent>
        
        {/* Aba de Configurações */}
        <TabsContent value="settings" className="space-y-6 mt-6">
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Configurações Gerais</h3>
              
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-2">
                  <Bot className="w-5 h-5 text-gray-600" />
                  <div>
                    <p className="font-medium">Automação Ativa</p>
                    <p className="text-sm text-gray-600">Ativar/desativar toda a automação de WhatsApp</p>
                  </div>
                </div>
                <Switch 
                  checked={config.is_active} 
                  onCheckedChange={(checked) => handleConfigChange('is_active', checked)} 
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="confirmationDelay">Atraso para Confirmação (minutos)</Label>
                  <Input
                    id="confirmationDelay"
                    type="number"
                    value={config.confirmation_delay_minutes}
                    onChange={(e) => handleConfigChange('confirmation_delay_minutes', parseInt(e.target.value) || 0)}
                    min="0"
                  />
                  <p className="text-sm text-gray-600">Tempo após o agendamento para enviar a confirmação</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="reminderDelay">Atraso para Lembrete (horas)</Label>
                  <Input
                    id="reminderDelay"
                    type="number"
                    value={config.reminder_delay_hours}
                    onChange={(e) => handleConfigChange('reminder_delay_hours', parseInt(e.target.value) || 0)}
                    min="0"
                  />
                  <p className="text-sm text-gray-600">Tempo antes do agendamento para enviar o lembrete</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Tipos de Mensagens</h3>
              
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="font-medium">Mensagens de Confirmação</p>
                    <p className="text-sm text-gray-600">Enviar confirmação após agendamento</p>
                  </div>
                </div>
                <Switch 
                  checked={config.confirmation_enabled} 
                  onCheckedChange={(checked) => handleConfigChange('confirmation_enabled', checked)} 
                />
              </div>
              
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="font-medium flex items-center gap-2">
                      Mensagens de Lembrete
                      {isFreePlan && (
                        <Badge variant="outline" className="text-xs text-amber-700 border-amber-300 gap-1">
                          <Lock className="w-3 h-3" />
                          Start ou superior
                        </Badge>
                      )}
                    </p>
                    <p className="text-sm text-gray-600">Enviar lembrete antes do agendamento</p>
                  </div>
                </div>
                <Switch 
                  checked={config.reminder_enabled && !isFreePlan} 
                  onCheckedChange={(checked) => {
                    if (isFreePlan) {
                      toast({ title: 'Recurso indisponível', description: 'Lembretes automáticos estão disponíveis a partir do plano Start.', variant: 'destructive' });
                      return;
                    }
                    handleConfigChange('reminder_enabled', checked);
                  }}
                  disabled={isFreePlan}
                />
              </div>
            </div>
            
            <div className="flex justify-end">
              <Button onClick={handleSaveSettings} disabled={isLoading}>
                <Save className="w-4 h-4 mr-2" />
                Salvar Configurações
              </Button>
            </div>
          </div>
        </TabsContent>
        
        {/* Aba de Templates */}
        <TabsContent value="templates" className="space-y-6 mt-6">
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Template de Confirmação</h3>
              <Textarea
                value={config.confirmation_template}
                onChange={(e) => handleTemplateChange('confirmation_template', e.target.value)}
                placeholder="Digite a mensagem de confirmação"
                rows={8}
              />
              <div className="p-3 bg-gray-50 rounded-md">
                <p className="text-sm font-medium mb-1">Variáveis disponíveis:</p>
                <div className="flex flex-wrap gap-2">
                  {['clientName', 'date', 'time', 'professionalName', 'serviceName', 'confirmationCode'].map((variable) => (
                    <Badge key={variable} variant="outline" className="cursor-pointer" onClick={() => handleTemplateChange('confirmation_template', config.confirmation_template + `{${variable}}`)}>
                      {`{${variable}}`}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <h3 className="text-lg font-medium flex items-center gap-2">
                Template de Lembrete
                {isFreePlan && (
                  <Badge variant="outline" className="text-xs text-amber-700 border-amber-300 gap-1">
                    <Lock className="w-3 h-3" />
                    Start ou superior
                  </Badge>
                )}
              </h3>
              {isFreePlan ? (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
                  <Lock className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">Recurso disponível a partir do plano Start</p>
                    <p className="text-sm text-amber-700 mt-1">Faça upgrade para configurar e enviar lembretes automáticos aos seus clientes.</p>
                    <Button size="sm" className="mt-3" onClick={() => window.location.href = '/app/subscription'}>
                      Ver planos
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <Textarea
                    value={config.reminder_template}
                    onChange={(e) => handleTemplateChange('reminder_template', e.target.value)}
                    placeholder="Digite a mensagem de lembrete"
                    rows={8}
                  />
                  <div className="p-3 bg-gray-50 rounded-md">
                    <p className="text-sm font-medium mb-1">Variáveis disponíveis:</p>
                    <div className="flex flex-wrap gap-2">
                      {['clientName', 'date', 'time', 'professionalName', 'serviceName'].map((variable) => (
                        <Badge key={variable} variant="outline" className="cursor-pointer" onClick={() => handleTemplateChange('reminder_template', config.reminder_template + `{${variable}}`)}>
                          {`{${variable}}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            
            <div className="flex justify-end">
              <Button onClick={handleSaveSettings} disabled={isLoading}>
                <Save className="w-4 h-4 mr-2" />
                Salvar Templates
              </Button>
            </div>
          </div>
          
          <div className="border-t pt-6 mt-6">
            <h3 className="text-lg font-medium mb-4">Testar Mensagem</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="testPhone">Número de Telefone</Label>
                <Input
                  id="testPhone"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="Ex: (11) 98765-4321"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="testMessage">Mensagem de Teste</Label>
                <Textarea
                  id="testMessage"
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  placeholder="Digite a mensagem de teste"
                  rows={4}
                />
              </div>
              
              <Button 
                onClick={handleSendTestMessage} 
                disabled={!config.instance_id || !testPhone || !testMessage || isLoading}
              >
                <Send className="w-4 h-4 mr-2" />
                Enviar Mensagem de Teste
              </Button>
            </div>
          </div>
        </TabsContent>
        
        {/* Aba de Automação */}
        <TabsContent value="automation" className="space-y-6 mt-6">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Confirmações</CardTitle>
                  <CardDescription>Status das mensagens de confirmação</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge variant={config.confirmation_enabled ? 'default' : 'secondary'}>
                        {config.confirmation_enabled ? 'Ativo' : 'Inativo'}
                      </Badge>
                      <span className="text-sm text-gray-600">
                        Enviadas: {automationStats.confirmationsSent}
                      </span>
                    </div>
                    <CheckCircle className={`w-5 h-5 ${config.confirmation_enabled ? 'text-green-600' : 'text-gray-400'}`} />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Lembretes</CardTitle>
                  <CardDescription>Status das mensagens de lembrete</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge variant={config.reminder_enabled ? 'default' : 'secondary'}>
                        {config.reminder_enabled ? 'Ativo' : 'Inativo'}
                      </Badge>
                      <span className="text-sm text-gray-600">
                        Enviadas: {automationStats.remindersSent}
                      </span>
                    </div>
                    <Clock className={`w-5 h-5 ${config.reminder_enabled ? 'text-blue-600' : 'text-gray-400'}`} />
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>Fluxo de Automação</CardTitle>
                <CardDescription>Como funciona o processo de automação</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start space-x-4">
                    <div className="bg-blue-100 p-2 rounded-full">
                      <MessageCircle className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-medium">1. Agendamento Realizado</h4>
                      <p className="text-sm text-gray-600">Cliente realiza um agendamento através do sistema</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-4">
                    <div className="bg-green-100 p-2 rounded-full">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h4 className="font-medium">2. Confirmação Enviada</h4>
                      <p className="text-sm text-gray-600">Após {config.confirmation_delay_minutes} minutos, uma mensagem de confirmação é enviada</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-4">
                    <div className="bg-orange-100 p-2 rounded-full">
                      <Clock className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <h4 className="font-medium">3. Lembrete Enviado</h4>
                      <p className="text-sm text-gray-600">{config.reminder_delay_hours} horas antes do agendamento, um lembrete é enviado</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        {/* Aba de Relatórios */}
        <TabsContent value="analytics" className="space-y-6 mt-6">
          <div className="text-center p-6 border rounded-lg">
            <div className="mb-4">
              <BarChart3 className="w-12 h-12 mx-auto text-gray-400" />
            </div>
            <h3 className="text-lg font-medium mb-2">Relatórios em Desenvolvimento</h3>
            <p className="text-gray-600">Estatísticas detalhadas e gráficos estarão disponíveis em breve.</p>
            
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg">
                <p className="text-sm font-medium text-gray-600">Mensagens na Última Semana</p>
                <p className="text-2xl font-bold">{automationStats.lastWeekSent}</p>
              </div>
              
              <div className="p-4 border rounded-lg">
                <p className="text-sm font-medium text-gray-600">Taxa de Sucesso</p>
                <p className="text-2xl font-bold">{automationStats.successRate.toFixed(1)}%</p>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default WhatsAppAutomation;
