import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  User, 
  Phone, 
  Mail, 
  MapPin,
  CheckCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Check,
  MessageSquare,
  AlertCircle,
  X,
  CheckCircle2
} from 'lucide-react';
import { supabasePublic } from '@/integrations/supabase/publicClient';
import { useWhatsAppIntegration } from '@/hooks/useWhatsAppIntegration';
import { useToast } from '@/hooks/use-toast';
import { format, addDays, isSameDay, parseISO, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MOBILE_CONFIG } from '@/config/mobile';
import NewPaymentOption from '@/components/NewPaymentOption';
import '@/styles/mobile.css';

interface TimeSlot {
  time: string;
  status: 'available' | 'reserved' | 'booked';
}

interface Professional {
  id: string;
  name: string;
  bio?: string;
  phone?: string;
  email?: string;
  address?: string;
  avatar_url?: string;
  slug: string;
}

interface Service {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration: number;
}

interface MobileBookingProps {
  slug: string;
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
          containerClass: `mobile-time-slot ${
            isSelected ? 'selected' : ''
          }`,
          icon: isSelected ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />,
          statusText: "Disponível"
        };
      case 'reserved':
        return {
          containerClass: "mobile-time-slot unavailable reserved",
          icon: <AlertCircle className="h-4 w-4" />,
          statusText: "Reservado"
        };
      case 'booked':
        return {
          containerClass: "mobile-time-slot unavailable booked",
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
       title={styles.statusText}
     >
       <div className="flex items-center justify-between w-full">
         <span className="text-sm font-medium">{slot.time}</span>
         <div className="flex-shrink-0 ml-1">
           {styles.icon}
         </div>
       </div>
     </button>
  );
};

function generateConfirmationCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function MobileBooking({ slug }: MobileBookingProps) {
  const [professional, setProfessional] = useState<Professional | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showServices, setShowServices] = useState(false);
  const [showTimes, setShowTimes] = useState(false);
  const [slotStatus, setSlotStatus] = useState<TimeSlot[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    notes: ''
  });
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [confirmationData, setConfirmationData] = useState<{
    confirmationCode?: string;
    serviceName: string;
    servicePrice: number;
    date: string;
    time: string;
    paymentMethod?: string;
    paymentLink?: string;
  } | null>(null);
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);
  const [currentBookingId, setCurrentBookingId] = useState<string | null>(null);
  
  const { sendConfirmation } = useWhatsAppIntegration();
  const { toast } = useToast();

  // Função para enviar email de confirmação
  const sendConfirmationEmail = async (appointmentData: any) => {
    try {
      const emailData = {
        to: formData.email,
        subject: 'Confirmação de Agendamento',
        service: selectedService?.name || '',
        professional: professional?.name || '',
        date: format(selectedDate!, 'dd/MM/yyyy'),
        time: selectedTime,
        client: formData.name,
        confirmationCode: appointmentData.confirmation_code
      };

      const { error } = await supabasePublic.functions.invoke('send-confirmation-email', {
        body: emailData
      });

      if (error) {
        console.error('Erro ao enviar email:', error);
      }
    } catch (error) {
      console.error('Erro ao enviar email de confirmação:', error);
    }
  };

  // Função para processar pagamento gerado
  const handlePaymentGenerated = async (paymentData: any) => {
    if (!currentBookingId) return;

    try {
      await supabasePublic
        .from('appointments')
        .update({
          payment_link: paymentData.paymentLink,
          payment_id: paymentData.paymentId,
          payment_method: paymentData.method
        })
        .eq('id', currentBookingId);

      const selectedServiceData = selectedService;
      setConfirmationData({
        confirmationCode: confirmationData?.confirmationCode,
        serviceName: selectedServiceData?.name || 'Serviço selecionado',
        servicePrice: selectedServiceData?.price || 0,
        date: format(selectedDate!, 'dd/MM/yyyy'),
        time: selectedTime,
        paymentMethod: 'online',
        paymentLink: paymentData.paymentLink
      });

      setShowPaymentOptions(false);
      setBookingSuccess(true);

      if (paymentData.paymentLink && paymentData.method !== 'pix') {
        window.open(paymentData.paymentLink, '_blank');
      }

      toast({
        title: 'Pagamento processado!',
        description: paymentData.method === 'pix' ? 'Use o QR Code ou código PIX para realizar o pagamento.' : 'Complete o pagamento para confirmar seu agendamento.'
      });
    } catch (error) {
      console.error('Erro ao processar pagamento:', error);
    }
  };

  // Função para pular pagamento
  const handleSkipPayment = async () => {
    if (!currentBookingId) return;

    try {
      await supabasePublic
        .from('appointments')
        .update({
          payment_method: 'cash',
          payment_status: 'pending'
        })
        .eq('id', currentBookingId);

      const selectedServiceData = selectedService;
      setConfirmationData({
        confirmationCode: confirmationData?.confirmationCode,
        serviceName: selectedServiceData?.name || 'Serviço selecionado',
        servicePrice: selectedServiceData?.price || 0,
        date: format(selectedDate!, 'dd/MM/yyyy'),
        time: selectedTime,
        paymentMethod: 'cash'
      });

      setShowPaymentOptions(false);
      setBookingSuccess(true);

      toast({
        title: 'Agendamento confirmado!',
        description: 'Você receberá uma confirmação em breve. Pagamento será feito no local.'
      });
    } catch (error) {
      console.error('Erro ao processar pagamento:', error);
    }
  };

  useEffect(() => {
    loadProfessionalData();
  }, [slug]);

  useEffect(() => {
    if (selectedDate && professional) {
      loadAvailableSlots();
    }
  }, [selectedDate, professional]);

  const loadProfessionalData = async () => {
    try {
      setIsLoading(true);
      
      const { data: professionalData, error: professionalError } = await supabasePublic
        .from('professionals')
        .select('*')
        .eq('slug', slug)
        .single();

      if (professionalError || !professionalData) {
        throw new Error('Profissional não encontrado');
      }

      setProfessional(professionalData);

      const { data: servicesData, error: servicesError } = await supabasePublic
        .from('services')
        .select('*')
        .eq('professional_id', professionalData.id)
        .eq('is_active', true)
        .order('name');

      if (servicesError) {
        throw servicesError;
      }

      setServices(servicesData || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados do profissional.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadAvailableSlots = async () => {
    if (!professional || !selectedDate) {
      console.log('🚫 loadAvailableSlots: Missing professional or selectedDate', { professional: !!professional, selectedDate: !!selectedDate });
      return;
    }

    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      console.log('📅 loadAvailableSlots: Loading slots for', { dateStr, professionalId: professional.id });
      
      const { data: availabilitySlots, error: availabilityError } = await supabasePublic
        .from('availability_slots')
        .select('*')
        .eq('professional_id', professional.id)
        .eq('is_active', true)
        .order('day_of_week')
        .order('start_time');

      if (availabilityError) {
        console.error('❌ Error loading availability slots:', availabilityError);
        throw availabilityError;
      }

      console.log('⏰ Availability slots loaded:', availabilitySlots);

      const { data: appointments, error: appointmentsError } = await supabasePublic
        .from('appointments')
        .select(`
          appointment_time, 
          status,
          service:services(duration)
        `)
        .eq('professional_id', professional.id)
        .eq('appointment_date', dateStr)
        .in('status', ['confirmed', 'pending']);

      if (appointmentsError) {
        console.error('❌ Error loading appointments:', appointmentsError);
        throw appointmentsError;
      }

      console.log('📋 Existing appointments:', appointments);
      const bookedTimes = appointments?.map(apt => apt.appointment_time) || [];
      console.log('🚫 Booked times:', bookedTimes);
      
      // Função auxiliar para converter horário (HH:MM) em minutos
      const timeToMinutes = (time: string): number => {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
      };
      
      // Função auxiliar para converter minutos em horário (HH:MM)
      const minutesToTime = (minutes: number): string => {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
      };
      
      // Função para calcular quais slots devem ser bloqueados baseado na duração do serviço
      const getBlockedSlotsByDuration = (appointmentTime: string, durationMinutes: number, allSlots: string[]): string[] => {
        const blockedSlots: string[] = [];
        const startMinutes = timeToMinutes(appointmentTime);
        const endMinutes = startMinutes + durationMinutes;
        
        // Encontrar todos os slots que estão dentro do período do agendamento
        allSlots.forEach(slot => {
          const slotMinutes = timeToMinutes(slot);
          // Se o slot está dentro do período do agendamento, deve ser bloqueado
          if (slotMinutes >= startMinutes && slotMinutes < endMinutes) {
            blockedSlots.push(slot);
          }
        });
        
        return blockedSlots;
      };
      
      // Gerar slots baseados na disponibilidade configurada
      const generateSlotsFromAvailability = (availabilitySlots: any[], selectedDate: Date) => {
        const dayOfWeek = selectedDate.getDay();
        const dbDayOfWeek = dayOfWeek === 0 ? 0 : dayOfWeek;
        console.log('📅 Day of week calculation:', { dayOfWeek, dbDayOfWeek, selectedDate: selectedDate.toDateString() });
        
        const slotsForDay = availabilitySlots.filter(slot => slot.day_of_week === dbDayOfWeek);
        console.log('🎯 Slots for this day:', slotsForDay);
        
        if (slotsForDay.length === 0) {
          console.log('❌ No slots configured for this day of week');
          return [];
        }
        
        const allSlots: string[] = [];
        
        slotsForDay.forEach(slot => {
          const startTime = slot.start_time;
          const endTime = slot.end_time;
          const duration = slot.duration_minutes || 30;
          
          console.log('⏱️ Processing slot:', { startTime, endTime, duration });
          
          const startMinutes = timeToMinutes(startTime);
          const endMinutes = timeToMinutes(endTime);
          
          for (let minutes = startMinutes; minutes < endMinutes; minutes += duration) {
            const timeSlot = minutesToTime(minutes);
            if (!allSlots.includes(timeSlot)) {
              allSlots.push(timeSlot);
            }
          }
        });
        
        console.log('🕐 Generated slots for day:', allSlots);
        return allSlots.sort();
      };
      
      let availableTimeSlots: string[] = [];
      
      if (availabilitySlots && availabilitySlots.length > 0) {
        console.log('✅ Using configured availability slots');
        availableTimeSlots = generateSlotsFromAvailability(availabilitySlots, selectedDate);
      } else {
        console.log('⚠️ No availability slots found, using fallback hours (8-18)');
        // Fallback para horários padrão se não houver configuração
        const startHour = 8;
        const endHour = 18;
        
        for (let hour = startHour; hour < endHour; hour++) {
          for (let minute = 0; minute < 60; minute += 30) {
            const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
            availableTimeSlots.push(timeStr);
          }
        }
      }
      
      console.log('🕐 Generated time slots:', availableTimeSlots);
      
      // Calcular todos os slots bloqueados considerando a duração dos agendamentos
      const allBlockedSlots = new Set<string>();
      
      appointments?.forEach(appointment => {
        const serviceDuration = appointment.service?.duration || 30; // duração padrão de 30 minutos
        const blockedSlots = getBlockedSlotsByDuration(
          appointment.appointment_time, 
          serviceDuration, 
          availableTimeSlots
        );
        
        blockedSlots.forEach(slot => {
          allBlockedSlots.add(slot);
        });
      });
      
      const selectedSvc = selectedService;
      const newSvcDuration = selectedSvc?.duration || 30;

      const dow = selectedDate.getDay();

      // Marcar slots como disponíveis, reservados ou agendados
      const slotsWithStatus = availableTimeSlots.map(slot => {
        const existingAppointment = appointments?.find(app => app.appointment_time === slot);
        
        if (allBlockedSlots.has(slot)) {
          if (existingAppointment) {
            // Slot tem agendamento direto
            if (existingAppointment.status === 'pending') {
              return { time: slot, status: 'reserved' as const };
            } else {
              return { time: slot, status: 'booked' as const };
            }
          } else {
            // Slot está bloqueado por duração de outro agendamento
            return { time: slot, status: 'booked' as const };
          }
        }
        
        // Verifica se a duração do novo serviço cabe sem sobrepor slots bloqueados
        const startMins = timeToMinutes(slot);
        const endMins = startMins + newSvcDuration;
        
        const requiredSlots = availableTimeSlots.filter(ts => {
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
      
      console.log('📊 Final slots with status:', slotsWithStatus);
       console.log('🚫 Slots bloqueados por duração:', Array.from(allBlockedSlots));
       setAvailableSlots(slotsWithStatus.map(slot => ({ time: slot.time, status: 'available' })));
       setSlotStatus(slotsWithStatus as TimeSlot[]);
    } catch (error) {
      console.error('Erro ao carregar horários:', error);
    }
  };

  const handleSubmit = async () => {
    if (!professional || !selectedDate || !selectedTime || !selectedService || !formData.name || !formData.phone) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha todos os campos obrigatórios.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSubmitting(true);
      
      const confirmationCode = generateConfirmationCode();
      const selectedServiceData = selectedService;
      
      const appointmentData = {
        professional_id: professional.id,
        client_name: formData.name,
        client_phone: formData.phone,
        client_email: formData.email || null,
        service_id: selectedService?.id,
        total_price: selectedService?.price || 0,
        appointment_date: format(selectedDate, 'yyyy-MM-dd'),
        appointment_time: selectedTime,
        status: 'pending',
        confirmation_code: confirmationCode,
        notes: formData.notes || null,
        created_at: new Date().toISOString()
      };

      const { data, error } = await supabasePublic
        .from('appointments')
        .insert(appointmentData)
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Salvar ID do agendamento para uso posterior
      setCurrentBookingId(data.id);

      // Enviar email de confirmação se email foi fornecido
      if (formData.email) {
        try {
          await sendConfirmationEmail(data);
        } catch (emailError) {
          console.error('Erro ao enviar email:', emailError);
        }
      }

      // Enviar mensagem de confirmação via WhatsApp
      if (professional.phone && formData.phone) {
        try {
          await sendConfirmation(data);
        } catch (whatsappError) {
          console.error('Erro ao enviar WhatsApp:', whatsappError);
        }
      }

      // Preparar dados para confirmação
      setConfirmationData({
        confirmationCode,
        serviceName: selectedServiceData?.name || 'Serviço selecionado',
        servicePrice: selectedServiceData?.price || 0,
        date: format(selectedDate, 'dd/MM/yyyy'),
        time: selectedTime
      });

      // Mostrar opções de pagamento
      setShowPaymentOptions(true);
      
    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
      toast({
        title: "Erro",
        description: "Não foi possível realizar o agendamento. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStepTitle = () => {
    switch (currentStep) {
      case 1: return 'Selecione o Serviço';
      case 2: return 'Escolha a Data';
      case 3: return 'Selecione o Horário';
      case 4: return 'Seus Dados';
      default: return 'Agendamento';
    }
  };

  const canProceedToNextStep = () => {
    switch (currentStep) {
      case 1: return selectedService !== null;
      case 2: return selectedDate !== undefined;
      case 3: return selectedTime !== '';
      case 4: return formData.name !== '' && formData.phone !== '';
      default: return false;
    }
  };

  const steps = [
    { number: 1, title: 'Serviço', completed: currentStep > 1 },
    { number: 2, title: 'Data', completed: currentStep > 2 },
    { number: 3, title: 'Horário', completed: currentStep > 3 },
    { number: 4, title: 'Dados', completed: currentStep > 4 }
  ];

  const canProceedToStep = (step: number) => {
    switch (step) {
      case 2: return selectedService !== null;
      case 3: return selectedService !== null && selectedDate !== undefined;
      case 4: return selectedService !== null && selectedDate !== undefined && selectedTime !== '';
      default: return true;
    }
  };

  const nextStep = () => {
    if (currentStep < 4 && canProceedToStep(currentStep + 1)) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Função para fechar/resetar o agendamento
  const handleClose = () => {
    setBookingSuccess(false);
    setConfirmationData(null);
    setShowPaymentOptions(false);
    setCurrentBookingId(null);
    setCurrentStep(1);
    setSelectedTime('');
    setSelectedService(null);
    setFormData({
      name: '',
      phone: '',
      email: '',
      notes: ''
    });
  };

  if (isLoading) {
    return (
      <div className="mobile-booking-container">
        <div className="mobile-loading">
          <div className="mobile-spinner"></div>
        </div>
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="mobile-booking-container">
        <div className="mobile-content">
          <div className="mobile-card">
            <div className="text-center">
              <h2 className="mobile-card-title">Profissional não encontrado</h2>
              <p className="text-gray-600">O link que você acessou não é válido ou o profissional não está mais disponível.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Tela de opções de pagamento
  if (showPaymentOptions && currentBookingId && selectedService) {
    return (
      <div className="mobile-booking-container">
        <div className="mobile-content">
          <div className="mobile-card">
            <div className="mobile-card-header">
              <h2 className="mobile-card-title">Finalizar Agendamento</h2>
              <p className="text-gray-600">Escolha a forma de pagamento</p>
            </div>
            
            <div className="mobile-card-content">
              <div className="mb-6">
                <h3 className="text-lg font-medium mb-4">Resumo do Agendamento</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Cliente:</span>
                    <span>{formData.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Telefone:</span>
                    <span>{formData.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Serviço:</span>
                    <span>{selectedService.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Valor:</span>
                    <span className="text-green-600 font-bold">R$ {selectedService.price}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Data:</span>
                    <span>{format(selectedDate!, 'dd/MM/yyyy')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Horário:</span>
                    <span>{selectedTime}</span>
                  </div>
                </div>
              </div>
              
              <NewPaymentOption
                amount={selectedService.price}
                description={`${selectedService.name} - ${professional.name}`}
                clientName={formData.name}
                clientEmail={formData.email}
                clientPhone={formData.phone}
                appointmentId={currentBookingId}
                professionalId={professional.id}
                onPaymentGenerated={handlePaymentGenerated}
                onSkipPayment={handleSkipPayment}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Tela de confirmação de sucesso
  if (bookingSuccess && confirmationData) {
    return (
      <div className="mobile-booking-container">
        <div className="mobile-content">
          <div className="mobile-card">
            <div className="mobile-card-header text-center">
              <div className="mb-4">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h2 className="mobile-card-title text-green-700">Agendamento Confirmado!</h2>
                <p className="text-gray-600">Seu horário foi reservado com sucesso.</p>
              </div>
            </div>
            
            <div className="mobile-card-content">
              {confirmationData.confirmationCode && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-center">
                  <p className="text-sm text-green-700 mb-1">Código de Confirmação</p>
                  <p className="text-xl font-mono font-bold tracking-wider text-green-800">
                    {confirmationData.confirmationCode}
                  </p>
                  <p className="text-xs text-green-600 mt-1">Guarde este código para consultas futuras</p>
                </div>
              )}
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-700">Serviço:</span>
                  <span>{confirmationData.serviceName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-700">Data:</span>
                  <span>{confirmationData.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-700">Horário:</span>
                  <span>{confirmationData.time}</span>
                </div>
                {confirmationData.paymentMethod && (
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-700">Pagamento:</span>
                    <span>
                      {confirmationData.paymentMethod === 'online' ? 'Online (Processando)' : 'No local'}
                    </span>
                  </div>
                )}
              </div>
              
              <div className="space-y-3">
                {confirmationData.paymentMethod === 'online' && confirmationData.paymentLink && (
                  <Button 
                    onClick={() => window.open(confirmationData.paymentLink, '_blank')} 
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Abrir Link de Pagamento
                  </Button>
                )}
                
                <Button 
                  onClick={handleClose} 
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  Concluir
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const renderStepIndicator = () => (
    <div className="mobile-steps">
      {steps.map((step, index) => (
        <React.Fragment key={step.number}>
          <div className={`mobile-step ${
            step.number === currentStep ? 'active' : 
            step.completed ? 'completed' : 'inactive'
          }`}>
            {step.completed ? <Check size={16} /> : step.number}
          </div>
          {index < steps.length - 1 && (
            <div className={`mobile-step-connector ${
              step.completed ? 'completed' : ''
            }`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );

  const renderServiceSelection = () => (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-2">{professional?.name}</h2>
        <p className="text-gray-600">Escolha o serviço desejado</p>
      </div>
      
      {/* Professional Info Card */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="space-y-3">
            {professional?.address && (
              <div className="flex items-start space-x-2">
                <MapPin className="w-4 h-4 text-green-600 mt-1 flex-shrink-0" />
                <span className="text-sm text-gray-700">{professional.address}</span>
              </div>
            )}
            {professional?.phone && (
              <div className="flex items-center space-x-2">
                <Phone className="w-4 h-4 text-green-600 flex-shrink-0" />
                <span className="text-sm text-gray-700">{professional.phone}</span>
              </div>
            )}
            {professional?.bio && (
              <div className="pt-3 border-t">
                <p className="text-sm text-gray-600">{professional.bio}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Services List */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-gray-900">Serviços Disponíveis</h3>
        {services.length > 0 ? (
          services.map((service) => (
            <Card 
              key={service.id} 
              className={`cursor-pointer transition-all ${
                selectedService?.id === service.id 
                  ? 'ring-2 ring-green-500 bg-green-50 border-green-200' 
                  : 'hover:shadow-md border-gray-200'
              }`}
              onClick={() => {
                setSelectedService(service);
                setSelectedDate(undefined);
                setSelectedTime('');
              }}
            >
              <CardContent className="p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 mb-1">{service.name}</h4>
                    {service.description && (
                      <p className="text-sm text-gray-600 mb-3">{service.description}</p>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold text-green-600">R$ {service.price}</span>
                      <span className="text-sm text-gray-500">{service.duration} min</span>
                    </div>
                  </div>
                  {selectedService?.id === service.id && (
                     <CheckCircle className="w-5 h-5 text-green-600 ml-2 flex-shrink-0" />
                   )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">Nenhum serviço disponível</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderDateSelection = () => (
    <div className="mobile-card mobile-fade-in">
      <h2 className="mobile-card-title">Escolha a data</h2>
      <div className="mobile-calendar">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            setSelectedDate(date);
            setSelectedTime('');
            if (date) {
              loadAvailableSlots();
            }
          }}
          disabled={(date) => date < startOfDay(new Date())}
          locale={ptBR}
          className="w-full"
        />
      </div>
    </div>
  );

  const renderTimeSelection = () => (
    <div className="mobile-card mobile-fade-in">
      <h2 className="mobile-card-title">Escolha o horário</h2>
      {selectedDate && (
        <p className="text-sm text-gray-600 mb-4">
          {format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
        </p>
      )}
      <div className="mobile-time-slots">
        {slotStatus.map((slot) => (
          <TimeSlotButton
            key={slot.time}
            slot={slot}
            isSelected={selectedTime === slot.time}
            onClick={() => {
              if (slot.status === 'available') {
                setSelectedTime(slot.time);
              }
            }}
          />
        ))}
      </div>
      {slotStatus.length === 0 && selectedDate && (
        <p className="text-center text-gray-500 py-4">
          Nenhum horário disponível para esta data
        </p>
      )}
    </div>
  );

  const renderBookingSummary = () => (
    <div className="mobile-booking-summary">
      <div className="mobile-summary-item">
        <span className="mobile-summary-label">Serviço:</span>
        <span className="mobile-summary-value">{selectedService?.name}</span>
      </div>
      <div className="mobile-summary-item">
        <span className="mobile-summary-label">Data:</span>
        <span className="mobile-summary-value">
          {selectedDate && format(selectedDate, "d 'de' MMMM", { locale: ptBR })}
        </span>
      </div>
      <div className="mobile-summary-item">
        <span className="mobile-summary-label">Horário:</span>
        <span className="mobile-summary-value">{selectedTime}</span>
      </div>
      <div className="mobile-summary-item">
        <span className="mobile-summary-label">Valor:</span>
        <span className="mobile-summary-value">
          R$ {selectedService?.price?.toFixed(2) || '0,00'}
        </span>
      </div>
    </div>
  );

  const renderCustomerForm = () => (
    <div className="mobile-card mobile-fade-in">
      <h2 className="mobile-card-title">Seus dados</h2>
      
      {renderBookingSummary()}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="mobile-input-group">
          <label className="mobile-label" htmlFor="name">
            <User className="inline w-4 h-4 mr-1" />
            Nome completo *
          </label>
          <input
            id="name"
            type="text"
            className="mobile-input"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            placeholder="Digite seu nome completo"
          />
        </div>

        <div className="mobile-input-group">
          <label className="mobile-label" htmlFor="phone">
            <Phone className="inline w-4 h-4 mr-1" />
            Telefone *
          </label>
          <input
            id="phone"
            type="tel"
            className="mobile-input"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            required
            placeholder="(11) 99999-9999"
          />
        </div>

        <div className="mobile-input-group">
          <label className="mobile-label" htmlFor="email">
            <Mail className="inline w-4 h-4 mr-1" />
            E-mail
          </label>
          <input
            id="email"
            type="email"
            className="mobile-input"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="seu@email.com"
          />
        </div>

        <div className="mobile-input-group">
          <label className="mobile-label" htmlFor="notes">
            <MessageSquare className="inline w-4 h-4 mr-1" />
            Observações
          </label>
          <textarea
            id="notes"
            className="mobile-input"
            rows={3}
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Alguma observação especial?"
          />
        </div>
      </form>
    </div>
  );

  return (
    <div className="mobile-booking-container">
      {/* Header */}
      <div className="mobile-header">
        <h1>{professional?.name}</h1>
        <p className="text-sm text-gray-600 mt-1">{professional?.bio}</p>
      </div>

      {/* Step Indicator */}
      {renderStepIndicator()}

      {/* Content */}
      <div className="mobile-content">
        {currentStep === 1 && renderServiceSelection()}
        {currentStep === 2 && renderDateSelection()}
        {currentStep === 3 && renderTimeSelection()}
        {currentStep === 4 && renderCustomerForm()}
      </div>

      {/* Bottom Actions */}
      <div className="mobile-bottom-actions">
        <div className="mobile-action-buttons">
          {currentStep > 1 && (
            <button
              type="button"
              className="mobile-button mobile-button-secondary"
              onClick={prevStep}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Voltar
            </button>
          )}
          
          {currentStep < 4 ? (
            <button
              type="button"
              className="mobile-button mobile-button-primary"
              onClick={nextStep}
              disabled={!canProceedToStep(currentStep + 1)}
            >
              Continuar
              <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          ) : (
            <button
              type="submit"
              className="mobile-button mobile-button-primary"
              onClick={handleSubmit}
              disabled={isSubmitting || !formData.name || !formData.phone}
            >
              {isSubmitting ? (
                <>
                  <div className="mobile-spinner w-4 h-4 mr-2"></div>
                  Confirmando...
                </>
              ) : (
                'Confirmar agendamento'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}