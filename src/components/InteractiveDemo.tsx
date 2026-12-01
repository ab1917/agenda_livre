import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Calendar, Clock, User, MessageCircle,
  Check, ArrowRight, Play, RotateCcw, ChevronRight
} from 'lucide-react';

interface DemoStep {
  id: number;
  label: string;
  icon: React.ReactNode;
}

const steps: DemoStep[] = [
  { id: 1, label: 'Serviço',   icon: <User className="w-3.5 h-3.5" /> },
  { id: 2, label: 'Data',      icon: <Calendar className="w-3.5 h-3.5" /> },
  { id: 3, label: 'Horário',   icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 4, label: 'Dados',     icon: <User className="w-3.5 h-3.5" /> },
  { id: 5, label: 'WhatsApp',  icon: <MessageCircle className="w-3.5 h-3.5" /> },
  { id: 6, label: 'Dashboard', icon: <Calendar className="w-3.5 h-3.5" /> },
];

const SERVICES = [
  { name: 'Corte de Cabelo', price: 'R$ 35,00', duration: '45 min' },
  { name: 'Barba',           price: 'R$ 25,00', duration: '30 min' },
  { name: 'Corte + Barba',   price: 'R$ 55,00', duration: '1h 15min' },
];

const DATES = [
  { date: '15/01', day: 'Seg', available: true },
  { date: '16/01', day: 'Ter', available: false },
  { date: '17/01', day: 'Qua', available: true },
  { date: '18/01', day: 'Qui', available: true },
  { date: '19/01', day: 'Sex', available: false },
  { date: '20/01', day: 'Sáb', available: true },
];

const TIMES = [
  '09:00','09:30','10:00','10:30','11:00','11:30',
  '14:00','14:30','15:00','15:30','16:00','16:30',
];

const InteractiveDemo: React.FC = () => {
  const [step, setStep]                 = useState(0);
  const [service, setService]           = useState('');
  const [servicePrice, setServicePrice] = useState('');
  const [date, setDate]                 = useState('');
  const [time, setTime]                 = useState('');
  const [name, setName]                 = useState('');
  const [phone, setPhone]               = useState('');
  const [msgVisible, setMsgVisible]     = useState(false);

  useEffect(() => {
    if (step === 5) {
      setMsgVisible(false);
      const t = setTimeout(() => setMsgVisible(true), 600);
      return () => clearTimeout(t);
    }
  }, [step]);

  const reset = () => {
    setStep(0); setService(''); setServicePrice('');
    setDate(''); setTime(''); setName(''); setPhone(''); setMsgVisible(false);
  };

  const label = (text: string) => (
    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">{text}</p>
  );

  const continueBtn = (onClick: () => void, text = 'Continuar') => (
    <Button onClick={onClick} className="w-full mt-4 bg-green-500 hover:bg-green-400 text-white font-semibold shadow-lg shadow-green-500/20">
      {text} <ArrowRight className="w-4 h-4 ml-1" />
    </Button>
  );

  // ── Screens ───────────────────────────────────────────────────

  const screenStart = (
    <div className="flex flex-col items-center justify-center h-full py-10 text-center px-6">
      <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-blue-500 rounded-2xl flex items-center justify-center mb-5 shadow-xl shadow-green-500/30 ring-4 ring-green-500/10">
        <Play className="w-7 h-7 text-white" />
      </div>
      <h3 className="text-xl font-bold text-white mb-2">Demonstração interativa</h3>
      <p className="text-sm text-slate-300 mb-6 max-w-xs leading-relaxed">
        Veja como seu cliente agenda em menos de 2 minutos — do serviço à confirmação no WhatsApp.
      </p>
      <Button
        onClick={() => setStep(1)}
        className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-400 hover:to-blue-500 text-white px-8 font-semibold shadow-lg shadow-green-500/25"
      >
        Iniciar demo <ChevronRight className="w-4 h-4 ml-1" />
      </Button>
    </div>
  );

  const screenService = (
    <div className="p-5">
      {label('Escolha o serviço')}
      <div className="space-y-2">
        {SERVICES.map((s) => (
          <button
            key={s.name}
            onClick={() => { setService(s.name); setServicePrice(s.price); }}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl border-2 transition-all text-left ${
              service === s.name
                ? 'border-green-500 bg-green-500/15 shadow-md shadow-green-500/10'
                : 'border-slate-700 hover:border-slate-500 bg-slate-800/80 hover:bg-slate-800'
            }`}
          >
            <div>
              <p className="text-sm font-bold text-white">{s.name}</p>
              <p className="text-xs text-slate-400 mt-0.5">{s.duration}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-sm font-bold ${service === s.name ? 'text-green-400' : 'text-green-500'}`}>{s.price}</span>
              {service === s.name && <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center"><Check className="w-3 h-3 text-white" /></div>}
            </div>
          </button>
        ))}
      </div>
      {service && continueBtn(() => setStep(2))}
    </div>
  );

  const screenDate = (
    <div className="p-5">
      {label('Escolha a data')}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {DATES.map((d) => (
          <button
            key={d.date}
            disabled={!d.available}
            onClick={() => setDate(d.date)}
            className={`flex flex-col items-center py-3 rounded-xl border-2 text-sm font-medium transition-all ${
              !d.available
                ? 'border-slate-800 text-slate-600 cursor-not-allowed bg-slate-800/20'
                : date === d.date
                ? 'border-green-500 bg-green-500/15 text-green-400 shadow-md shadow-green-500/10'
                : 'border-slate-700 hover:border-slate-500 text-slate-200 bg-slate-800/80 hover:bg-slate-800'
            }`}
          >
            <span className={`text-[10px] font-semibold mb-0.5 ${date === d.date ? 'text-green-500' : 'text-slate-500'}`}>{d.day}</span>
            <span className="font-bold text-base">{d.date}</span>
          </button>
        ))}
      </div>
      {date && continueBtn(() => setStep(3))}
    </div>
  );

  const screenTime = (
    <div className="p-5">
      {label('Escolha o horário')}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {TIMES.map((t) => (
          <button
            key={t}
            onClick={() => setTime(t)}
            className={`py-2.5 rounded-lg border-2 text-sm font-bold transition-all ${
              time === t
                ? 'border-green-500 bg-green-500/15 text-green-400 shadow-md shadow-green-500/10'
                : 'border-slate-700 hover:border-slate-500 text-slate-200 bg-slate-800/80 hover:bg-slate-800'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      {time && continueBtn(() => setStep(4))}
    </div>
  );

  const screenData = (
    <div className="p-5">
      {label('Seus dados')}
      <div className="space-y-3">
        {[
          { label: 'Nome completo', type: 'text', value: name, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value), placeholder: 'Ex: João Silva' },
          { label: 'WhatsApp', type: 'tel', value: phone, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setPhone(e.target.value), placeholder: '(11) 99999-9999' },
          { label: 'E-mail', type: 'email', value: '', onChange: () => {}, placeholder: 'seu@email.com' },
        ].map((f) => (
          <div key={f.label}>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">{f.label}</label>
            <input
              type={f.type}
              value={f.value}
              onChange={f.onChange}
              className="w-full px-3 py-2.5 text-sm bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
              placeholder={f.placeholder}
            />
          </div>
        ))}
      </div>
      {name && continueBtn(() => setStep(5), 'Confirmar agendamento')}
    </div>
  );

  const screenWhatsApp = (
    <div className="p-5">
      {label('Confirmação automática')}
      <div className="bg-[#0a0f12] rounded-2xl p-3 border border-slate-700/60 shadow-inner">
        <div className="flex items-center gap-2 bg-[#075E54] rounded-xl px-3 py-2 mb-3">
          <div className="w-7 h-7 bg-green-400 rounded-full flex items-center justify-center shadow">
            <MessageCircle className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-white text-xs font-bold">Você Agenda Bot</p>
            <p className="text-green-300 text-[10px]">● online</p>
          </div>
        </div>
        <div className="space-y-2 min-h-[120px]">
          <div className={`bg-[#1e3a1e] border border-green-800/40 rounded-2xl rounded-tl-none px-3 py-2.5 max-w-[88%] transition-all duration-500 ${
            msgVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}>
            <p className="text-xs text-slate-100 leading-relaxed">
              Olá, <strong className="text-white">{name || 'Cliente'}</strong>! 👋<br /><br />
              ✅ Agendamento confirmado:<br />
              📅 <strong className="text-green-400">{date}</strong> às <strong className="text-green-400">{time}</strong><br />
              ✂️ <strong className="text-white">{service}</strong><br />
              💰 <strong className="text-green-400">{servicePrice}</strong><br /><br />
              Você receberá um lembrete 1h antes.<br />
              Para cancelar, responda <em className="text-slate-400">CANCELAR</em>.
            </p>
            <p className="text-[10px] text-slate-500 text-right mt-1.5">agora ✓✓</p>
          </div>
        </div>
      </div>
      {continueBtn(() => setStep(6), 'Ver no dashboard')}
    </div>
  );

  const screenDashboard = (
    <div className="p-5">
      <div className="flex items-center justify-between mb-3">
        {label('Dashboard — Hoje')}
        <Badge className="bg-green-500/15 text-green-400 border border-green-500/30 text-xs font-semibold -mt-3">6 agendamentos</Badge>
      </div>
      <div className="space-y-2 mb-3">
        <div className="bg-green-500/10 border border-green-500/25 rounded-xl p-3">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-white">{time} — {name || 'João Silva'}</p>
              <p className="text-xs text-slate-400 mt-0.5">{service}</p>
              <Badge className="bg-green-500/15 text-green-400 border border-green-500/25 text-[10px] mt-1.5 font-semibold">✓ Confirmado</Badge>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-green-400">{servicePrice}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">WhatsApp ✓</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-3">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-white">14:30 — Maria Santos</p>
              <p className="text-xs text-slate-400 mt-0.5">Corte + Barba</p>
              <Badge className="bg-yellow-500/10 text-yellow-400 border border-yellow-500/25 text-[10px] mt-1.5 font-semibold">Pendente</Badge>
            </div>
            <p className="text-sm font-bold text-green-400">R$ 55,00</p>
          </div>
        </div>
      </div>
      <div className="bg-gradient-to-r from-green-500 to-blue-600 rounded-xl p-4 text-white mb-4 shadow-lg shadow-green-500/25">
        <p className="text-xs font-semibold opacity-80 uppercase tracking-wider">Faturamento hoje</p>
        <p className="text-2xl font-bold mt-0.5">R$ 180,00</p>
        <p className="text-xs opacity-70 mt-0.5">6 confirmados · 2 pendentes</p>
      </div>
      <Button onClick={reset} variant="outline" className="w-full text-sm border-slate-600 text-slate-200 hover:bg-slate-800 hover:text-white bg-transparent font-semibold">
        <RotateCcw className="w-3.5 h-3.5 mr-2" /> Reiniciar demo
      </Button>
    </div>
  );

  const screens = [screenStart, screenService, screenDate, screenTime, screenData, screenWhatsApp, screenDashboard];

  return (
    <div className="bg-[#0d1117] rounded-2xl shadow-2xl border border-slate-700/60 overflow-hidden ring-1 ring-white/5">
      {/* Step progress bar */}
      {step > 0 && (
        <div className="px-5 pt-4 pb-3 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center justify-between">
            {steps.map((s, i) => (
              <React.Fragment key={s.id}>
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs transition-all duration-300 ${
                    step > s.id
                      ? 'bg-green-500 text-white shadow-md shadow-green-500/30'
                      : step === s.id
                      ? 'bg-gradient-to-br from-green-400 to-blue-500 text-white shadow-lg shadow-green-500/40 scale-110'
                      : 'bg-slate-800 text-slate-500 border border-slate-700'
                  }`}>
                    {step > s.id ? <Check className="w-3.5 h-3.5" /> : s.icon}
                  </div>
                  <span className={`text-[9px] font-semibold hidden sm:block transition-colors ${step >= s.id ? 'text-slate-200' : 'text-slate-600'}`}>
                    {s.label}
                  </span>
                </div>
                {i < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 rounded-full transition-all duration-500 ${step > s.id ? 'bg-green-500' : 'bg-slate-800'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Screen content */}
      <div className="min-h-[340px] flex flex-col justify-center">
        {screens[step]}
      </div>
    </div>
  );
};

export default InteractiveDemo;
