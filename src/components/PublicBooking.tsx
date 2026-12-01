import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, Phone, CheckCircle, Clock, X, AlertCircle, CheckCircle2, ChevronRight, Calendar as CalendarIcon, User, ClipboardList, CreditCard } from 'lucide-react';
import { supabasePublic } from '@/integrations/supabase/publicClient';
import { getProfessionalBySlug, getServicesByProfessionalId, getTeamByOwnerUserId, getServicesByProfessionalIdViaJoin } from '@/utils/supabaseHelpers';
import { toast } from '@/hooks/use-toast';
import { useWhatsAppIntegration } from '@/hooks/useWhatsAppIntegration';
import NewPaymentOption from '@/components/NewPaymentOption';
import ProfessionalNotFound from '@/components/public/ProfessionalNotFound';
import WhatsAppStatus from '@/components/WhatsAppStatus';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// ─── Types ───────────────────────────────────────────────────────────────────
interface TimeSlot { time: string; status: 'available' | 'reserved' | 'booked'; }
type Step = 1 | 2 | 3 | 4 | 5;

// ─── Helpers ─────────────────────────────────────────────────────────────────
const timeToMinutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const minutesToTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function applyPhoneMask(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 10) return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
}

function formatPrice(p: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p);
}

function formatDuration(min: number) {
  const h = Math.floor(min / 60), m = min % 60;
  if (h && m) return `${h}h ${m}min`;
  if (h) return `${h}h`;
  return `${m}min`;
}

const formatLocalToYYYYMMDD = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// ─── Step Progress Bar ───────────────────────────────────────────────────────
const STEPS = [
  { n: 1 as Step, label: 'Serviço',      icon: ClipboardList },
  { n: 2 as Step, label: 'Profissional', icon: User },
  { n: 3 as Step, label: 'Data & Hora',  icon: CalendarIcon },
  { n: 4 as Step, label: 'Seus dados',   icon: User },
  { n: 5 as Step, label: 'Pagamento',    icon: CreditCard },
];

function StepBar({ current }: { current: Step }) {
  return (
    <div className="bg-white border-b border-border sticky top-0 z-40 shadow-sm">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex">
          {STEPS.map((s, i) => {
            const done = s.n < current;
            const active = s.n === current;
            const Icon = s.icon;
            return (
              <div key={s.n} className="flex-1 flex items-center gap-2 py-3 relative">
                {i < STEPS.length - 1 && (
                  <div className={cn('absolute right-0 top-1/2 -translate-y-1/2 w-1/2 h-0.5 z-0', done ? 'bg-primary' : 'bg-border')} />
                )}
                <div className={cn(
                  'relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all',
                  done ? 'bg-green-500 text-white' : active ? 'bg-primary text-primary-foreground ring-4 ring-primary/20' : 'bg-muted text-muted-foreground'
                )}>
                  {done ? '✓' : <Icon className="w-3.5 h-3.5" />}
                </div>
                <span className={cn('text-xs font-semibold hidden sm:block truncate', active ? 'text-primary' : done ? 'text-green-600' : 'text-muted-foreground')}>
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Time Slot Button ─────────────────────────────────────────────────────────
function TimeSlotButton({ slot, isSelected, onClick }: { slot: TimeSlot; isSelected: boolean; onClick: () => void }) {
  if (slot.status === 'booked') return (
    <div className="flex items-center justify-between py-2 px-3 rounded-lg text-xs font-medium bg-red-50 text-red-400 border border-red-100 cursor-not-allowed line-through">
      <span>{slot.time}</span><X className="w-3 h-3" />
    </div>
  );
  if (slot.status === 'reserved') return (
    <div className="flex items-center justify-between py-2 px-3 rounded-lg text-xs font-medium bg-amber-50 text-amber-500 border border-amber-100 cursor-not-allowed">
      <span>{slot.time}</span><AlertCircle className="w-3 h-3" />
    </div>
  );
  return (
    <button type="button" onClick={onClick} className={cn(
      'flex items-center justify-between py-2 px-3 rounded-lg text-xs font-semibold border transition-all',
      isSelected
        ? 'bg-primary text-primary-foreground border-primary shadow-md scale-105'
        : 'bg-white text-foreground border-border hover:border-primary hover:text-primary hover:bg-primary/5'
    )}>
      <span>{slot.time}</span>
      {isSelected ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3 opacity-40" />}
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
const PublicBooking = () => {
  const { slug } = useParams<{ slug: string }>();
  const { sendConfirmation: sendWhatsAppConfirmation } = useWhatsAppIntegration();

  const [professional, setProfessional] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [selectedProfessional, setSelectedProfessional] = useState<any>(null);
  const [slotStatus, setSlotStatus] = useState<TimeSlot[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [professionalNotFound, setProfessionalNotFound] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [currentBookingId, setCurrentBookingId] = useState<string | null>(null);
  const [confirmationData, setConfirmationData] = useState<{
    serviceName: string; servicePrice: number; date: string; time: string;
    paymentMethod: 'online' | 'cash' | 'pix' | 'pending_card' | null;
    paymentLink?: string; confirmationCode?: string;
  } | null>(null);

  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState({
    clientName: '', clientPhone: '', clientEmail: '',
    selectedDate: null as Date | null, selectedTime: '',
    selectedServiceId: '', notes: ''
  });

  useEffect(() => { if (slug) fetchProfessionalData(); }, [slug]);

  useEffect(() => {
    const activeProfId = selectedProfessional?.id || professional?.id;
    if (form.selectedDate && activeProfId) fetchAvailableSlots();
  }, [form.selectedDate, professional?.id, selectedProfessional?.id]);

  // ── Data fetching ──────────────────────────────────────────────────────────
  const fetchProfessionalData = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await getProfessionalBySlug(slug!);
      if (error?.code === 'PGRST116' || !data) { setProfessionalNotFound(true); return; }
      if (error) throw error;
      setProfessional(data);

      const ownerUserId = data.user_id;
      if (ownerUserId) {
        const { data: team } = await getTeamByOwnerUserId(ownerUserId);
        const active = (team || []).filter((m: any) => m.is_active !== false);
        setTeamMembers(active);
        if (active.length <= 1) {
          setSelectedProfessional(active[0] || data);
          await loadServices(active[0]?.id || data.id, ownerUserId);
        }
      }
    } catch (e: any) {
      console.error(e);
      if (e?.code === 'PGRST116') setProfessionalNotFound(true);
    } finally {
      setIsLoading(false);
    }
  };

  const loadServices = async (profId: string, ownerUserId?: string) => {
    const { data: via } = await getServicesByProfessionalIdViaJoin(profId);
    if (via && via.length > 0) { setServices(via); return; }
    const { data: direct } = await getServicesByProfessionalId(profId);
    if (direct && direct.length > 0) { setServices(direct); return; }
    if (ownerUserId) {
      const { data: owner } = await supabasePublic
        .from('services').select('*').eq('owner_user_id', ownerUserId).eq('is_active', true).order('created_at');
      setServices(owner || []);
    }
  };

  const generateSlotsFromAvailability = (slots: any[], date: Date) => {
    const dow = date.getDay();
    const forDay = slots.filter(s => s.day_of_week === dow);
    if (!forDay.length) return [];
    const all: string[] = [];
    forDay.forEach(s => {
      const start = timeToMinutes(s.start_time), end = timeToMinutes(s.end_time), dur = s.duration_minutes || 30;
      for (let m = start; m < end; m += dur) { const t = minutesToTime(m); if (!all.includes(t)) all.push(t); }
    });
    return all.sort();
  };

  const getBlockedByDuration = (time: string, dur: number, all: string[]) => {
    const start = timeToMinutes(time), end = start + dur;
    return all.filter(s => { const m = timeToMinutes(s); return m >= start && m < end; });
  };

  const fetchAvailableSlots = async () => {
    if (!professional?.id || !form.selectedDate) return;
    const activeProfId = selectedProfessional?.id || professional.id;
    const date = formatLocalToYYYYMMDD(form.selectedDate);
    try {
      const [{ data: avail }, { data: blocked }, { data: appts }] = await Promise.all([
        supabasePublic.from('availability_slots').select('*').eq('professional_id', activeProfId).eq('is_active', true).order('day_of_week').order('start_time'),
        supabasePublic.from('blocked_times').select('*').eq('professional_id', activeProfId).eq('block_date', date),
        supabasePublic.from('appointments').select('appointment_time,status,payment_method,service:services(duration)').eq('professional_id', activeProfId).eq('appointment_date', date).in('status', ['confirmed', 'pending']),
      ]);

      if (blocked?.find(b => b.is_full_day)) { setAvailableSlots([]); setSlotStatus([]); return; }

      let slots = avail?.length
        ? generateSlotsFromAvailability(avail, form.selectedDate!)
        : ['08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30','14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30'];

      const blockedSet = new Set<string>();
      blocked?.filter(b => !b.is_full_day).forEach(b => {
        const bs = timeToMinutes(b.start_time.slice(0,5)), be = timeToMinutes(b.end_time.slice(0,5));
        slots.forEach(s => { const m = timeToMinutes(s); if (m >= bs && m < be) blockedSet.add(s); });
      });
      appts?.forEach(a => {
        const ok = a.status === 'confirmed' || (a.status === 'pending' && a.payment_method === 'cash');
        if (!ok) return;
        getBlockedByDuration(a.appointment_time, a.service?.duration || 60, slots).forEach(s => blockedSet.add(s));
      });

      const now = new Date();
      if (form.selectedDate!.toDateString() === now.toDateString()) {
        const min = now.getHours() * 60 + now.getMinutes() + 60;
        slots = slots.filter(s => timeToMinutes(s) >= min);
      }

      const selectedSvc = services.find(svc => svc.id === form.selectedServiceId);
      const newSvcDuration = selectedSvc?.duration || 30;

      const withStatus: TimeSlot[] = slots.map(s => {
        // Verifica se o slot está bloqueado diretamente
        if (blockedSet.has(s)) {
          const a = appts?.find(x => x.appointment_time === s && (x.status === 'confirmed' || (x.status === 'pending' && x.payment_method === 'cash')));
          return { time: s, status: a?.status === 'pending' ? 'reserved' : 'booked' };
        }
        
        // Verifica se a duração do novo serviço cabe sem sobrepor slots bloqueados ou estourar a agenda
        const startMins = timeToMinutes(s);
        const endMins = startMins + newSvcDuration;
        
        // Todos os slots que este serviço vai ocupar
        const requiredSlots = slots.filter(slot => {
          const m = timeToMinutes(slot);
          return m >= startMins && m < endMins;
        });

        // Verifica se algum slot necessário está bloqueado
        const overlaps = requiredSlots.some(rs => blockedSet.has(rs));
        
        // Verifica se a duração estrapola o limite do horário de disponibilidade do profissional
        // 'avail' possui 'start_time' e 'end_time'
        const dow = form.selectedDate!.getDay();
        const fitsInAvailability = avail?.some(a => {
          if (a.day_of_week !== dow) return false;
          const aStart = timeToMinutes(a.start_time);
          const aEnd = timeToMinutes(a.end_time);
          return startMins >= aStart && endMins <= aEnd;
        });

        // Se o fitsInAvailability for undefined (usando fallback de slots padrão), a gente apenas confia no overlaps.
        // O fallback padrão vai de 08:00 até 18:00.
        const fallbackEnd = 18 * 60; // 18:00
        const isWithinLimits = avail?.length 
          ? fitsInAvailability 
          : (endMins <= fallbackEnd);

        if (overlaps || !isWithinLimits) {
          return { time: s, status: 'booked' }; // Marca como ocupado pois não cabe a duração
        }
        
        return { time: s, status: 'available' };
      });

      setAvailableSlots(withStatus.map(s => s.time));
      setSlotStatus(withStatus);
    } catch (e) { setAvailableSlots([]); setSlotStatus([]); }
  };

  // ── Submit / Payment handlers ──────────────────────────────────────────────
  const checkPlanLimits = async (userId: string) => {
    const { data, error } = await supabasePublic.rpc('can_create_appointment', { p_user_id: userId });
    if (error || !data) { toast({ title: 'Limite atingido', description: 'Limite de agendamentos atingido.', variant: 'destructive' }); return false; }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!form.selectedDate || !form.selectedTime || !form.selectedServiceId) {
        toast({ title: 'Dados incompletos', description: 'Preencha todos os campos obrigatórios.', variant: 'destructive' }); 
        return;
      }
      try {
        setIsSubmitting(true);
        if (!await checkPlanLimits(professional.user_id)) return;
        setStep(5);
      } finally {
        setIsSubmitting(false);
      }
    }

  const createAppointment = async (overrides?: {
    status?: string;
    payment_method?: string;
    payment_status?: string;
  }) => {
    try {
      const formattedDate = formatLocalToYYYYMMDD(form.selectedDate!);
      const [year, month, day] = formattedDate.split('-');
      const displayDate = `${day}/${month}/${year}`;
      
      const selectedService = services.find(s => s.id === form.selectedServiceId);
      if (!selectedService) throw new Error('Serviço não encontrado');
      const activeProfId = selectedProfessional?.id || professional.id;
      
      const { data: booking, error: bookingError } = await supabasePublic
        .from('appointments').insert([{
          professional_id: activeProfId, service_id: form.selectedServiceId,
          client_name: form.clientName, client_phone: form.clientPhone, client_email: form.clientEmail,
          appointment_date: formattedDate, appointment_time: form.selectedTime,
          notes: form.notes, 
          status: overrides?.status || 'pending',
          payment_method: overrides?.payment_method || 'cash',
          payment_status: overrides?.payment_status || 'pending',
          total_price: selectedService.price || 0, 
          confirmation_code: null
        }]).select().single();
      if (bookingError) throw bookingError;

      let code = booking.confirmation_code;
      if (!code) {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        code = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        await supabasePublic.from('appointments').update({ confirmation_code: code }).eq('id', booking.id);
      }
      await supabasePublic.rpc('increment_appointment_count', { p_user_id: professional.user_id }).catch(() => {});

      setConfirmationData({ serviceName: selectedService.name, servicePrice: selectedService.price || 0, date: displayDate, time: form.selectedTime, paymentMethod: null, confirmationCode: code });
      setCurrentBookingId(booking.id);
      return { id: booking.id, confirmationCode: code };
    } catch (e) {
      console.error(e);
      toast({ title: 'Erro ao agendar', description: 'Não foi possível criar seu agendamento.', variant: 'destructive' });
      return null;
    }
  };

  const handlePaymentGenerated = async (paymentData: any) => {
    const { paymentLink, paymentMethod, paymentId } = paymentData;
    
    console.log('🔍 handlePaymentGenerated:', { paymentMethod, paymentId });
    
    // Para PIX, NÃO criar appointment ainda (será criado no handlePaymentConfirmed)
    if (paymentMethod === 'pix') {
      console.log('✅ PIX gerado, aguardando confirmação de pagamento...');
      // Apenas armazenar o paymentId para vincular depois
      setCurrentBookingId(null); // Garantir que não há booking ainda
      return;
    }
    
    // Para outros métodos (cartão), criar appointment normalmente
    let bookingId = currentBookingId;
    if (!bookingId) {
      console.log('✅ Criando appointment para pagamento via cartão');
      const result = await createAppointment({
        status: 'pending',
        payment_method: 'credit_card',
        payment_status: 'pending'
      });
      if (!result) return;
      bookingId = result.id;
    }
    
    // Atualizar appointment com link de pagamento
    await supabasePublic.from('appointments').update({ 
      payment_link: paymentLink, 
      payment_method: paymentMethod || 'credit_card' 
    }).eq('id', bookingId);
    
    // Vincular payment ao appointment
    if (paymentId) {
      console.log('✅ Vinculando payment ao appointment:', { paymentId, bookingId });
      await supabasePublic.from('payments').update({ booking_id: bookingId }).eq('id', paymentId);
    }
    
    const svc = services.find(s => s.id === form.selectedServiceId);
    if (paymentMethod !== 'pix') {
      if (paymentLink) {
        console.log('🔗 Abrindo link de pagamento:', paymentLink);
        window.open(paymentLink, '_blank');
      }
      setConfirmationData({ 
        serviceName: svc?.name || '', 
        servicePrice: svc?.price || 0, 
        date: form.selectedDate ? formatLocalToYYYYMMDD(form.selectedDate).split('-').reverse().join('/') : '', 
        time: form.selectedTime, 
        paymentMethod: 'pending_card', 
        paymentLink 
      });
      setBookingSuccess(true);
      
      // Polling para verificar se pagamento foi confirmado
      if (bookingId) {
        const id = bookingId; 
        let attempts = 0; 
        let confirmed = false;
        
        const confirm = () => { 
          if (confirmed) return; 
          confirmed = true; 
          console.log('✅ Pagamento via cartão confirmado!');
          setConfirmationData(p => p ? { ...p, paymentMethod: 'online' } : p); 
        };
        
        // Listener para mensagem do Mercado Pago
        const handler = (e: MessageEvent) => { 
          if (e.data?.type === 'PAYMENT_CONFIRMED') { 
            clearInterval(iv); 
            window.removeEventListener('message', handler); 
            confirm(); 
          } 
        };
        window.addEventListener('message', handler);
        
        // Polling no banco de dados
        const iv = setInterval(async () => {
          attempts++;
          console.log(`🔍 Polling tentativa ${attempts}/60 - Verificando status do appointment`);
          const { data } = await supabasePublic.from('appointments').select('status').eq('id', id).single().catch(() => ({ data: null }));
          if (data?.status === 'confirmed') { 
            clearInterval(iv); 
            window.removeEventListener('message', handler); 
            confirm(); 
          }
          if (attempts >= 60) { 
            console.log('⏱️ Polling timeout - 5 minutos sem confirmação');
            clearInterval(iv); 
            window.removeEventListener('message', handler); 
          }
        }, 5000);
      }
    }
  };

  const handlePaymentConfirmed = async (paymentId?: string) => {
      console.log('🔍 handlePaymentConfirmed: Iniciando...', { currentBookingId, paymentId });
      
      let bookingId = currentBookingId;
      let confirmationCode = '';

      if (!bookingId) {
        console.log('✅ Criando appointment com status=confirmed, payment_method=pix');
        const result = await createAppointment({
          status: 'confirmed',
          payment_method: 'pix',
          payment_status: 'paid'
        });
        if (!result) return;
        bookingId = result.id;
        confirmationCode = result.confirmationCode;
        
        // VINCULAR payment ao appointment
        if (paymentId) {
          console.log('✅ Vinculando payment ao appointment:', { paymentId, bookingId });
          await supabasePublic
            .from('payments')
            .update({ booking_id: bookingId })
            .eq('id', paymentId);
        }
      } else {
        // Se já existe booking, buscar o confirmation_code
        const { data } = await supabasePublic.from('appointments').select('confirmation_code').eq('id', bookingId).single();
        confirmationCode = data?.confirmation_code || '';
      }

      const svc = services.find(s => s.id === form.selectedServiceId);
      setConfirmationData(p => p ? { ...p, paymentMethod: 'pix', confirmationCode } : { 
        serviceName: svc?.name || '', 
        servicePrice: svc?.price || 0, 
        date: form.selectedDate ? formatLocalToYYYYMMDD(form.selectedDate).split('-').reverse().join('/') : '', 
        time: form.selectedTime, 
        paymentMethod: 'pix',
        confirmationCode 
      });
      setBookingSuccess(true);

      console.log('📱 Enviando webhook WhatsApp para:', form.clientPhone);
      try {
        const n8nUrl = import.meta.env.VITE_N8N_URL || 'https://n8n.ab7digital.com.br';
        const n8nApiKey = import.meta.env.VITE_N8N_API_KEY || 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';
        await fetch(`${n8nUrl}/webhook/whatsapp/confirmation`, { 
          method: 'POST', 
          headers: { 
            'Content-Type': 'application/json', 
            'apikey': n8nApiKey 
          }, 
          body: JSON.stringify({ 
            appointment_id: bookingId, 
            client_phone: form.clientPhone, 
            client_name: form.clientName, 
            appointment_date: form.selectedDate ? formatLocalToYYYYMMDD(form.selectedDate) : '', 
            appointment_time: form.selectedTime, 
            professional_id: professional?.id, 
            service_id: form.selectedServiceId, 
            number: form.clientPhone 
          }) 
        });
        console.log('✅ Webhook WhatsApp enviado com sucesso');
      } catch (e) { 
        console.error('❌ Erro ao enviar webhook WhatsApp:', e); 
      }
    }

  const handleSkipPayment = async () => {
      console.log('🔍 handleSkipPayment: Iniciando...');
      
      try {
        setIsSubmitting(true);
        
        // Criar appointment diretamente com status confirmed e payment_method cash
        const formattedDate = formatLocalToYYYYMMDD(form.selectedDate!);
        const selectedService = services.find(s => s.id === form.selectedServiceId);
        if (!selectedService) throw new Error('Serviço não encontrado');
        const activeProfId = selectedProfessional?.id || professional.id;
        
        console.log('Criando appointment com status confirmed...');
        const { data: booking, error: bookingError } = await supabasePublic
          .from('appointments').insert([{
            professional_id: activeProfId, 
            service_id: form.selectedServiceId,
            client_name: form.clientName, 
            client_phone: form.clientPhone, 
            client_email: form.clientEmail,
            appointment_date: formattedDate, 
            appointment_time: form.selectedTime,
            notes: form.notes, 
            status: 'confirmed',  // CONFIRMED desde o início
            payment_method: 'cash',  // CASH desde o início
            payment_status: 'pending',
            total_price: selectedService.price || 0
          }]).select().single();
          
        if (bookingError) {
          console.error('❌ Erro ao criar appointment:', bookingError);
          throw bookingError;
        }
        
        console.log('✅ Appointment criado:', booking.id);
        console.log('📋 Booking data:', booking);

        // Gerar confirmation code se não existir
        let code = booking.confirmation_code;
        console.log('🔍 Confirmation code do booking:', code);
        
        if (!code) {
          console.log('⚠️  Código não existe, gerando...');
          const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
          code = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
          const { error: updateError } = await supabasePublic.from('appointments').update({ confirmation_code: code }).eq('id', booking.id);
          if (updateError) {
            console.error('❌ Erro ao atualizar código:', updateError);
          } else {
            console.log('✅ Código de confirmação gerado:', code);
          }
        } else {
          console.log('✅ Código já existe:', code);
        }
        
        console.log('🔍 Incrementando contador...');
        // Incrementar contador com timeout
        const incrementPromise = supabasePublic.rpc('increment_appointment_count', { p_user_id: professional.user_id });
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 3000)
        );
        
        try {
          await Promise.race([incrementPromise, timeoutPromise]);
          console.log('✅ Contador incrementado');
        } catch (e) {
          console.error('⚠️  Erro ao incrementar contador (continuando):', e);
        }

        // Enviar webhook de confirmação
        console.log('🔍 Enviando webhook N8N...');
        const n8nUrl = import.meta.env.VITE_N8N_URL || 'https://n8n.ab7digital.com.br';
        const n8nApiKey = import.meta.env.VITE_N8N_API_KEY || 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

        fetch(`${n8nUrl}/webhook/whatsapp/confirmation`, { 
          method: 'POST', 
          headers: { 
            'Content-Type': 'application/json', 
            'apikey': n8nApiKey 
          }, 
          body: JSON.stringify({ 
            appointment_id: booking.id, 
            client_phone: form.clientPhone, 
            client_name: form.clientName, 
            appointment_date: formattedDate, 
            appointment_time: form.selectedTime, 
            professional_id: activeProfId, 
            service_id: form.selectedServiceId, 
            number: form.clientPhone 
          }) 
        }).catch((e) => console.error('❌ Erro ao enviar webhook:', e));
        console.log('✅ Webhook enviado');

        // Atualizar UI com dados de confirmação
        console.log('🔍 Atualizando UI...');
        setConfirmationData({ 
          serviceName: selectedService.name, 
          servicePrice: selectedService.price || 0, 
          date: formattedDate.split('-').reverse().join('/'), 
          time: form.selectedTime, 
          paymentMethod: 'cash',
          confirmationCode: code
        });
        console.log('✅ ConfirmationData setado');

        setBookingSuccess(true);
        console.log('✅ BookingSuccess setado para true');

        toast({ title: 'Agendamento confirmado!', description: 'Pagamento será feito no local.' });
        console.log('✅ handleSkipPayment concluído com sucesso');

      } catch (error) {
        console.error('❌ Erro em handleSkipPayment:', error);
        toast({ 
          title: 'Erro ao confirmar', 
          description: 'Não foi possível confirmar o agendamento.', 
          variant: 'destructive' 
        });
      } finally {
        setIsSubmitting(false);
      }
    }

  const handleSelectProfessional = async (member: any) => {
    setSelectedProfessional(member);
    setIsLoading(true);
    await loadServices(member.id, professional?.user_id);
    setIsLoading(false);
    setStep(1);
  };

  const handleClose = () => {
    if (window.opener) { window.close(); return; }
    setBookingSuccess(false); setConfirmationData(null);
    setForm({ clientName: '', clientPhone: '', clientEmail: '', selectedDate: null, selectedTime: '', selectedServiceId: '', notes: '' });
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Derived state ──────────────────────────────────────────────────────────
  const selectedService = services.find(s => s.id === form.selectedServiceId);
  const activeProfessional = selectedProfessional || professional;
  const hasMultiPro = teamMembers.length > 1;

  // ── Loading / Not found ────────────────────────────────────────────────────
  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
        <p className="mt-4 text-muted-foreground">Carregando...</p>
      </div>
    </div>
  );

  if (!slug || !professional || professionalNotFound) return <ProfessionalNotFound slug={slug} />;

  // ── Success screen (inline) ───────────────────────────────────────────────
  if (bookingSuccess) {
    const isPending = confirmationData?.paymentMethod === 'pending_card';
    const payLabel: Record<string, string> = { cash: 'No local', pix: 'PIX', online: 'Cartão', pending_card: 'Aguardando pagamento' };
    return (
      <div className="min-h-screen bg-muted/30">
        {/* Hero */}
        <div className="bg-primary text-primary-foreground py-8 px-4 relative overflow-hidden">
          <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />
          <div className="max-w-5xl mx-auto relative z-10">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
              <Avatar className="h-16 w-16 border-2 border-white/30 flex-shrink-0">
                <AvatarImage src={activeProfessional?.avatar_url || activeProfessional?.photo_url} />
                <AvatarFallback className="bg-white/20 text-white text-xl font-bold">
                  {(activeProfessional?.display_name || activeProfessional?.name || 'P').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="text-center sm:text-left">
                <h1 className="text-2xl sm:text-3xl font-bold">{professional.name}</h1>
                <p className="text-primary-foreground/70 text-sm mt-1">Agendamento concluído</p>
              </div>
            </div>
          </div>
        </div>

        {/* Success content */}
        <div className="max-w-md mx-auto px-4 py-8">
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className={cn('p-8 text-center', isPending ? 'bg-amber-500' : 'bg-green-600')}>
              <CheckCircle className="w-16 h-16 text-white mx-auto mb-3" />
              <h2 className="text-2xl font-bold text-white">
                {isPending ? 'Aguardando Pagamento' : 'Agendamento Confirmado!'}
              </h2>
              <p className="text-white/80 mt-1 text-sm">
                {isPending ? 'Conclua o pagamento para confirmar.' : 'Seu horário foi reservado com sucesso.'}
              </p>
            </div>
            <div className="p-6 space-y-4">
              {confirmationData?.confirmationCode && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                  <p className="text-xs text-green-600 mb-1">Código de Confirmação</p>
                  <p className="text-2xl font-mono font-bold tracking-widest text-green-800">
                    {confirmationData.confirmationCode}
                  </p>
                </div>
              )}
              {confirmationData && (
                <div className="bg-muted/50 rounded-xl p-4 space-y-2 text-sm">
                  {[
                    ['Serviço', confirmationData.serviceName],
                    ['Data', confirmationData.date],
                    ['Horário', confirmationData.time],
                    confirmationData.servicePrice > 0 ? ['Valor', formatPrice(confirmationData.servicePrice)] : null,
                    confirmationData.paymentMethod ? ['Pagamento', payLabel[confirmationData.paymentMethod] || confirmationData.paymentMethod] : null,
                  ].filter(Boolean).map((row) => {
                    const [k, v] = row as [string, string];
                    return (
                      <div key={k} className="flex justify-between">
                        <span className="text-muted-foreground">{k}</span>
                        <span className="font-medium">{v}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              {isPending && confirmationData?.paymentLink && (
                <Button onClick={() => window.open(confirmationData.paymentLink, '_blank')} className="w-full bg-amber-500 hover:bg-amber-600">
                  Abrir Link de Pagamento
                </Button>
              )}
              <Button onClick={handleClose} className="w-full">Concluir</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-muted/30">

      {/* Hero */}
      <div className="bg-primary text-primary-foreground py-8 px-4 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <Avatar className="h-16 w-16 border-2 border-white/30 flex-shrink-0">
              <AvatarImage src={activeProfessional?.avatar_url || activeProfessional?.photo_url} />
              <AvatarFallback className="bg-white/20 text-white text-xl font-bold">
                {(activeProfessional?.display_name || activeProfessional?.name || 'P').charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="text-center sm:text-left">
              <h1 className="text-2xl sm:text-3xl font-bold">{professional.name}</h1>
              {activeProfessional && hasMultiPro && selectedProfessional && (
                <p className="text-primary-foreground/70 text-sm mt-0.5">
                  Profissional: <strong className="text-primary-foreground">{activeProfessional.display_name || activeProfessional.name}</strong>
                  <button onClick={() => { setSelectedProfessional(null); setServices([]); setStep(1); }} className="ml-2 text-xs underline opacity-70 hover:opacity-100">Trocar</button>
                </p>
              )}
              <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
                {professional.address && (
                  <span className="text-xs bg-white/15 rounded-full px-3 py-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />{professional.address}
                  </span>
                )}
                {services.length > 0 && (
                  <span className="text-xs bg-white/15 rounded-full px-3 py-1">
                    {services.length} serviço{services.length > 1 ? 's' : ''}
                  </span>
                )}
                <span className="text-xs bg-white/15 rounded-full px-3 py-1 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />Confirmação imediata
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step bar */}
      <StepBar current={hasMultiPro && !selectedProfessional ? 2 : step} />

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Main column */}
        <div className="lg:col-span-2 space-y-4">

          {/* Professional selection (multi-pro) */}
          {hasMultiPro && !selectedProfessional && (
            <div className="bg-white rounded-2xl border border-border shadow-sm p-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <User className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Escolha o profissional</p>
                  <p className="text-xs text-muted-foreground">Veja quem está disponível</p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {teamMembers.map(m => (
                  <button key={m.id} onClick={() => handleSelectProfessional(m)}
                    className="border-2 border-border rounded-xl p-4 text-center hover:border-primary hover:bg-primary/5 transition-all">
                    <div className="w-14 h-14 rounded-full mx-auto mb-3 overflow-hidden bg-muted flex items-center justify-center">
                      {m.avatar_url
                        ? <img src={m.avatar_url} alt={m.name} className="w-full h-full object-cover" />
                        : <span className="text-xl font-bold text-primary">{(m.display_name || m.name).charAt(0)}</span>
                      }
                    </div>
                    <p className="text-sm font-semibold text-foreground truncate">{m.display_name || m.name}</p>
                    {m.bio && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{m.bio}</p>}
                    {m.role === 'admin' && <Badge variant="secondary" className="mt-2 text-xs">Principal</Badge>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 1: Services */}
          {(!hasMultiPro || selectedProfessional) && step >= 1 && (
            <div className="bg-white rounded-2xl border border-border shadow-sm p-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <ClipboardList className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Qual serviço você deseja?</p>
                  <p className="text-xs text-muted-foreground">Selecione um serviço para continuar</p>
                </div>
              </div>
              {services.length === 0 ? (
                <p className="text-center text-muted-foreground py-8 text-sm">Nenhum serviço disponível no momento.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {services.map(svc => {
                    const sel = form.selectedServiceId === svc.id;
                    return (
                      <button key={svc.id} type="button"
                        onClick={() => { setForm(f => ({ ...f, selectedServiceId: svc.id })); if (step === 1) setStep(3); }}
                        className={cn('border-2 rounded-xl overflow-hidden text-left transition-all hover:-translate-y-0.5 hover:shadow-md',
                          sel ? 'border-primary bg-primary/5 shadow-md' : 'border-border bg-white hover:border-primary/50')}>
                        {svc.image_url && (
                          <div className="aspect-video w-full overflow-hidden">
                            <img src={svc.image_url} alt={svc.name} className="w-full h-full object-cover" loading="lazy" />
                          </div>
                        )}
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <p className="font-semibold text-sm text-foreground">{svc.name}</p>
                            {sel && <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />}
                          </div>
                          {svc.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{svc.description}</p>}
                          <div className="flex items-center justify-between">
                            <span className="text-xs bg-muted rounded-full px-2 py-1 flex items-center gap-1 text-muted-foreground">
                              <Clock className="w-3 h-3" />{formatDuration(svc.duration)}
                            </span>
                            <span className="text-base font-bold text-primary">{formatPrice(svc.price)}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              {form.selectedServiceId && step === 1 && (
                <div className="mt-4 flex justify-end">
                  <Button onClick={() => setStep(3)} className="gap-2">
                    Próximo: Data & Hora<ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Date & Time */}
          {(!hasMultiPro || selectedProfessional) && step >= 3 && step < 5 && (
            <div className="bg-white rounded-2xl border border-border shadow-sm p-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <CalendarIcon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Escolha a data e horário</p>
                  <p className="text-xs text-muted-foreground">{activeProfessional?.display_name || activeProfessional?.name}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Calendar
                    mode="single"
                    selected={form.selectedDate ?? undefined}
                    onSelect={d => setForm(f => ({ ...f, selectedDate: d ?? null, selectedTime: '' }))}
                    disabled={d => d < new Date(new Date().setHours(0,0,0,0))}
                    className="rounded-xl border border-border w-full"
                    classNames={{
                      day_selected: 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
                      day_today: 'bg-muted font-bold',
                    }}
                  />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-3">
                    {form.selectedDate
                      ? form.selectedDate.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })
                      : 'Selecione uma data'}
                  </p>
                  {slotStatus.length > 0 ? (
                    <>
                      {['Manhã', 'Tarde', 'Noite'].map((period, pi) => {
                        const ranges = [[0, 720], [720, 1020], [1020, 1440]];
                        const [start, end] = ranges[pi];
                        const periodSlots = slotStatus.filter(s => { const m = timeToMinutes(s.time); return m >= start && m < end; });
                        if (!periodSlots.length) return null;
                        return (
                          <div key={period} className="mb-4">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                              {['☀️', '🌤️', '🌙'][pi]} {period}
                            </p>
                            <div className="grid grid-cols-3 gap-2">
                              {periodSlots.map(slot => (
                                <TimeSlotButton
                                  key={slot.time}
                                  slot={slot}
                                  isSelected={form.selectedTime === slot.time}
                                  onClick={() => {
                                    if (slot.status === 'available') {
                                      setForm(f => ({ ...f, selectedTime: slot.time }));
                                      if (step === 3) setStep(4);
                                    }
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  ) : form.selectedDate ? (
                    <p className="text-sm text-muted-foreground text-center py-6">Nenhum horário disponível nesta data.</p>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-6">Selecione uma data para ver os horários.</p>
                  )}
                </div>
              </div>
              <div className="flex justify-between mt-4">
                <Button variant="outline" onClick={() => setStep(1)}>← Voltar</Button>
                {form.selectedTime && step === 3 && (
                  <Button onClick={() => setStep(4)} className="gap-2">
                    Próximo: Seus dados<ChevronRight className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Step 4: Client data */}
          {(!hasMultiPro || selectedProfessional) && step === 4 && (
            <div className="bg-white rounded-2xl border border-border shadow-sm p-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <User className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Seus dados</p>
                  <p className="text-xs text-muted-foreground">Para confirmar o agendamento</p>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="clientName" className="text-sm">Nome completo *</Label>
                    <Input id="clientName" value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))} placeholder="Seu nome completo" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="clientPhone" className="text-sm">WhatsApp *</Label>
                    <Input id="clientPhone" value={form.clientPhone} onChange={e => setForm(f => ({ ...f, clientPhone: applyPhoneMask(e.target.value) }))} placeholder="(11) 99999-9999" inputMode="numeric" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="clientEmail" className="text-sm">E-mail</Label>
                    <Input id="clientEmail" type="email" value={form.clientEmail} onChange={e => setForm(f => ({ ...f, clientEmail: e.target.value }))} placeholder="seu@email.com" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="notes" className="text-sm">Observações</Label>
                    <Input id="notes" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Alguma preferência?" />
                  </div>
                </div>
                {professional && <WhatsAppStatus professionalId={professional.id} showDetails={false} className="flex justify-center" />}
                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" onClick={() => setStep(3)}>← Voltar</Button>
                  <Button type="submit" disabled={isSubmitting} className="flex-1 h-11 text-base font-semibold gap-2">
                    {isSubmitting ? 'Processando...' : 'Próximo: Pagamento'}<ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* Step 5: Payment */}
          {step === 5 && (
            <div className="bg-white rounded-2xl border border-border shadow-sm p-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <CreditCard className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Pagamento</p>
                  <p className="text-xs text-muted-foreground">Escolha como deseja pagar</p>
                </div>
              </div>
              <NewPaymentOption
                amount={selectedService?.price || 0}
                description={`${selectedService?.name} - ${professional?.name}`}
                clientName={form.clientName}
                clientEmail={form.clientEmail}
                clientPhone={form.clientPhone}
                appointmentId={currentBookingId || undefined}
                professionalId={professional?.id}
                onPaymentGenerated={handlePaymentGenerated}
                onPaymentConfirmed={handlePaymentConfirmed}
                onSkipPayment={handleSkipPayment}
              />
            </div>
          )}

        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-20 space-y-4">
            <div className="bg-white rounded-2xl border border-border shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="font-semibold text-foreground">Resumo</p>
                {step > 1 && step < 5 && <button onClick={() => setStep(1)} className="text-xs text-primary underline">Editar</button>}
              </div>
              {!form.selectedServiceId ? (
                <div className="text-center py-6">
                  <div className="text-3xl mb-2">📋</div>
                  <p className="text-sm text-muted-foreground">Seu resumo aparecerá conforme você avança</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedService && (
                    <div className="flex gap-3 py-3 border-b border-border">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <ClipboardList className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{selectedService.name}</p>
                        <p className="text-xs text-muted-foreground">{formatDuration(selectedService.duration)} · {formatPrice(selectedService.price)}</p>
                      </div>
                    </div>
                  )}
                  {activeProfessional && (
                    <div className="flex gap-3 py-3 border-b border-border">
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
                        {activeProfessional.avatar_url
                          ? <img src={activeProfessional.avatar_url} alt="" className="w-full h-full object-cover" />
                          : <span className="text-sm font-bold text-primary">{(activeProfessional.display_name || activeProfessional.name).charAt(0)}</span>
                        }
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{activeProfessional.display_name || activeProfessional.name}</p>
                        <p className="text-xs text-muted-foreground">{activeProfessional.role === 'admin' ? 'Principal' : 'Profissional'}</p>
                      </div>
                    </div>
                  )}
                  {form.selectedDate && (
                    <div className="flex gap-3 py-3 border-b border-border">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <CalendarIcon className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{form.selectedDate.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'long' })}</p>
                        <p className="text-xs text-muted-foreground">{form.selectedTime || 'Horário não selecionado'}</p>
                      </div>
                    </div>
                  )}
                  {selectedService && (
                    <div className="pt-2 space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Serviço</span>
                        <span>{formatPrice(selectedService.price)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Taxa</span>
                        <span className="text-green-600">Grátis</span>
                      </div>
                      <div className="flex justify-between font-bold text-base pt-2 border-t border-border">
                        <span>Total</span>
                        <span className="text-primary">{formatPrice(selectedService.price)}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="bg-muted/50 rounded-2xl border border-border p-4">
              <p className="text-sm font-semibold text-foreground mb-2">Informações</p>
              {professional.address && (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1.5">
                  <MapPin className="w-3 h-3 flex-shrink-0" />{professional.address}
                </p>
              )}
              {professional.phone && (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Phone className="w-3 h-3 flex-shrink-0" />{professional.phone}
                </p>
              )}
              {professional.bio && (
                <p className="text-xs text-muted-foreground mt-2 leading-relaxed border-t border-border pt-2">{professional.bio}</p>
              )}
            </div>

            <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
              🔒 Dados protegidos pela LGPD
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PublicBooking;
