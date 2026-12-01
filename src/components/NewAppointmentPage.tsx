import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar as CalendarIcon, Clock, User, FileText, Plus, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useAppointments } from '@/hooks/useAppointments';
import { useProfessional } from '@/hooks/useProfessional';
import { useToast } from '@/hooks/use-toast';
import { useWhatsAppIntegration } from '@/hooks/useWhatsAppIntegration';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getServicesByProfessionalId } from '@/utils/supabaseHelpers';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import { ProtectedFeature } from '@/components/ProtectedFeature';

interface Service {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration: number;
  professional_id: string;
  is_active: boolean;
}

interface TimeSlot {
  time: string;
  status: 'available' | 'reserved' | 'booked';
}

// Componente para exibir os slots de horário com status visual
const TimeSlotButton = ({ slot, isSelected, onClick }: { 
  slot: TimeSlot, 
  isSelected: boolean, 
  onClick: () => void 
}) => {
  // Definir classes e ícones com base no status do slot
  const getSlotStyles = () => {
    switch(slot.status) {
      case 'available':
        return {
          containerClass: cn(
            "flex items-center justify-between py-2 px-3 rounded-md text-sm transition-all",
            isSelected 
              ? "bg-green-600 text-white ring-2 ring-green-500 ring-offset-1" 
              : "bg-green-100 text-green-800 hover:bg-green-200 border border-green-300"
          ),
          icon: isSelected ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />,
          statusText: "Disponível"
        };
      case 'reserved':
        return {
          containerClass: "flex items-center justify-between py-2 px-3 rounded-md text-sm bg-amber-100 text-amber-700 border border-amber-300 cursor-not-allowed",
          icon: <AlertCircle className="h-4 w-4" />,
          statusText: "Reservado"
        };
      case 'booked':
        return {
          containerClass: "flex items-center justify-between py-2 px-3 rounded-md text-sm bg-red-100 text-red-800 border border-red-300 cursor-not-allowed",
          icon: <X className="h-4 w-4" />,
          statusText: "Ocupado"
        };
    }
  };
  
  const styles = getSlotStyles();
  
  return (
    <button
      type="button"
      disabled={slot.status !== 'available'}
      className={styles.containerClass}
      onClick={onClick}
    >
      <span>{slot.time}</span>
      {styles.icon}
    </button>
  );
};

const NewAppointmentPage: React.FC = () => {
  const navigate = useNavigate();
  const { professional } = useProfessional();
  const { createAppointment } = useAppointments();
  const { toast } = useToast();
  const { sendConfirmation: sendWhatsAppConfirmation } = useWhatsAppIntegration();
  
  const [formData, setFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    selectedDate: undefined as Date | undefined,
    selectedTime: '',
    selectedServiceId: '',
    notes: ''
  });
  
  const [services, setServices] = useState<Service[]>([]);
  const [slotStatus, setSlotStatus] = useState<TimeSlot[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  // Buscar serviços quando o profissional for carregado
  useEffect(() => {
    const fetchServices = async () => {
      if (!professional?.id) return;
      
      setIsLoadingServices(true);
      try {
        console.log('🔍 Buscando serviços para o profissional:', professional.id);
        const { data, error } = await getServicesByProfessionalId(professional.id);
        
        if (error) {
          console.error('❌ Erro ao buscar serviços:', error);
          toast({
            title: "Aviso",
            description: "Não foi possível carregar os serviços",
            variant: "destructive"
          });
          setServices([]);
        } else {
          console.log('✅ Serviços carregados:', data?.length || 0);
          setServices(data || []);
        }
      } catch (error) {
        console.error('❌ Erro inesperado ao buscar serviços:', error);
        setServices([]);
      } finally {
        setIsLoadingServices(false);
      }
    };

    fetchServices();
  }, [professional?.id, toast]);

  // Buscar horários disponíveis quando a data for selecionada
  useEffect(() => {
    const timeToMinutes = (time: string): number => {
      const [hours, minutes] = time.split(':').map(Number);
      return hours * 60 + minutes;
    };

    const minutesToTime = (minutes: number): string => {
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    };

    const generateSlotsFromAvailability = (availabilitySlots: any[], selectedDate: Date): string[] => {
      const dayOfWeek = selectedDate.getDay();
      const slotsForDay = availabilitySlots.filter(s => s.day_of_week === dayOfWeek);
      if (slotsForDay.length === 0) return [];
      const allSlots: string[] = [];
      slotsForDay.forEach(slot => {
        const start = timeToMinutes(slot.start_time);
        const end = timeToMinutes(slot.end_time);
        const duration = slot.duration_minutes || 30;
        for (let m = start; m < end; m += duration) {
          const t = minutesToTime(m);
          if (!allSlots.includes(t)) allSlots.push(t);
        }
      });
      return allSlots.sort();
    };

    const getBlockedSlotsByDuration = (appointmentTime: string, durationMinutes: number, allSlots: string[]): string[] => {
      const start = timeToMinutes(appointmentTime);
      const end = start + durationMinutes;
      return allSlots.filter(slot => {
        const s = timeToMinutes(slot);
        return s >= start && s < end;
      });
    };

    const fetchAvailableSlots = async () => {
      if (!professional?.id || !formData.selectedDate) {
        setSlotStatus([]);
        return;
      }

      setIsLoadingSlots(true);
      try {
        const formattedDate = formData.selectedDate.toISOString().split('T')[0];

        // Buscar configurações de disponibilidade
        const { data: availabilitySlots, error: availabilityError } = await supabase
          .from('availability_slots')
          .select('*')
          .eq('professional_id', professional.id)
          .eq('is_active', true)
          .order('day_of_week')
          .order('start_time');

        if (availabilityError) console.error('Erro ao buscar availability_slots:', availabilityError);

        // Buscar bloqueios para esta data
        const { data: blockedTimes } = await supabase
          .from('blocked_times')
          .select('*')
          .eq('professional_id', professional.id)
          .eq('block_date', formattedDate);

        // Dia inteiro bloqueado
        if (blockedTimes?.find(b => b.is_full_day)) {
          setSlotStatus([]);
          return;
        }

        // Buscar agendamentos existentes
        const { data: existingAppointments, error: appointmentsError } = await supabase
          .from('appointments')
          .select(`appointment_time, status, service:services(duration)`)
          .eq('professional_id', professional.id)
          .eq('appointment_date', formattedDate)
          .in('status', ['confirmed', 'pending']);

        if (appointmentsError) throw appointmentsError;

        // Gerar slots baseados na disponibilidade configurada ou fallback padrão
        let timeSlots: string[] = [];
        if (availabilitySlots && availabilitySlots.length > 0) {
          timeSlots = generateSlotsFromAvailability(availabilitySlots, formData.selectedDate);
        } else {
          timeSlots = [
            '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
            '11:00', '11:30', '14:00', '14:30', '15:00', '15:30',
            '16:00', '16:30', '17:00', '17:30'
          ];
        }

        // Calcular slots bloqueados
        const allBlockedSlots = new Set<string>();

        // Bloqueios manuais parciais
        blockedTimes?.filter(b => !b.is_full_day).forEach(block => {
          const blockStart = timeToMinutes(block.start_time.slice(0, 5));
          const blockEnd = timeToMinutes(block.end_time.slice(0, 5));
          timeSlots.forEach(slot => {
            const s = timeToMinutes(slot);
            if (s >= blockStart && s < blockEnd) allBlockedSlots.add(slot);
          });
        });

        // Bloqueios por agendamentos existentes
        existingAppointments?.forEach(appointment => {
          const duration = (appointment.service as any)?.duration || 60;
          getBlockedSlotsByDuration(appointment.appointment_time, duration, timeSlots)
            .forEach(slot => allBlockedSlots.add(slot));
        });

        const selectedSvc = services.find(svc => svc.id === formData.selectedServiceId);
        const newSvcDuration = selectedSvc?.duration || 30;

        const dow = formData.selectedDate.getDay();

        const slotsWithStatus = timeSlots.map(slot => {
          const existing = existingAppointments?.find(app => app.appointment_time === slot);
          if (allBlockedSlots.has(slot)) {
            if (existing?.status === 'pending') return { time: slot, status: 'reserved' as const };
            return { time: slot, status: 'booked' as const };
          }
          
          // Verifica se a duração do novo serviço cabe sem sobrepor slots bloqueados
          const startMins = timeToMinutes(slot);
          const endMins = startMins + newSvcDuration;
          
          const requiredSlots = timeSlots.filter(ts => {
            const m = timeToMinutes(ts);
            return m >= startMins && m < endMins;
          });

          const overlaps = requiredSlots.some(rs => allBlockedSlots.has(rs));
          
          const fitsInAvailability = availabilitySlots?.some(a => {
            if (a.day_of_week !== dow) return false;
            const aStart = timeToMinutes(a.start_time);
            const aEnd = timeToMinutes(a.end_time);
            return startMins >= aStart && endMins <= aEnd;
          });

          const fallbackEnd = 18 * 60; // 18:00
          const isWithinLimits = availabilitySlots?.length 
            ? fitsInAvailability 
            : (endMins <= fallbackEnd);

          if (overlaps || !isWithinLimits) {
            return { time: slot, status: 'booked' as const };
          }

          return { time: slot, status: 'available' as const };
        });

        console.log('📅 Horários gerados para', formattedDate, ':', slotsWithStatus.length, 'slots');
        setSlotStatus(slotsWithStatus);
      } catch (error) {
        console.error('Erro ao buscar horários disponíveis:', error);
        setSlotStatus([]);
        toast({
          title: "Erro",
          description: "Não foi possível carregar os horários disponíveis",
          variant: "destructive"
        });
      } finally {
        setIsLoadingSlots(false);
      }
    };

    fetchAvailableSlots();
  }, [professional?.id, formData.selectedDate, toast]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!professional?.id) {
      toast({
        title: "Erro",
        description: "Profissional não encontrado",
        variant: "destructive"
      });
      return;
    }

    if (!formData.selectedDate || !formData.selectedTime || !formData.selectedServiceId) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos obrigatórios",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Encontrar o serviço selecionado para obter duração e preço
      const selectedService = services.find(s => s.id === formData.selectedServiceId);
      
      const appointmentData = {
        professional_id: professional.id,
        client_name: formData.clientName,
        client_email: formData.clientEmail || undefined,
        client_phone: formData.clientPhone,
        appointment_date: formData.selectedDate.toISOString().split('T')[0],
        appointment_time: formData.selectedTime,
        status: 'confirmed' as const, // Agendamentos internos são confirmados automaticamente
        notes: formData.notes || undefined,
        service_id: formData.selectedServiceId,
        total_price: selectedService?.price || 0
      };

      const result = await createAppointment(appointmentData);
      
      if (result.success) {
        // Enviar confirmação via WhatsApp (não bloqueia o fluxo em caso de falha)
        if (result.data?.id && formData.clientPhone) {
          sendWhatsAppConfirmation({
            id: result.data.id,
            client_name: formData.clientName,
            client_phone: formData.clientPhone,
            appointment_date: appointmentData.appointment_date,
            appointment_time: formData.selectedTime,
            professional_id: professional.id,
            service_id: formData.selectedServiceId
          }).catch(err => console.error('Erro ao enviar WhatsApp:', err));
        }

        toast({
          title: "Sucesso!",
          description: "Agendamento criado com sucesso!"
        });
        navigate('/app/schedule');
      }
    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/app/schedule');
  };

  return (
    <ProtectedFeature feature="appointments">
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            onClick={handleCancel}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar para Agendamentos
          </Button>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Novo Agendamento
          </h1>
          <p className="text-gray-600">
            Preencha os dados abaixo para criar um novo agendamento
          </p>
        </div>

      {/* Alerta de Pagamento em Atraso - removido: renderizava sem condição */}

      <ProtectedFeature feature="create_appointment">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Coluna Esquerda - Dados do Cliente e Serviço */}
          <div className="space-y-6">
            {/* Dados do Cliente */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Dados do Cliente
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="clientName">Nome do Cliente *</Label>
                  <Input
                    id="clientName"
                    type="text"
                    name="clientName"
                    value={formData.clientName}
                    onChange={handleInputChange}
                    required
                    placeholder="Digite o nome do cliente"
                  />
                </div>
                
                <div>
                  <Label htmlFor="clientPhone">Telefone *</Label>
                  <Input
                    id="clientPhone"
                    type="tel"
                    name="clientPhone"
                    value={formData.clientPhone}
                    onChange={handleInputChange}
                    required
                    placeholder="(11) 99999-9999"
                  />
                </div>
                
                <div>
                  <Label htmlFor="clientEmail">Email</Label>
                  <Input
                    id="clientEmail"
                    type="email"
                    name="clientEmail"
                    value={formData.clientEmail}
                    onChange={handleInputChange}
                    placeholder="cliente@email.com"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Serviço */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Serviço
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div>
                  <Label htmlFor="selectedServiceId">Tipo de Serviço *</Label>
                  {isLoadingServices ? (
                    <div className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500">
                      Carregando serviços...
                    </div>
                  ) : (
                    <select
                      id="selectedServiceId"
                      name="selectedServiceId"
                      value={formData.selectedServiceId}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option value="">Selecione o Serviço</option>
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name} - R$ {service.price} ({service.duration}min)
                        </option>
                      ))}
                    </select>
                  )}
                  {services.length === 0 && !isLoadingServices && (
                    <p className="text-sm text-gray-500 mt-1">
                      Nenhum serviço disponível
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Observações */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Observações
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div>
                  <Label htmlFor="notes">Notas adicionais</Label>
                  <Textarea
                    id="notes"
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Informações adicionais sobre o agendamento..."
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Coluna Direita - Data e Hora */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5" />
                  Data e Hora
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Calendário */}
                <div>
                  <Label>Data *</Label>
                  <div className="mt-1">
                    <Calendar
                      mode="single"
                      selected={formData.selectedDate}
                      onSelect={(date) => {
                        setFormData(prev => ({ 
                          ...prev, 
                          selectedDate: date, 
                          selectedTime: '' // Reset time when date changes
                        }));
                      }}
                      disabled={(date) => {
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        return date < today;
                      }}
                      className="rounded-md border"
                    />
                  </div>
                </div>

                {/* Horários */}
                <div>
                  <Label>Horário *</Label>
                  <div className="mt-1">
                    {isLoadingSlots ? (
                      <div className="text-center py-4 text-gray-500">
                        Carregando horários...
                      </div>
                    ) : slotStatus.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto p-1">
                        {slotStatus.map((slot) => (
                          <TimeSlotButton
                            key={slot.time}
                            slot={slot}
                            isSelected={formData.selectedTime === slot.time}
                            onClick={() => {
                              if (slot.status === 'available') {
                                setFormData(prev => ({ ...prev, selectedTime: slot.time }));
                              }
                            }}
                          />
                        ))}
                      </div>
                    ) : formData.selectedDate ? (
                      <div className="text-center py-4 text-gray-500">
                        Nenhum horário disponível
                      </div>
                    ) : (
                      <div className="text-center py-4 text-gray-500">
                        Selecione uma data para ver os horários
                      </div>
                    )}
                  </div>
                  {/* Campo oculto para validação do formulário */}
                  <input 
                    type="hidden" 
                    name="selectedTime" 
                    value={formData.selectedTime} 
                    required 
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Botões */}
        <div className="flex gap-4 pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            className="flex-1"
          >
            Cancelar
          </Button>
          
          <Button
            type="submit"
            disabled={isSubmitting || !formData.selectedDate || !formData.selectedTime || !formData.selectedServiceId}
            className="flex-1 bg-green-600 hover:bg-green-700"
          >
            {isSubmitting ? 'Criando...' : 'Criar Agendamento'}
          </Button>
        </div>
      </form>
      </ProtectedFeature>
      </div>
    </ProtectedFeature>
  );
};

export default NewAppointmentPage;