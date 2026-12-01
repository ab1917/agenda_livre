/**
 * Componente de formulário para configurações de lembrete
 * 
 * Este componente permite aos profissionais configurar
 * seus lembretes automáticos de agendamento.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Clock, 
  MessageSquare, 
  Mail, 
  Smartphone, 
  Settings, 
  Save, 
  RotateCcw,
  AlertCircle,
  CheckCircle,
  Plus,
  X,
  Info
} from 'lucide-react';
import { useReminderSettings } from '@/hooks/useReminderSettings';
import type { 
  NotificationChannel, 
  UpdateReminderSettingsRequest 
} from '@/types/reminder.types';

// =====================================================
// TIPOS DO COMPONENTE
// =====================================================

interface ReminderSettingsFormProps {
  professionalId: string;
  onSettingsChange?: (settings: any) => void;
  className?: string;
}

interface ReminderTimeInputProps {
  times: number[];
  onChange: (times: number[]) => void;
  disabled?: boolean;
}

interface TemplateEditorProps {
  template: string;
  onChange: (template: string) => void;
  placeholder: string;
  maxLength?: number;
  disabled?: boolean;
  variables: string[];
}

// =====================================================
// COMPONENTE DE TEMPOS DE LEMBRETE
// =====================================================

const ReminderTimeInput: React.FC<ReminderTimeInputProps> = ({ 
  times, 
  onChange, 
  disabled = false 
}) => {
  const [newTime, setNewTime] = useState<string>('');

  const addTime = () => {
    const minutes = parseInt(newTime);
    if (minutes && minutes > 0 && !times.includes(minutes)) {
      const newTimes = [...times, minutes].sort((a, b) => b - a);
      onChange(newTimes);
      setNewTime('');
    }
  };

  const removeTime = (timeToRemove: number) => {
    onChange(times.filter(time => time !== timeToRemove));
  };

  const formatTime = (minutes: number): string => {
    if (minutes < 60) return `${minutes}min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}min` : ''}`;
    return `${Math.floor(minutes / 1440)}d${Math.floor((minutes % 1440) / 60) ? ` ${Math.floor((minutes % 1440) / 60)}h` : ''}`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {times.map((time) => (
          <Badge key={time} variant="secondary" className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatTime(time)}
            {!disabled && (
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                onClick={() => removeTime(time)}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </Badge>
        ))}
      </div>
      
      {!disabled && (
        <div className="flex gap-2">
          <Input
            type="number"
            placeholder="Minutos antes"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            className="w-32"
            min="5"
            max="10080"
          />
          <Button onClick={addTime} size="sm" disabled={!newTime}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      )}
      
      <div className="text-xs text-muted-foreground">
        Exemplos: 30 (30min), 120 (2h), 1440 (1 dia)
      </div>
    </div>
  );
};

// =====================================================
// COMPONENTE DE EDITOR DE TEMPLATE
// =====================================================

const TemplateEditor: React.FC<TemplateEditorProps> = ({
  template,
  onChange,
  placeholder,
  maxLength = 1000,
  disabled = false,
  variables
}) => {
  const [charCount, setCharCount] = useState(template.length);

  const handleChange = (value: string) => {
    setCharCount(value.length);
    onChange(value);
  };

  const insertVariable = (variable: string) => {
    const newTemplate = template + `{${variable}}`;
    handleChange(newTemplate);
  };

  return (
    <div className="space-y-3">
      <Textarea
        value={template}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="min-h-[120px] resize-none"
        maxLength={maxLength}
        disabled={disabled}
      />
      
      <div className="flex justify-between items-center">
        <div className="flex flex-wrap gap-1">
          {variables.map((variable) => (
            <Button
              key={variable}
              variant="outline"
              size="sm"
              onClick={() => insertVariable(variable)}
              disabled={disabled}
              className="h-6 text-xs"
            >
              {`{${variable}}`}
            </Button>
          ))}
        </div>
        
        <div className={`text-xs ${charCount > maxLength * 0.9 ? 'text-destructive' : 'text-muted-foreground'}`}>
          {charCount}/{maxLength}
        </div>
      </div>
    </div>
  );
};

// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

export const ReminderSettingsForm: React.FC<ReminderSettingsFormProps> = ({
  professionalId,
  onSettingsChange,
  className = ''
}) => {
  const {
    settings,
    isLoading,
    error,
    updateSettings,
    toggleActive,
    resetToDefaults,
    isChannelEnabled,
    validateSettings
  } = useReminderSettings({
    professionalId,
    autoLoad: true,
    onSettingsChange
  });

  // Estado local do formulário
  const [formData, setFormData] = useState<UpdateReminderSettingsRequest>({});
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [hasChanges, setHasChanges] = useState(false);

  // Variáveis disponíveis para templates
  const templateVariables = [
    'clientName',
    'professionalName', 
    'appointmentDate',
    'appointmentTime',
    'serviceName',
    'professionalAddress',
    'confirmationCode',
    'location'
  ];

  // =====================================================
  // EFEITOS
  // =====================================================

  // Sincronizar com configurações carregadas
  useEffect(() => {
    if (settings) {
      console.log('🔄 Sincronizando formData com configurações carregadas:', settings);
      setFormData({
        isActive: settings.isActive,
        reminderTimes: settings.reminderTimes,
        notificationChannels: settings.notificationChannels,
        whatsappTemplate: settings.whatsappTemplate,
        emailTemplate: settings.emailTemplate,
        smsTemplate: settings.smsTemplate,
        autoCancelHours: settings.autoCancelHours,
        quietHoursEnabled: settings.quietHoursEnabled ?? true,
        quietHoursStart: settings.quietHoursStart ?? '20:00:00',
        quietHoursEnd: settings.quietHoursEnd ?? '06:00:00',
        timezone: settings.timezone ?? 'America/Sao_Paulo'
      });
      setHasChanges(false);
    }
  }, [settings]);

  // Recarregar configurações quando o componente volta ao foco
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && professionalId) {
        console.log('🔄 Página voltou ao foco, recarregando configurações');
        // Pequeno delay para garantir que a página esteja totalmente carregada
        setTimeout(() => {
          window.location.reload();
        }, 100);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [professionalId]);

  // Sincronizar formData após atualizações bem-sucedidas
  // Isso garante que o estado local seja atualizado quando
  // as configurações são salvas com sucesso
  useEffect(() => {
    if (settings && !isLoading && !error) {
      // Verificar se há diferenças entre formData e settings
      const needsSync = (
        formData.isActive !== settings.isActive ||
        JSON.stringify(formData.reminderTimes) !== JSON.stringify(settings.reminderTimes) ||
        JSON.stringify(formData.notificationChannels) !== JSON.stringify(settings.notificationChannels) ||
        formData.whatsappTemplate !== settings.whatsappTemplate ||
        formData.emailTemplate !== settings.emailTemplate ||
        formData.smsTemplate !== settings.smsTemplate ||
        formData.autoCancelHours !== settings.autoCancelHours
      );

      if (needsSync && !hasChanges) {
        // Sincronizar apenas se não há mudanças pendentes do usuário
        setFormData({
          isActive: settings.isActive,
          reminderTimes: settings.reminderTimes,
          notificationChannels: settings.notificationChannels,
          whatsappTemplate: settings.whatsappTemplate,
          emailTemplate: settings.emailTemplate,
          smsTemplate: settings.smsTemplate,
          autoCancelHours: settings.autoCancelHours
        });
      }
    }
  }, [settings, isLoading, error, formData, hasChanges]);

  // Validar mudanças
  useEffect(() => {
    if (hasChanges) {
      const errors = validateSettings(formData);
      setValidationErrors(errors);
    }
  }, [formData, hasChanges, validateSettings]);

  // =====================================================
  // HANDLERS
  // =====================================================

  const handleFieldChange = (field: keyof UpdateReminderSettingsRequest, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleChannelToggle = (channel: NotificationChannel, checked: boolean) => {
    // Obter o valor atual dos canais do settings (fonte de verdade)
    const currentChannels = settings?.notificationChannels || [];
    
    let newChannels: NotificationChannel[];
    if (checked) {
      // Adicionar canal se não existir
      newChannels = currentChannels.includes(channel)
        ? currentChannels
        : [...currentChannels, channel];
    } else {
      // Remover canal
      newChannels = currentChannels.filter(c => c !== channel);
    }
    
    // Atualizar formData diretamente com o novo estado
    setFormData(prev => ({
      ...prev,
      notificationChannels: newChannels
    }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (validationErrors.length > 0) return;

    try {
      await updateSettings(formData);
      setHasChanges(false);
    } catch (err) {
      console.error('Erro ao salvar configurações:', err);
    }
  };

  const handleReset = async () => {
    try {
      await resetToDefaults();
      setHasChanges(false);
    } catch (err) {
      console.error('Erro ao restaurar padrões:', err);
    }
  };

  /**
   * Manipula a alternância do status ativo/inativo
   */
  const handleToggleActive = async (active: boolean) => {
    const previousState = formData.isActive;
    
    console.log(`🔄 Iniciando toggle: ${previousState} -> ${active}`);
    
    // Atualizar estado local imediatamente para feedback visual
    setFormData(prev => ({ ...prev, isActive: active }));
    
    try {
      await toggleActive(active);
      console.log(`✅ Toggle realizado com sucesso: ${active}`);
      
      // Forçar atualização do estado após sucesso
      setTimeout(() => {
        setFormData(prev => ({ ...prev, isActive: active }));
      }, 200);
      
    } catch (error) {
      // Reverter estado local em caso de erro
      console.error('❌ Erro no toggle, revertendo estado:', error);
      setFormData(prev => ({ ...prev, isActive: previousState }));
    }
  };

  // =====================================================
  // RENDER
  // =====================================================

  if (isLoading && !settings) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  if (error && !settings) {
    return (
      <Card className={className}>
        <CardContent className="py-8">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header com controle principal */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Configurações de Lembrete
              </CardTitle>
              <CardDescription>
                Configure lembretes automáticos para seus agendamentos
              </CardDescription>
            </div>
            
            <div className="flex items-center gap-2">
              <Label htmlFor="reminder-active">Ativo</Label>
              <Switch
                id="reminder-active"
                checked={formData.isActive ?? settings?.isActive ?? false}
                onCheckedChange={handleToggleActive}
                disabled={isLoading}
              />
            </div>
          </div>
        </CardHeader>

        {(formData.isActive ?? settings?.isActive) && (
          <CardContent>
            <Tabs defaultValue="timing" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="timing">Horários</TabsTrigger>
                <TabsTrigger value="channels">Canais</TabsTrigger>
                <TabsTrigger value="templates">Templates</TabsTrigger>
                <TabsTrigger value="schedule">Período</TabsTrigger>
                <TabsTrigger value="advanced">Avançado</TabsTrigger>
              </TabsList>

              {/* Aba de Horários */}
              <TabsContent value="timing" className="space-y-4">
                <div>
                  <Label className="text-base font-medium">Tempos de Lembrete</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Configure quando os lembretes devem ser enviados antes do agendamento
                  </p>
                  
                  <ReminderTimeInput
                    times={formData.reminderTimes || settings?.reminderTimes || []}
                    onChange={(times) => handleFieldChange('reminderTimes', times)}
                    disabled={isLoading}
                  />
                </div>
              </TabsContent>

              {/* Aba de Canais */}
              <TabsContent value="channels" className="space-y-4">
                <div>
                  <Label className="text-base font-medium">Canais de Notificação</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Selecione como os lembretes devem ser enviados
                  </p>
                  
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="whatsapp"
                        checked={formData.notificationChannels?.includes('whatsapp') ?? isChannelEnabled('whatsapp')}
                        onCheckedChange={(checked) => handleChannelToggle('whatsapp', checked as boolean)}
                        disabled={isLoading}
                      />
                      <Label htmlFor="whatsapp" className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-green-600" />
                        WhatsApp
                      </Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="email"
                        checked={formData.notificationChannels?.includes('email') ?? isChannelEnabled('email')}
                        onCheckedChange={(checked) => handleChannelToggle('email', checked as boolean)}
                        disabled={isLoading}
                      />
                      <Label htmlFor="email" className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-blue-600" />
                        Email
                      </Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="sms"
                        checked={formData.notificationChannels?.includes('sms') ?? isChannelEnabled('sms')}
                        onCheckedChange={(checked) => handleChannelToggle('sms', checked as boolean)}
                        disabled={isLoading}
                      />
                      <Label htmlFor="sms" className="flex items-center gap-2">
                        <Smartphone className="h-4 w-4 text-orange-600" />
                        SMS
                      </Label>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Aba de Templates */}
              <TabsContent value="templates" className="space-y-6">
                {/* Template WhatsApp */}
                {(formData.notificationChannels?.includes('whatsapp') ?? isChannelEnabled('whatsapp')) && (
                  <div>
                    <Label className="text-base font-medium flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-green-600" />
                      Template WhatsApp
                    </Label>
                    <p className="text-sm text-muted-foreground mb-3">
                      Mensagem que será enviada via WhatsApp
                    </p>
                    
                    <TemplateEditor
                      template={formData.whatsappTemplate || settings?.whatsappTemplate || ''}
                      onChange={(template) => handleFieldChange('whatsappTemplate', template)}
                      placeholder="Digite o template para WhatsApp..."
                      disabled={isLoading}
                      variables={templateVariables}
                    />
                  </div>
                )}

                {/* Template Email */}
                {(formData.notificationChannels?.includes('email') ?? isChannelEnabled('email')) && (
                  <div>
                    <Label className="text-base font-medium flex items-center gap-2">
                      <Mail className="h-4 w-4 text-blue-600" />
                      Template Email
                    </Label>
                    <p className="text-sm text-muted-foreground mb-3">
                      Mensagem que será enviada por email
                    </p>
                    
                    <TemplateEditor
                      template={formData.emailTemplate || settings?.emailTemplate || ''}
                      onChange={(template) => handleFieldChange('emailTemplate', template)}
                      placeholder="Digite o template para email..."
                      disabled={isLoading}
                      variables={templateVariables}
                    />
                  </div>
                )}

                {/* Template SMS */}
                {(formData.notificationChannels?.includes('sms') ?? isChannelEnabled('sms')) && (
                  <div>
                    <Label className="text-base font-medium flex items-center gap-2">
                      <Smartphone className="h-4 w-4 text-orange-600" />
                      Template SMS
                    </Label>
                    <p className="text-sm text-muted-foreground mb-3">
                      Mensagem que será enviada por SMS (máximo 160 caracteres)
                    </p>
                    
                    <TemplateEditor
                      template={formData.smsTemplate || settings?.smsTemplate || ''}
                      onChange={(template) => handleFieldChange('smsTemplate', template)}
                      placeholder="Digite o template para SMS..."
                      maxLength={160}
                      disabled={isLoading}
                      variables={templateVariables}
                    />
                  </div>
                )}
              </TabsContent>

              {/* Aba Avançado */}
              <TabsContent value="advanced" className="space-y-4">
                <div>
                  <Label htmlFor="auto-cancel" className="text-base font-medium">
                    Cancelamento Automático
                  </Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Cancelar agendamento automaticamente se não houver resposta
                  </p>
                  
                  <div className="flex items-center gap-2">
                    <Input
                      id="auto-cancel"
                      type="number"
                      value={formData.autoCancelHours ?? settings?.autoCancelHours ?? 0}
                      onChange={(e) => handleFieldChange('autoCancelHours', parseInt(e.target.value) || 0)}
                      className="w-20"
                      min="0"
                      max="48"
                      disabled={isLoading}
                    />
                    <span className="text-sm text-muted-foreground">horas antes do agendamento</span>
                  </div>
                  
                  <Alert className="mt-3">
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Use 0 para desabilitar o cancelamento automático
                    </AlertDescription>
                  </Alert>
                </div>
              </TabsContent>

              <TabsContent value="schedule" className="space-y-4">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <Clock className="h-5 w-5" />
                      Período de Envio de Lembretes
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Configure o horário permitido para envio de lembretes automáticos.
                      Lembretes fora desse período serão suspensos e reenviados no próximo horário válido.
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-0.5">
                      <Label className="text-base">Bloqueio noturno (Quiet Hours)</Label>
                      <p className="text-sm text-muted-foreground">
                        Quando ativado, lembretes não serão enviados no período configurado
                      </p>
                    </div>
                    <Switch
                      checked={formData.quietHoursEnabled ?? true}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, quietHoursEnabled: checked }))}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="quietHoursStart">Início do bloqueio</Label>
                      <Input
                        id="quietHoursStart"
                        type="time"
                        value={(formData.quietHoursStart ?? '20:00').substring(0, 5)}
                        onChange={(e) => setFormData(prev => ({ ...prev, quietHoursStart: e.target.value + ':00' }))}
                        disabled={!formData.quietHoursEnabled}
                      />
                      <p className="text-xs text-muted-foreground">A partir deste horário os lembretes serão bloqueados</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="quietHoursEnd">Fim do bloqueio</Label>
                      <Input
                        id="quietHoursEnd"
                        type="time"
                        value={(formData.quietHoursEnd ?? '06:00').substring(0, 5)}
                        onChange={(e) => setFormData(prev => ({ ...prev, quietHoursEnd: e.target.value + ':00' }))}
                        disabled={!formData.quietHoursEnabled}
                      />
                      <p className="text-xs text-muted-foreground">A partir deste horário os lembretes voltarão a ser enviados</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="timezone">Fuso horário</Label>
                    <select
                      id="timezone"
                      className="w-full p-2 border rounded-md bg-background"
                      value={formData.timezone ?? 'America/Sao_Paulo'}
                      onChange={(e) => setFormData(prev => ({ ...prev, timezone: e.target.value }))}
                    >
                      <option value="America/Sao_Paulo">América/São Paulo (BRT)</option>
                      <option value="America/New_York">América/Nova York (EST)</option>
                      <option value="America/Los_Angeles">América/Los Angeles (PST)</option>
                      <option value="Europe/Lisbon">Europa/Lisboa (WET)</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </div>

                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Como funciona:</strong> Se um lembrete está agendado para ser enviado às 22:00 e o bloqueio inicia às 20:00,
                      o envio será <strong>automaticamente reagendado para as 06:00 do dia seguinte</strong> (horário de fim do bloqueio).
                      O fuso horário garante que a regra respeite o horário local do profissional.
                    </AlertDescription>
                  </Alert>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        )}
      </Card>

      {/* Erros de validação */}
      {validationErrors.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1">
              {validationErrors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Botões de ação */}
      {settings?.isActive && (
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={handleReset}
            disabled={isLoading}
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Restaurar Padrão
          </Button>
          
          <div className="flex gap-2">
            <Button
              onClick={handleSave}
              disabled={isLoading || !hasChanges || validationErrors.length > 0}
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? 'Salvando...' : 'Salvar Configurações'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReminderSettingsForm;