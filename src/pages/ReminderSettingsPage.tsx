/**
 * Página de configurações de lembrete
 * 
 * Esta página permite aos profissionais configurar
 * seus lembretes automáticos de agendamento.
 */

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useProfessional } from '@/hooks/useProfessional';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import ReminderSettingsForm from '@/components/reminder/ReminderSettingsForm';

const ReminderSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { professional, isLoading: professionalLoading } = useProfessional();

  // Mostrar loading enquanto carrega dados do usuário e profissional
  if (!user || professionalLoading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-3 text-muted-foreground">Carregando configurações...</span>
          </div>
        </div>
      </div>
    );
  }

  // Mostrar mensagem se não há perfil profissional
  if (!professional) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <Settings className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Perfil Profissional Necessário</h3>
            <p className="text-muted-foreground mb-4">
              Para configurar lembretes, você precisa completar seu perfil profissional.
            </p>
            <Link to="/app/profile">
              <Button>Completar Perfil</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to="/app">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar ao Dashboard
            </Button>
          </Link>
          
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Clock className="h-6 w-6 text-primary" />
              Configurações de Lembrete
            </h1>
            <p className="text-muted-foreground">
              Configure lembretes automáticos para seus agendamentos
            </p>
          </div>
        </div>

        {/* Informações do profissional */}
        <Card>
          <CardHeader>
            <CardTitle>Profissional</CardTitle>
            <CardDescription>
              Configurações para {professional.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="font-medium">Nome:</span>
                <p className="text-muted-foreground">{professional.name}</p>
              </div>
              <div>
                <span className="font-medium">Email:</span>
                <p className="text-muted-foreground">{professional.email}</p>
              </div>
              <div>
                <span className="font-medium">ID:</span>
                <p className="text-muted-foreground font-mono text-xs">{professional.id}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Formulário de configurações */}
        <ReminderSettingsForm
          professionalId={professional.id}
          onSettingsChange={(settings) => {
            console.log('Configurações alteradas:', settings);
          }}
        />

        {/* Informações adicionais */}
        <Card>
          <CardHeader>
            <CardTitle>Como Funcionam os Lembretes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">📅 Agendamento Automático</h4>
              <p className="text-sm text-muted-foreground">
                Os lembretes são agendados automaticamente quando um novo agendamento é criado, 
                baseado nos horários que você configurou.
              </p>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">📱 Múltiplos Canais</h4>
              <p className="text-sm text-muted-foreground">
                Você pode enviar lembretes via WhatsApp, email e SMS. Configure os canais 
                que preferir usar.
              </p>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">✅ Confirmação do Cliente</h4>
              <p className="text-sm text-muted-foreground">
                Os clientes podem confirmar, reagendar ou cancelar agendamentos diretamente 
                através dos lembretes recebidos.
              </p>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">🔄 Cancelamento Automático</h4>
              <p className="text-sm text-muted-foreground">
                Configure o sistema para cancelar automaticamente agendamentos sem resposta 
                do cliente após um período determinado.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReminderSettingsPage;