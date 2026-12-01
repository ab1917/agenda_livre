/**
 * Componente de integração entre sistemas de lembrete
 * 
 * Este componente permite migrar e integrar configurações
 * entre o sistema WhatsApp existente e o novo sistema avançado.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  ArrowRight, 
  Clock, 
  MessageSquare, 
  Settings, 
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Zap,
  Star
} from 'lucide-react';
import { reminderMigrationService } from '@/services/reminder/ReminderMigrationService';
import { useReminderSettingsSimple } from '@/hooks/useReminderSettings';

// =====================================================
// TIPOS DO COMPONENTE
// =====================================================

interface ReminderIntegrationCardProps {
  professionalId: string;
  onMigrationComplete?: () => void;
  className?: string;
}

interface MigrationStatus {
  hasLegacyConfig: boolean;
  hasNewConfig: boolean;
  needsMigration: boolean;
  isLoading: boolean;
}

// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

export const ReminderIntegrationCard: React.FC<ReminderIntegrationCardProps> = ({
  professionalId,
  onMigrationComplete,
  className = ''
}) => {
  const [migrationStatus, setMigrationStatus] = useState<MigrationStatus>({
    hasLegacyConfig: false,
    hasNewConfig: false,
    needsMigration: false,
    isLoading: true
  });
  
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<string | null>(null);
  
  const { settings: newSettings, isLoading: settingsLoading } = useReminderSettingsSimple(professionalId);

  // =====================================================
  // EFEITOS
  // =====================================================

  useEffect(() => {
    checkMigrationStatus();
  }, [professionalId]);

  // =====================================================
  // FUNÇÕES
  // =====================================================

  const checkMigrationStatus = async () => {
    try {
      setMigrationStatus(prev => ({ ...prev, isLoading: true }));

      const needsMigration = await reminderMigrationService.hasLegacyConfigToMigrate(professionalId);
      const hasNewConfig = !!newSettings;

      setMigrationStatus({
        hasLegacyConfig: needsMigration || hasNewConfig, // Se precisa migrar ou já tem novo config, tinha legado
        hasNewConfig,
        needsMigration,
        isLoading: false
      });

    } catch (error) {
      console.error('Erro ao verificar status de migração:', error);
      setMigrationStatus(prev => ({ ...prev, isLoading: false }));
    }
  };

  const handleMigration = async () => {
    try {
      setIsMigrating(true);
      setMigrationResult(null);

      const result = await reminderMigrationService.migrateFromWhatsAppConfig(professionalId);

      if (result.success) {
        setMigrationResult('success');
        await checkMigrationStatus();
        onMigrationComplete?.();
      } else {
        setMigrationResult(result.error || 'Erro na migração');
      }

    } catch (error) {
      console.error('Erro na migração:', error);
      setMigrationResult('Erro inesperado na migração');
    } finally {
      setIsMigrating(false);
    }
  };

  const handleSync = async () => {
    try {
      setIsMigrating(true);
      
      const success = await reminderMigrationService.syncWithLegacySystem(professionalId);
      
      if (success) {
        setMigrationResult('Sincronização concluída com sucesso');
      } else {
        setMigrationResult('Erro na sincronização');
      }

    } catch (error) {
      console.error('Erro na sincronização:', error);
      setMigrationResult('Erro inesperado na sincronização');
    } finally {
      setIsMigrating(false);
    }
  };

  // =====================================================
  // RENDER CONDICIONAL
  // =====================================================

  if (migrationStatus.isLoading || settingsLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center py-6">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mr-2"></div>
          <span className="text-sm text-muted-foreground">Verificando configurações...</span>
        </CardContent>
      </Card>
    );
  }

  // Se não há configurações legadas e já tem configurações novas, não mostrar
  if (!migrationStatus.hasLegacyConfig && migrationStatus.hasNewConfig) {
    return null;
  }

  // Se não precisa de migração e não tem configurações, não mostrar
  if (!migrationStatus.needsMigration && !migrationStatus.hasNewConfig) {
    return null;
  }

  // =====================================================
  // RENDER PRINCIPAL
  // =====================================================

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Sistema de Lembretes</CardTitle>
          </div>
          
          {migrationStatus.hasNewConfig && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Star className="h-3 w-3" />
              Avançado
            </Badge>
          )}
        </div>
        
        <CardDescription>
          {migrationStatus.needsMigration 
            ? 'Migre suas configurações para o novo sistema avançado'
            : 'Gerencie a integração entre os sistemas de lembrete'
          }
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        
        {/* Status atual */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Sistema atual (WhatsApp) */}
          <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
            <MessageSquare className="h-8 w-8 text-blue-600" />
            <div>
              <h4 className="font-medium text-blue-900">Sistema WhatsApp</h4>
              <p className="text-xs text-blue-700">
                {migrationStatus.hasLegacyConfig ? 'Configurado' : 'Não configurado'}
              </p>
              <div className="flex items-center gap-1 mt-1">
                <Clock className="h-3 w-3 text-blue-600" />
                <span className="text-xs text-blue-600">1 horário, WhatsApp apenas</span>
              </div>
            </div>
          </div>

          {/* Sistema novo (Avançado) */}
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
            <Settings className="h-8 w-8 text-green-600" />
            <div>
              <h4 className="font-medium text-green-900">Sistema Avançado</h4>
              <p className="text-xs text-green-700">
                {migrationStatus.hasNewConfig ? 'Configurado' : 'Disponível'}
              </p>
              <div className="flex items-center gap-1 mt-1">
                <Star className="h-3 w-3 text-green-600" />
                <span className="text-xs text-green-600">Múltiplos horários e canais</span>
              </div>
            </div>
          </div>
        </div>

        {/* Migração necessária */}
        {migrationStatus.needsMigration && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Migração Disponível:</strong> Você pode migrar suas configurações do WhatsApp 
              para o novo sistema avançado com múltiplos horários e canais de notificação.
            </AlertDescription>
          </Alert>
        )}

        {/* Resultado da migração */}
        {migrationResult && (
          <Alert variant={migrationResult === 'success' ? 'default' : 'destructive'}>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              {migrationResult === 'success' 
                ? 'Migração concluída com sucesso! Suas configurações foram transferidas para o sistema avançado.'
                : migrationResult
              }
            </AlertDescription>
          </Alert>
        )}

        {/* Vantagens do sistema avançado */}
        {migrationStatus.needsMigration && (
          <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <Star className="h-4 w-4 text-primary" />
              Vantagens do Sistema Avançado
            </h4>
            <ul className="text-sm space-y-1 text-muted-foreground">
              <li>• Múltiplos horários de lembrete (ex: 24h, 2h, 30min antes)</li>
              <li>• Notificações por WhatsApp, Email e SMS</li>
              <li>• Templates personalizáveis com mais variáveis</li>
              <li>• Cancelamento automático por falta de resposta</li>
              <li>• Estatísticas detalhadas de entrega</li>
            </ul>
          </div>
        )}

        {/* Botões de ação */}
        <div className="flex flex-col sm:flex-row gap-2">
          
          {migrationStatus.needsMigration && (
            <Button 
              onClick={handleMigration}
              disabled={isMigrating}
              className="flex items-center gap-2"
            >
              {isMigrating ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              {isMigrating ? 'Migrando...' : 'Migrar para Sistema Avançado'}
            </Button>
          )}

          {migrationStatus.hasNewConfig && (
            <Button 
              variant="outline"
              onClick={handleSync}
              disabled={isMigrating}
              className="flex items-center gap-2"
            >
              {isMigrating ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Sincronizar Sistemas
            </Button>
          )}
        </div>

        {/* Informação adicional */}
        <div className="text-xs text-muted-foreground bg-muted p-3 rounded">
          <strong>Nota:</strong> A migração mantém suas configurações atuais e adiciona novas funcionalidades. 
          O sistema WhatsApp continuará funcionando normalmente durante a transição.
        </div>
      </CardContent>
    </Card>
  );
};

export default ReminderIntegrationCard;