/**
 * Componente de resumo das configurações de lembrete
 * 
 * Este componente exibe um resumo compacto das configurações
 * de lembrete de um profissional.
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Clock, 
  MessageSquare, 
  Mail, 
  Smartphone, 
  Settings,
  CheckCircle,
  XCircle,
  AlertTriangle
} from 'lucide-react';
import { useReminderSettingsSimple } from '@/hooks/useReminderSettings';
import type { NotificationChannel } from '@/types/reminder.types';

// =====================================================
// TIPOS DO COMPONENTE
// =====================================================

interface ReminderSettingsSummaryProps {
  professionalId: string;
  onEditClick?: () => void;
  showEditButton?: boolean;
  className?: string;
}

interface ChannelIconProps {
  channel: NotificationChannel;
  enabled: boolean;
}

// =====================================================
// COMPONENTE DE ÍCONE DE CANAL
// =====================================================

const ChannelIcon: React.FC<ChannelIconProps> = ({ channel, enabled }) => {
  const getIcon = () => {
    switch (channel) {
      case 'whatsapp':
        return <MessageSquare className="h-4 w-4" />;
      case 'email':
        return <Mail className="h-4 w-4" />;
      case 'sms':
        return <Smartphone className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const getColor = () => {
    if (!enabled) return 'text-muted-foreground';
    
    switch (channel) {
      case 'whatsapp':
        return 'text-green-600';
      case 'email':
        return 'text-blue-600';
      case 'sms':
        return 'text-orange-600';
      default:
        return 'text-muted-foreground';
    }
  };

  const getLabel = () => {
    switch (channel) {
      case 'whatsapp':
        return 'WhatsApp';
      case 'email':
        return 'Email';
      case 'sms':
        return 'SMS';
      default:
        return channel;
    }
  };

  return (
    <div className={`flex items-center gap-1 ${getColor()}`}>
      {getIcon()}
      <span className="text-xs">{getLabel()}</span>
      {enabled ? (
        <CheckCircle className="h-3 w-3 text-green-500" />
      ) : (
        <XCircle className="h-3 w-3 text-muted-foreground" />
      )}
    </div>
  );
};

// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

export const ReminderSettingsSummary: React.FC<ReminderSettingsSummaryProps> = ({
  professionalId,
  onEditClick,
  showEditButton = true,
  className = ''
}) => {
  const { settings, isLoading, error } = useReminderSettingsSimple(professionalId);

  // =====================================================
  // FUNÇÕES AUXILIARES
  // =====================================================

  const formatReminderTime = (minutes: number): string => {
    if (minutes < 60) return `${minutes}min`;
    if (minutes < 1440) {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return remainingMinutes > 0 ? `${hours}h${remainingMinutes}min` : `${hours}h`;
    }
    const days = Math.floor(minutes / 1440);
    const remainingHours = Math.floor((minutes % 1440) / 60);
    return remainingHours > 0 ? `${days}d${remainingHours}h` : `${days}d`;
  };

  const getStatusInfo = () => {
    if (!settings) return { icon: XCircle, text: 'Não configurado', color: 'text-muted-foreground' };
    if (!settings.isActive) return { icon: XCircle, text: 'Desativado', color: 'text-destructive' };
    if (settings.reminderTimes.length === 0) return { icon: AlertTriangle, text: 'Sem horários', color: 'text-yellow-600' };
    if (settings.notificationChannels.length === 0) return { icon: AlertTriangle, text: 'Sem canais', color: 'text-yellow-600' };
    return { icon: CheckCircle, text: 'Ativo', color: 'text-green-600' };
  };

  // =====================================================
  // RENDER
  // =====================================================

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center py-6">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        <CardContent className="py-6">
          <div className="flex items-center gap-2 text-destructive">
            <XCircle className="h-4 w-4" />
            <span className="text-sm">Erro ao carregar configurações</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Lembretes</CardTitle>
          </div>
          
          <div className="flex items-center gap-2">
            <StatusIcon className={`h-4 w-4 ${statusInfo.color}`} />
            <span className={`text-sm font-medium ${statusInfo.color}`}>
              {statusInfo.text}
            </span>
          </div>
        </div>
        
        {settings && (
          <CardDescription>
            {settings.isActive 
              ? `${settings.reminderTimes.length} horário${settings.reminderTimes.length !== 1 ? 's' : ''} configurado${settings.reminderTimes.length !== 1 ? 's' : ''}`
              : 'Lembretes automáticos desativados'
            }
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {settings && settings.isActive && (
          <>
            {/* Horários de lembrete */}
            {settings.reminderTimes.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Horários</h4>
                <div className="flex flex-wrap gap-1">
                  {settings.reminderTimes
                    .sort((a, b) => b - a)
                    .map((time) => (
                      <Badge key={time} variant="secondary" className="text-xs">
                        {formatReminderTime(time)}
                      </Badge>
                    ))}
                </div>
              </div>
            )}

            {/* Canais de notificação */}
            {settings.notificationChannels.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Canais</h4>
                <div className="flex gap-3">
                  {(['whatsapp', 'email', 'sms'] as NotificationChannel[]).map((channel) => (
                    <ChannelIcon
                      key={channel}
                      channel={channel}
                      enabled={settings.notificationChannels.includes(channel)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Cancelamento automático */}
            {settings.autoCancelHours > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-1">Cancelamento Automático</h4>
                <p className="text-xs text-muted-foreground">
                  {settings.autoCancelHours} hora{settings.autoCancelHours !== 1 ? 's' : ''} antes do agendamento
                </p>
              </div>
            )}
          </>
        )}

        {/* Botão de edição */}
        {showEditButton && onEditClick && (
          <div className="pt-2 border-t">
            <Button
              variant="outline"
              size="sm"
              onClick={onEditClick}
              className="w-full"
            >
              <Settings className="h-4 w-4 mr-2" />
              Configurar Lembretes
            </Button>
          </div>
        )}

        {/* Estado quando não há configurações */}
        {!settings && (
          <div className="text-center py-4">
            <AlertTriangle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground mb-3">
              Nenhuma configuração de lembrete encontrada
            </p>
            {showEditButton && onEditClick && (
              <Button variant="outline" size="sm" onClick={onEditClick}>
                <Settings className="h-4 w-4 mr-2" />
                Configurar Agora
              </Button>
            )}
          </div>
        )}

        {/* Estado quando desativado */}
        {settings && !settings.isActive && (
          <div className="text-center py-2">
            <p className="text-sm text-muted-foreground mb-3">
              Os lembretes automáticos estão desativados
            </p>
            {showEditButton && onEditClick && (
              <Button variant="outline" size="sm" onClick={onEditClick}>
                <Settings className="h-4 w-4 mr-2" />
                Ativar Lembretes
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ReminderSettingsSummary;