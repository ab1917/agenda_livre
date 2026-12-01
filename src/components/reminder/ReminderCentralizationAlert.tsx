import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, MessageSquare, Settings, CheckCircle, Bell, ArrowRight, Info } from 'lucide-react';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';

interface ReminderCentralizationAlertProps {
  variant?: 'compact' | 'full';
  showNote?: boolean;
  className?: string;
}

export const ReminderCentralizationAlert: React.FC<ReminderCentralizationAlertProps> = ({
  variant = 'full',
  showNote = true,
  className = ''
}) => {
  if (variant === 'compact') {
    return (
      <Alert className={`bg-gradient-to-r from-blue-50 to-green-50 border-blue-200 ${className}`}>
        <Info className="h-4 w-4 text-blue-600" />
        <AlertDescription className="flex items-center justify-between">
          <span className="text-blue-800">
            As configurações de lembretes foram centralizadas no módulo dedicado.
          </span>
          <Link to="/app/reminders">
            <Button variant="outline" size="sm" className="ml-4">
              <ArrowRight className="w-4 h-4 mr-1" />
              Configurar
            </Button>
          </Link>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className={`bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-6 border border-blue-200 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Clock className="w-6 h-6 text-blue-600" />
          <h3 className="text-lg font-semibold text-blue-900">Lembretes Automáticos</h3>
        </div>
        <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
          Centralizado
        </span>
      </div>
      
      <div className="space-y-4">
        <div className="bg-white/70 rounded-lg p-4 border border-blue-100">
          <p className="text-sm text-blue-800 mb-3">
            <strong>Nova Localização:</strong> As configurações de lembretes foram centralizadas no módulo dedicado para oferecer mais funcionalidades.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            <div className="flex items-center space-x-2 text-xs text-blue-700">
              <Clock className="w-4 h-4" />
              <span>Múltiplos horários de lembrete</span>
            </div>
            <div className="flex items-center space-x-2 text-xs text-blue-700">
              <MessageSquare className="w-4 h-4" />
              <span>WhatsApp + Email + SMS</span>
            </div>
            <div className="flex items-center space-x-2 text-xs text-blue-700">
              <Settings className="w-4 h-4" />
              <span>Templates personalizáveis</span>
            </div>
            <div className="flex items-center space-x-2 text-xs text-blue-700">
              <CheckCircle className="w-4 h-4" />
              <span>Cancelamento automático</span>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2">
            <Link
              to="/app/reminders"
              className="flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium no-underline"
            >
              <Settings className="w-4 h-4" />
              <span>Configurar Lembretes</span>
            </Link>
            
            <Link
              to="/app/settings"
              className="flex items-center justify-center space-x-2 px-4 py-2 bg-white border border-blue-300 text-blue-700 rounded-lg hover:bg-blue-50 transition-colors text-sm font-medium no-underline"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Ver em Configurações</span>
            </Link>
          </div>
        </div>
        
        {showNote && (
          <div className="text-xs text-blue-600 bg-blue-50 p-3 rounded border border-blue-100">
            <strong>Nota:</strong> Suas configurações existentes foram migradas automaticamente para o novo sistema. 
            Os workflows n8n continuam funcionando normalmente.
          </div>
        )}
      </div>
    </div>
  );
};

export default ReminderCentralizationAlert;