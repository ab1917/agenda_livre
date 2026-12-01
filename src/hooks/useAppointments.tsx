import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useProfessional } from './useProfessional';
import { toast } from '@/hooks/use-toast';
import { canCreateAppointment as checkCanCreateAppointment } from '@/middleware/serviceBlockingMiddleware';

export interface Appointment {
  id: string;
  professional_id: string;
  service_id?: string;
  client_name: string;
  client_email?: string;
  client_phone: string;
  appointment_date: string;
  appointment_time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  notes?: string;
  total_price?: number;
  payment_method?: string;
  payment_status?: string;
  payment_link?: string;
  payment_id?: string;
  created_at: string;
  updated_at: string;
  service?: {
    name: string;
    description?: string;
    price: number;
  };
}

export interface AvailabilitySlot {
  id: string;
  professional_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  is_active: boolean;
}

export const useAppointments = () => {
  const { professional } = useProfessional();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('🔄 useAppointments - Professional mudou:', professional?.id);
    if (professional?.id) {
      fetchAppointments();
      fetchAvailabilitySlots();
    } else {
      setIsLoading(false);
    }
  }, [professional?.id]);

  const fetchAppointments = async () => {
    try {
      if (!professional?.id) {
        console.log('❌ fetchAppointments - Sem professional.id');
        return;
      }

      console.log('📅 Buscando agendamentos para professional_id:', professional.id);

      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          service:services(name, description, price)
        `)
        .eq('professional_id', professional.id)
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true });

      if (error) {
        console.error('❌ Erro ao buscar agendamentos:', error);
        throw error;
      }
      
      console.log('✅ Agendamentos encontrados:', data);
      
      // Garantir que o status está no formato correto
      const formattedData = (data || []).map(appointment => ({
        ...appointment,
        status: appointment.status as 'pending' | 'confirmed' | 'cancelled' | 'completed'
      }));
      
      setAppointments(formattedData);
      setError(null);
    } catch (err: any) {
      console.error('❌ Erro ao buscar agendamentos:', err);
      setError(err.message);
      setAppointments([]);
    }
  };

  const fetchAvailabilitySlots = async () => {
    try {
      if (!professional?.id) return;

      console.log('⏰ Buscando horários disponíveis para professional_id:', professional.id);

      const { data, error } = await supabase
        .from('availability_slots')
        .select('*')
        .eq('professional_id', professional.id)
        .eq('is_active', true)
        .order('day_of_week')
        .order('start_time');

      if (error) throw error;
      
      console.log('✅ Horários disponíveis encontrados:', data);
      setAvailabilitySlots(data || []);
    } catch (err: any) {
      console.error('❌ Erro ao buscar horários disponíveis:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const createAvailabilitySlot = async (slot: Omit<AvailabilitySlot, 'id' | 'professional_id'>) => {
    try {
      if (!professional?.id) return;

      const { data, error } = await supabase
        .from('availability_slots')
        .insert([{
          ...slot,
          professional_id: professional.id
        }])
        .select()
        .single();

      if (error) throw error;

      setAvailabilitySlots([...availabilitySlots, data]);
      toast({
        title: 'Sucesso',
        description: 'Horário disponível criado com sucesso!'
      });
      return data;
    } catch (err: any) {
      console.error('Erro ao criar horário disponível:', err);
      toast({
        title: 'Erro',
        description: 'Não foi possível criar o horário disponível.',
        variant: 'destructive'
      });
      throw err;
    }
  };

  const createAppointment = async (appointmentData: Omit<Appointment, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      // Verificar se o profissional pode criar agendamentos
      if (professional?.user_id) {
        const canCreate = await checkCanCreateAppointment(professional.user_id);
        if (!canCreate) {
          return { 
            success: false, 
            error: { 
              message: 'Não é possível criar agendamentos. Serviços bloqueados por atraso no pagamento.' 
            } 
          };
        }
      }
      
      const { data, error } = await supabase
        .from('appointments')
        .insert([appointmentData])
        .select(`
          *,
          service:services(name, description, price)
        `)
        .single();

      if (error) throw error;

      const newAppointment = {
        ...data,
        status: data.status as 'pending' | 'confirmed' | 'cancelled' | 'completed'
      };

      setAppointments([...appointments, newAppointment]);
      
      toast({
        title: 'Sucesso',
        description: 'Agendamento criado com sucesso!'
      });
      
      return { success: true, data: newAppointment };
    } catch (err: any) {
      console.error('Erro ao criar agendamento:', err);
      toast({
        title: 'Erro',
        description: 'Não foi possível criar o agendamento.',
        variant: 'destructive'
      });
      return { success: false, error: err };
    }
  };

  const updateAppointmentStatus = async (appointmentId: string, status: Appointment['status']) => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .update({ status })
        .eq('id', appointmentId)
        .select()
        .single();

      if (error) throw error;

      setAppointments(appointments.map(apt => 
        apt.id === appointmentId ? { ...apt, status } : apt
      ));

      toast({
        title: 'Sucesso',
        description: 'Status do agendamento atualizado!'
      });
      return data;
    } catch (err: any) {
      console.error('Erro ao atualizar agendamento:', err);
      toast({
        title: 'Erro',
        description: 'Não foi possível atualizar o agendamento.',
        variant: 'destructive'
      });
      throw err;
    }
  };

  const rescheduleAppointment = async (appointmentId: string, newDate: string, newTime: string) => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .update({ appointment_date: newDate, appointment_time: newTime, status: 'confirmed' })
        .eq('id', appointmentId)
        .select()
        .single();

      if (error) throw error;

      setAppointments(appointments.map(apt =>
        apt.id === appointmentId
          ? { ...apt, appointment_date: newDate, appointment_time: newTime, status: 'confirmed' as const }
          : apt
      ));

      toast({ title: 'Reagendado!', description: 'Agendamento atualizado com sucesso.' });
      return data;
    } catch (err: any) {
      console.error('Erro ao reagendar:', err);
      toast({ title: 'Erro', description: 'Não foi possível reagendar.', variant: 'destructive' });
      throw err;
    }
  };

  const deleteAvailabilitySlot = async (slotId: string) => {
    try {
      const { error } = await supabase
        .from('availability_slots')
        .delete()
        .eq('id', slotId);

      if (error) throw error;

      setAvailabilitySlots(availabilitySlots.filter(slot => slot.id !== slotId));
      toast({
        title: 'Sucesso',
        description: 'Horário removido com sucesso!'
      });
    } catch (err: any) {
      console.error('Erro ao remover horário:', err);
      toast({
        title: 'Erro',
        description: 'Não foi possível remover o horário.',
        variant: 'destructive'
      });
      throw err;
    }
  };

  // Função para recarregar dados quando necessário
  const refreshData = async () => {
    if (professional?.id) {
      setIsLoading(true);
      await Promise.all([fetchAppointments(), fetchAvailabilitySlots()]);
      setIsLoading(false);
    }
  };

  return {
    appointments,
    availabilitySlots,
    isLoading,
    error,
    createAppointment,
    createAvailabilitySlot,
    updateAppointmentStatus,
    rescheduleAppointment,
    deleteAvailabilitySlot,
    refetchAppointments: fetchAppointments,
    refetchAvailabilitySlots: fetchAvailabilitySlots,
    refreshData
  };
};
