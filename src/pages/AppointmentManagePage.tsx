import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabasePublic } from '@/integrations/supabase/publicClient';
import { CheckCircle, XCircle, Calendar, Clock, User, Briefcase, MapPin, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import { toast } from '@/hooks/use-toast';
import { useWhatsAppIntegration } from '@/hooks/useWhatsAppIntegration';

type Action = 'confirm' | 'cancel' | 'reschedule' | null;
type PageState = 'loading' | 'loaded' | 'success' | 'error' | 'not_found';

const AppointmentManagePage = () => {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code');
  const action = searchParams.get('action') as Action;
  
  // Hook de integração WhatsApp
  const { sendRescheduleNotification, sendCancelNotification } = useWhatsAppIntegration();

  const [pageState, setPageState] = useState<PageState>('loading');
  const [appointment, setAppointment] = useState<any>(null);
  const [professional, setProfessional] = useState<any>(null);
  const [service, setService] = useState<any>(null);
  const [currentAction, setCurrentAction] = useState<Action>(action);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Reagendamento
  const [newDate, setNewDate] = useState<Date | null>(null);
  const [newTime, setNewTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);

  useEffect(() => {
    if (code) fetchAppointment();
    else setPageState('not_found');
  }, [code]);

  useEffect(() => {
    if (newDate && appointment?.professional_id) fetchSlots();
  }, [newDate]);

  const fetchAppointment = async () => {
    try {
      // Buscar agendamento com join de serviço (FK existe)
      const { data, error } = await supabasePublic
        .from('appointments')
        .select('*, services(name, duration, price)')
        .eq('confirmation_code', code)
        .single();

      if (error || !data) { setPageState('not_found'); return; }

      setAppointment(data);
      setService(data.services);

      // Buscar profissional separadamente (FK não declarada no schema cache)
      if (data.professional_id) {
        const { data: profData } = await supabasePublic
          .from('professionals')
          .select('name, address, phone')
          .eq('id', data.professional_id)
          .single();
        setProfessional(profData || null);
      }

      setPageState('loaded');
    } catch {
      setPageState('error');
    }
  };

  const fetchSlots = async () => {
    if (!newDate || !appointment?.professional_id) return;
    const formattedDate = newDate.toISOString().split('T')[0];

    const { data: avail } = await supabasePublic
      .from('availability_slots')
      .select('*')
      .eq('professional_id', appointment.professional_id)
      .eq('is_active', true);

    const { data: booked } = await supabasePublic
      .from('appointments')
      .select('appointment_time, status, service:services(duration)')
      .eq('professional_id', appointment.professional_id)
      .eq('appointment_date', formattedDate)
      .in('status', ['confirmed', 'pending'])
      .neq('id', appointment.id);

    const dayOfWeek = newDate.getDay();
    const slotsForDay = (avail || []).filter(s => s.day_of_week === dayOfWeek);
    const slots: string[] = [];

    // Primeiro geramos todos os slots
    slotsForDay.forEach(s => {
      const [sh, sm] = s.start_time.split(':').map(Number);
      const [eh, em] = s.end_time.split(':').map(Number);
      const dur = s.duration_minutes || 30;
      for (let m = sh * 60 + sm; m < eh * 60 + em; m += dur) {
        const t = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
        if (!slots.includes(t)) slots.push(t);
      }
    });
    slots.sort();

    // Bloqueia slots baseados na duração dos agendamentos existentes
    const blockedSet = new Set<string>();
    booked?.forEach(b => {
      const dur = (b.service as any)?.duration || 60;
      const start = timeToMinutes(b.appointment_time);
      const end = start + dur;
      slots.forEach(s => {
        const m = timeToMinutes(s);
        if (m >= start && m < end) blockedSet.add(s);
      });
    });

    const newSvcDuration = service?.duration || 60;

    // Filtra os slots garantindo que o serviço cabe
    const validSlots = slots.filter(slot => {
      if (blockedSet.has(slot)) return false;
      
      const startMins = timeToMinutes(slot);
      const endMins = startMins + newSvcDuration;
      
      const requiredSlots = slots.filter(ts => {
        const m = timeToMinutes(ts);
        return m >= startMins && m < endMins;
      });

      const overlaps = requiredSlots.some(rs => blockedSet.has(rs));
      
      const fitsInAvailability = avail?.some(a => {
        if (a.day_of_week !== dayOfWeek) return false;
        const aStart = timeToMinutes(a.start_time);
        const aEnd = timeToMinutes(a.end_time);
        return startMins >= aStart && endMins <= aEnd;
      });

      const fallbackEnd = 18 * 60;
      const isWithinLimits = avail?.length 
        ? fitsInAvailability 
        : (endMins <= fallbackEnd);

      return !overlaps && isWithinLimits;
    });

    setAvailableSlots(validSlots);
  };

  // Helper: Converter horário HH:MM para minutos
  const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  // Helper: Verificar disponibilidade de um slot específico
  const checkSlotAvailability = async (date: Date, time: string): Promise<boolean> => {
    const formattedDate = date.toISOString().split('T')[0];
    const dayOfWeek = date.getDay();
    
    // 1. Verificar se existe availability_slot para este dia
    const { data: availSlots } = await supabasePublic
      .from('availability_slots')
      .select('*')
      .eq('professional_id', appointment.professional_id)
      .eq('day_of_week', dayOfWeek)
      .eq('is_active', true);
    
    if (!availSlots || availSlots.length === 0) {
      return false;
    }
    
    const newSvcDuration = service?.duration || 60;
    const timeMinutes = timeToMinutes(time);
    const endMinutes = timeMinutes + newSvcDuration;
    
    // 2. Verificar se o horário + duração está dentro de algum slot configurado
    const isInConfiguredSlot = availSlots.some(slot => {
      const startSlot = timeToMinutes(slot.start_time);
      const endSlot = timeToMinutes(slot.end_time);
      return timeMinutes >= startSlot && endMinutes <= endSlot;
    });
    
    if (!isInConfiguredSlot) {
      return false;
    }
    
    // 3. Verificar se não há conflito com outros agendamentos (considerando duração)
    const { data: conflicts } = await supabasePublic
      .from('appointments')
      .select('appointment_time, service:services(duration)')
      .eq('professional_id', appointment.professional_id)
      .eq('appointment_date', formattedDate)
      .in('status', ['confirmed', 'pending'])
      .neq('id', appointment.id); // Excluir o próprio agendamento
    
    if (conflicts && conflicts.length > 0) {
      const hasOverlap = conflicts.some(c => {
        const cDur = (c.service as any)?.duration || 60;
        const cStart = timeToMinutes(c.appointment_time);
        const cEnd = cStart + cDur;
        
        // Verifica intersecção entre [timeMinutes, endMinutes) e [cStart, cEnd)
        return Math.max(timeMinutes, cStart) < Math.min(endMinutes, cEnd);
      });
      if (hasOverlap) return false;
    }
    
    return true;
  };

  // Helper: Executar reagendamento com transação via RPC (bypass RLS)
  const executeReschedule = async (params: {
    appointmentId: string;
    oldDate: string;
    oldTime: string;
    newDate: string;
    newTime: string;
  }): Promise<{ error: any }> => {
    try {
      const { data, error } = await supabasePublic.rpc('reschedule_appointment_by_code', {
        p_id: params.appointmentId,
        p_code: code,
        p_new_date: params.newDate,
        p_new_time: params.newTime
      });
      
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Erro ao reagendar');
      
      return { error: null };
    } catch (error) {
      return { error };
    }
  };

  // Helper: Executar cancelamento com transação via RPC (bypass RLS)
  const executeCancel = async (params: {
    appointmentId: string;
    appointmentDate: string;
    appointmentTime: string;
  }): Promise<{ error: any }> => {
    try {
      const { data, error } = await supabasePublic.rpc('cancel_appointment_by_code', {
        p_id: params.appointmentId,
        p_code: code
      });
      
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Erro ao cancelar');
      
      return { error: null };
    } catch (error) {
      return { error };
    }
  };

  const handleConfirm = async () => {
    setIsSubmitting(true);
    
    const { data, error } = await supabasePublic.rpc('confirm_appointment_by_code', {
      p_id: appointment.id,
      p_code: code
    });

    setIsSubmitting(false);
    if (error || !data?.success) { 
      toast({ title: 'Erro', description: data?.error || 'Não foi possível confirmar.', variant: 'destructive' }); 
      return; 
    }
    setSuccessMessage('Presença confirmada com sucesso!');
    setPageState('success');
  };

  const handleCancel = async () => {
    if (!appointment?.id) {
      toast({ title: 'Erro', description: 'Dados do agendamento não carregados', variant: 'destructive' });
      return;
    }

    if (appointment.status === 'cancelled') {
      toast({ title: 'Aviso', description: 'Agendamento já está cancelado', variant: 'default' });
      return;
    }

    if (appointment.status === 'completed') {
      toast({ title: 'Erro', description: 'Não é possível cancelar agendamento concluído', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    const { error } = await executeCancel({
      appointmentId: appointment.id,
      appointmentDate: appointment.appointment_date,
      appointmentTime: appointment.appointment_time
    });

    setIsSubmitting(false);

    if (error) {
      console.error('Erro ao cancelar:', error);
      toast({ title: 'Erro', description: `Não foi possível cancelar: ${error.message || 'Erro desconhecido'}`, variant: 'destructive' });
      return;
    }

    try {
      await sendCancelNotification({
        clientName: appointment.client_name,
        clientPhone: appointment.client_phone,
        professionalName: professional?.name || 'Profissional',
        serviceName: service?.name || 'Serviço',
        appointmentDate: appointment.appointment_date.split('-').reverse().join('/'),
        appointmentTime: appointment.appointment_time
      });
    } catch (whatsappError) {
      console.error('Erro ao enviar WhatsApp:', whatsappError);
    }

    setSuccessMessage('Agendamento cancelado.');
    setPageState('success');
  };

  const handleReschedule = async () => {
    if (!newDate || !newTime) {
      toast({ title: 'Selecione data e horário', variant: 'destructive' });
      return;
    }
    
    // 1. Validar status
    if (!['pending', 'confirmed'].includes(appointment.status)) {
      toast({ title: 'Erro', description: 'Agendamento não pode ser reagendado', variant: 'destructive' });
      return;
    }
    
    setIsSubmitting(true);
    
    // 2. Validar disponibilidade do novo horário
    const isAvailable = await checkSlotAvailability(newDate, newTime);
    if (!isAvailable) {
      setIsSubmitting(false);
      toast({ title: 'Erro', description: 'Horário não disponível', variant: 'destructive' });
      return;
    }
    
    // 3. Executar reagendamento com transação
    const formattedNewDate = newDate.toISOString().split('T')[0];
    const { error } = await executeReschedule({
      appointmentId: appointment.id,
      oldDate: appointment.appointment_date,
      oldTime: appointment.appointment_time,
      newDate: formattedNewDate,
      newTime: newTime
    });
    
    setIsSubmitting(false);
    
    if (error) {
      console.error('Erro ao reagendar:', error);
      toast({ title: 'Erro', description: 'Não foi possível reagendar.', variant: 'destructive' });
      return;
    }
    
    // 4. Enviar notificação WhatsApp (não bloquear em caso de falha)
    const displayNewDate = formattedNewDate.split('-').reverse().join('/');
    try {
      await sendRescheduleNotification({
        clientName: appointment.client_name,
        clientPhone: appointment.client_phone,
        professionalName: professional.name,
        serviceName: service.name,
        newDate: displayNewDate,
        newTime: newTime
      });
    } catch (whatsappError) {
      console.error('Erro ao enviar WhatsApp:', whatsappError);
      // Não falhar a operação por causa do WhatsApp
    }
    
    setSuccessMessage(`Reagendado para ${displayNewDate} às ${newTime}.`);
    setPageState('success');
  };

  const formatDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
  });

  if (pageState === 'loading') return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Loader2 className="h-10 w-10 animate-spin text-green-600" />
    </div>
  );

  if (pageState === 'not_found') return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-md">
        <AlertCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Agendamento não encontrado</h2>
        <p className="text-gray-500">O código informado não corresponde a nenhum agendamento.</p>
      </div>
    </div>
  );

  if (pageState === 'success') return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-md bg-white rounded-2xl shadow-md p-8">
        <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Pronto!</h2>
        <p className="text-gray-600">{successMessage}</p>
        <p className="text-sm text-gray-400 mt-4">Você pode fechar esta página.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-8 px-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-md overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-green-600 to-green-700 p-6 text-white text-center">
            <h1 className="text-2xl font-bold">Gerenciar Agendamento</h1>
            <p className="text-green-100 text-sm mt-1">Código: {code}</p>
          </div>

          <div className="p-6 space-y-3">
            <div className="flex items-center gap-3 text-gray-700">
              <Calendar className="h-5 w-5 text-green-600 flex-shrink-0" />
              <span className="capitalize">{formatDate(appointment.appointment_date)}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-700">
              <Clock className="h-5 w-5 text-green-600 flex-shrink-0" />
              <span>{appointment.appointment_time?.substring(0, 5)}</span>
            </div>
            {professional?.name && (
              <div className="flex items-center gap-3 text-gray-700">
                <User className="h-5 w-5 text-green-600 flex-shrink-0" />
                <span>{professional.name}</span>
              </div>
            )}
            {service?.name && (
              <div className="flex items-center gap-3 text-gray-700">
                <Briefcase className="h-5 w-5 text-green-600 flex-shrink-0" />
                <span>{service.name}</span>
              </div>
            )}
            {professional?.address && (
              <div className="flex items-center gap-3 text-gray-700">
                <MapPin className="h-5 w-5 text-green-600 flex-shrink-0" />
                <span>{professional.address}</span>
              </div>
            )}
            <div className="pt-2">
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                appointment.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                appointment.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                'bg-yellow-100 text-yellow-700'
              }`}>
                {appointment.status === 'confirmed' ? 'Confirmado' :
                 appointment.status === 'cancelled' ? 'Cancelado' : 'Pendente'}
              </span>
            </div>
          </div>
        </div>

        {/* Ações */}
        {appointment.status !== 'cancelled' && (
          <div className="bg-white rounded-2xl shadow-md p-6">
            {!currentAction && (
              <>
                <h2 className="text-lg font-semibold text-gray-800 mb-4">O que deseja fazer?</h2>
                <div className="space-y-3">
                  <Button onClick={() => setCurrentAction('confirm')}
                    className="w-full bg-green-600 hover:bg-green-700 text-white h-12">
                    <CheckCircle className="h-5 w-5 mr-2" /> Confirmar Presença
                  </Button>
                  <Button onClick={() => setCurrentAction('reschedule')} variant="outline"
                    className="w-full border-blue-300 text-blue-700 hover:bg-blue-50 h-12">
                    <Calendar className="h-5 w-5 mr-2" /> Reagendar
                  </Button>
                  <Button onClick={() => setCurrentAction('cancel')} variant="outline"
                    className="w-full border-red-300 text-red-600 hover:bg-red-50 h-12">
                    <XCircle className="h-5 w-5 mr-2" /> Cancelar Agendamento
                  </Button>
                </div>
              </>
            )}

            {currentAction === 'confirm' && (
              <div className="text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <h2 className="text-lg font-semibold mb-2">Confirmar presença?</h2>
                <p className="text-gray-500 text-sm mb-6">Confirme que você comparecerá no horário agendado.</p>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setCurrentAction(null)} className="flex-1">Voltar</Button>
                  <Button onClick={handleConfirm} disabled={isSubmitting}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white">
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmar'}
                  </Button>
                </div>
              </div>
            )}

            {currentAction === 'cancel' && (
              <div className="text-center">
                <XCircle className="h-12 w-12 text-red-400 mx-auto mb-3" />
                <h2 className="text-lg font-semibold mb-2">Cancelar agendamento?</h2>
                <p className="text-gray-500 text-sm mb-6">Esta ação não pode ser desfeita.</p>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setCurrentAction(null)} className="flex-1">Voltar</Button>
                  <Button onClick={handleCancel} disabled={isSubmitting}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white">
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Cancelar'}
                  </Button>
                </div>
              </div>
            )}

            {currentAction === 'reschedule' && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Escolha nova data e horário</h2>
                <CalendarPicker
                  mode="single"
                  selected={newDate ?? undefined}
                  onSelect={(d) => { setNewDate(d ?? null); setNewTime(''); }}
                  disabled={(d) => d < new Date()}
                  className="rounded-md border w-full mb-4"
                />
                {newDate && availableSlots.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {availableSlots.map(slot => (
                      <button key={slot} onClick={() => setNewTime(slot)}
                        className={`py-2 rounded-lg text-sm font-medium border transition-all ${
                          newTime === slot
                            ? 'bg-green-600 text-white border-green-600'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-green-400'
                        }`}>
                        {slot}
                      </button>
                    ))}
                  </div>
                )}
                {newDate && availableSlots.length === 0 && (
                  <p className="text-center text-gray-500 text-sm mb-4">Nenhum horário disponível nesta data.</p>
                )}
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setCurrentAction(null)} className="flex-1">Voltar</Button>
                  <Button onClick={handleReschedule} disabled={isSubmitting || !newDate || !newTime}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmar'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {appointment.status === 'cancelled' && (
          <div className="bg-white rounded-2xl shadow-md p-6 text-center">
            <XCircle className="h-12 w-12 text-red-400 mx-auto mb-3" />
            <p className="text-gray-600">Este agendamento já foi cancelado.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppointmentManagePage;
