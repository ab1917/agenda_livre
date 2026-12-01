import React, { useState, useEffect } from 'react';
import { MessageCircle, CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-react';
import { useWhatsAppIntegration } from '../hooks/useWhatsAppIntegration';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

interface WhatsAppStatusProps {
  professionalId: string;
  showDetails?: boolean;
  className?: string;
}

const WhatsAppStatus: React.FC<WhatsAppStatusProps> = ({ 
  professionalId, 
  showDetails = false,
  className = ""
}) => {
  const { getWhatsAppStatus } = useWhatsAppIntegration();
  const [status, setStatus] = useState({
    connected: false,
    phone_number: null,
    confirmation_enabled: false,
    reminder_enabled: false,
    configured: false
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWhatsAppStatus();
  }, [professionalId]);

  const loadWhatsAppStatus = async () => {
    if (!professionalId) return;
    
    setLoading(true);
    try {
      const whatsappStatus = await getWhatsAppStatus(professionalId);
      setStatus(whatsappStatus);
    } catch (error) {
      console.error('Erro ao carregar status WhatsApp:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = () => {
    if (loading) {
      return <Clock className="w-4 h-4 animate-spin" />;
    }

    if (!status.configured) {
      return <XCircle className="w-4 h-4 text-gray-400" />;
    }

    if (status.connected && status.confirmation_enabled) {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    }

    if (status.configured && !status.connected) {
      return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    }

    return <XCircle className="w-4 h-4 text-red-500" />;
  };

  const getStatusText = () => {
    if (loading) return 'Verificando...';
    
    if (!status.configured) {
      return 'WhatsApp não configurado';
    }

    if (status.connected && status.confirmation_enabled) {
      return 'WhatsApp ativo';
    }

    if (status.configured && !status.connected) {
      return 'WhatsApp desconectado';
    }

    if (status.connected && !status.confirmation_enabled) {
      return 'Confirmações desabilitadas';
    }

    return 'WhatsApp inativo';
  };

  const getStatusColor = () => {
    if (loading) return 'secondary';
    
    if (!status.configured) return 'secondary';
    
    if (status.connected && status.confirmation_enabled) return 'default';
    
    if (status.configured && !status.connected) return 'destructive';
    
    return 'secondary';
  };

  if (!showDetails) {
    // Versão compacta - apenas badge
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <MessageCircle className="w-4 h-4 text-green-600" />
        <Badge variant={getStatusColor()} className="text-xs">
          <div className="flex items-center space-x-1">
            {getStatusIcon()}
            <span>{getStatusText()}</span>
          </div>
        </Badge>
      </div>
    );
  }

  // Versão detalhada - com alert
  return (
    <div className={className}>
      {status.configured ? (
        <Alert className={`${
          status.connected && status.confirmation_enabled 
            ? 'border-green-200 bg-green-50' 
            : status.connected 
              ? 'border-yellow-200 bg-yellow-50'
              : 'border-red-200 bg-red-50'
        }`}>
          <MessageCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  {getStatusIcon()}
                  <span className="font-medium">{getStatusText()}</span>
                </div>
                
                {status.phone_number && (
                  <p className="text-sm text-gray-600">
                    Número: {status.phone_number}
                  </p>
                )}
                
                <div className="flex space-x-4 mt-2 text-xs">
                  <span className={`flex items-center space-x-1 ${
                    status.confirmation_enabled ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    {status.confirmation_enabled ? (
                      <CheckCircle className="w-3 h-3" />
                    ) : (
                      <XCircle className="w-3 h-3" />
                    )}
                    <span>Confirmações</span>
                  </span>
                  
                  <span className={`flex items-center space-x-1 ${
                    status.reminder_enabled ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    {status.reminder_enabled ? (
                      <CheckCircle className="w-3 h-3" />
                    ) : (
                      <XCircle className="w-3 h-3" />
                    )}
                    <span>Lembretes</span>
                  </span>
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="border-gray-200 bg-gray-50">
          <MessageCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center space-x-2">
              <XCircle className="w-4 h-4 text-gray-400" />
              <span>WhatsApp não configurado para este profissional</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              As confirmações automáticas via WhatsApp não estão disponíveis.
            </p>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default WhatsAppStatus;