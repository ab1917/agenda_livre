
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Clock, Plus, Trash2 } from 'lucide-react';
import { useAppointments, type AvailabilitySlot } from '@/hooks/useAppointments';
import ResponsiveContainer from './ui/responsive-container';
import AdaptiveHeader from './ui/adaptive-header';
import { MobileButton, MobileInput, MobileFormGroup } from './ui/mobile-form';
import '../styles/mobile-responsive.css';

const AvailabilityManager = () => {
  const { availabilitySlots, createAvailabilitySlot, deleteAvailabilitySlot, isLoading } = useAppointments();
  const [isCreating, setIsCreating] = useState(false);
  const [newSlot, setNewSlot] = useState({
    day_of_week: '',
    start_time: '',
    end_time: '',
    duration: '30'
  });

  const daysOfWeek = [
    { value: '0', label: 'Domingo' },
    { value: '1', label: 'Segunda-feira' },
    { value: '2', label: 'Terça-feira' },
    { value: '3', label: 'Quarta-feira' },
    { value: '4', label: 'Quinta-feira' },
    { value: '5', label: 'Sexta-feira' },
    { value: '6', label: 'Sábado' }
  ];

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await createAvailabilitySlot({
        day_of_week: parseInt(newSlot.day_of_week),
        start_time: newSlot.start_time,
        end_time: newSlot.end_time,
        duration_minutes: parseInt(newSlot.duration),
        is_active: true
      });
      
      setNewSlot({ day_of_week: '', start_time: '', end_time: '', duration: '30' });
      setIsCreating(false);
    } catch (error) {
      console.error('Erro ao criar horário:', error);
    }
  };

  const getDayName = (dayOfWeek: number) => {
    return daysOfWeek.find(day => day.value === dayOfWeek.toString())?.label || '';
  };

  const groupedSlots = availabilitySlots.reduce((acc, slot) => {
    const day = slot.day_of_week;
    if (!acc[day]) acc[day] = [];
    acc[day].push(slot);
    return acc;
  }, {} as Record<number, AvailabilitySlot[]>);

  if (isLoading) {
    return (
      <ResponsiveContainer>
        <div className="mobile-loading">
          <div className="mobile-loading-spinner"></div>
          <span className="ml-2 mobile-text-responsive">Carregando horários...</span>
        </div>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer maxWidth="xl" padding="md">
      <div className="mobile-space-y">
        {/* Header Responsivo */}
        <AdaptiveHeader
          title="Gerenciar Disponibilidade"
          subtitle="Configure seus horários de atendimento"
          icon={Clock}
          actions={
            <MobileButton
              onClick={() => setIsCreating(true)}
              disabled={isCreating}
              variant="success"
              size="md"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Horário</span>
            </MobileButton>
          }
        />

        {/* Formulário Responsivo para criar novo horário */}
        {isCreating && (
          <div className="mobile-card">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Novo Horário Disponível</h3>
              <p className="text-sm text-gray-600 mt-1">Configure um novo período de disponibilidade</p>
            </div>
            
            <form onSubmit={handleCreateSlot} className="mobile-space-y">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <MobileFormGroup label="Dia da Semana" required>
                  <Select 
                    value={newSlot.day_of_week} 
                    onValueChange={(value) => setNewSlot({...newSlot, day_of_week: value})}
                  >
                    <SelectTrigger className="mobile-input">
                      <SelectValue placeholder="Selecione o dia" />
                    </SelectTrigger>
                    <SelectContent>
                      {daysOfWeek.map(day => (
                        <SelectItem key={day.value} value={day.value}>
                          {day.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </MobileFormGroup>

                <MobileFormGroup label="Duração dos Slots (minutos)" required>
                  <Select 
                    value={newSlot.duration}
                    onValueChange={(value) => setNewSlot({...newSlot, duration: value})}
                  >
                    <SelectTrigger className="mobile-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutos</SelectItem>
                      <SelectItem value="30">30 minutos</SelectItem>
                      <SelectItem value="60">1 hora</SelectItem>
                      <SelectItem value="90">1h 30min</SelectItem>
                      <SelectItem value="120">2 horas</SelectItem>
                    </SelectContent>
                  </Select>
                </MobileFormGroup>

                <MobileFormGroup label="Horário de Início" required>
                  <MobileInput
                    type="time"
                    value={newSlot.start_time}
                    onChange={(e) => setNewSlot({...newSlot, start_time: e.target.value})}
                  />
                </MobileFormGroup>

                <MobileFormGroup label="Horário de Fim" required>
                  <MobileInput
                    type="time"
                    value={newSlot.end_time}
                    onChange={(e) => setNewSlot({...newSlot, end_time: e.target.value})}
                  />
                </MobileFormGroup>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <MobileButton type="submit" variant="success" className="flex-1">
                  Salvar Horário
                </MobileButton>
                <MobileButton 
                  type="button" 
                  variant="secondary" 
                  onClick={() => setIsCreating(false)}
                  className="flex-1"
                >
                  Cancelar
                </MobileButton>
              </div>
            </form>
          </div>
        )}

      {/* Lista de horários por dia */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {daysOfWeek.map(day => {
          const daySlots = groupedSlots[parseInt(day.value)] || [];
          
          return (
            <Card key={day.value}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">{day.label}</CardTitle>
              </CardHeader>
              <CardContent>
                {daySlots.length > 0 ? (
                  <div className="space-y-2">
                    {daySlots.map(slot => (
                      <div key={slot.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <div className="flex items-center space-x-1 text-sm">
                            <Clock className="w-3 h-3" />
                            <span>{slot.start_time} - {slot.end_time}</span>
                          </div>
                          <Badge variant="secondary" className="text-xs mt-1">
                            {slot.duration_minutes}min slots
                          </Badge>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteAvailabilitySlot(slot.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">
                    Nenhum horário configurado
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
    </ResponsiveContainer>
  );
};

export default AvailabilityManager;
