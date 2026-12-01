import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useProfessional } from '@/hooks/useProfessional';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Ban, Plus, Trash2, Calendar, Clock, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

// Feriados nacionais brasileiros (fixos)
const FERIADOS_NACIONAIS = [
  { month: 1, day: 1, name: 'Confraternização Universal' },
  { month: 4, day: 21, name: 'Tiradentes' },
  { month: 5, day: 1, name: 'Dia do Trabalho' },
  { month: 9, day: 7, name: 'Independência do Brasil' },
  { month: 10, day: 12, name: 'Nossa Senhora Aparecida' },
  { month: 11, day: 2, name: 'Finados' },
  { month: 11, day: 15, name: 'Proclamação da República' },
  { month: 12, day: 25, name: 'Natal' },
];

interface BlockedTime {
  id: string;
  block_date: string;
  start_time: string | null;
  end_time: string | null;
  is_full_day: boolean;
  reason: string | null;
}

interface BlockedTimesManagerProps {
  onBlocksChange?: () => void;
}

const BlockedTimesManager: React.FC<BlockedTimesManagerProps> = ({ onBlocksChange }) => {
  const { professional } = useProfessional();
  const [blocks, setBlocks] = useState<BlockedTime[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    block_date: '',
    is_full_day: true,
    start_time: '',
    end_time: '',
    reason: '',
  });

  const loadBlocks = useCallback(async () => {
    if (!professional?.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('blocked_times')
        .select('*')
        .eq('professional_id', professional.id)
        .gte('block_date', new Date().toISOString().split('T')[0])
        .order('block_date', { ascending: true });
      if (error) throw error;
      setBlocks(data || []);
    } catch (err) {
      console.error('Erro ao carregar bloqueios:', err);
    } finally {
      setLoading(false);
    }
  }, [professional?.id]);

  useEffect(() => { loadBlocks(); }, [loadBlocks]);

  const handleSave = async () => {
    if (!professional?.id || !form.block_date) {
      toast({ title: 'Preencha a data', variant: 'destructive' });
      return;
    }
    if (!form.is_full_day && (!form.start_time || !form.end_time)) {
      toast({ title: 'Informe o horário de início e fim', variant: 'destructive' });
      return;
    }
    if (!form.is_full_day && form.start_time >= form.end_time) {
      toast({ title: 'Horário de início deve ser antes do fim', variant: 'destructive' });
      return;
    }

    try {
      const { error } = await supabase.from('blocked_times').insert({
        professional_id: professional.id,
        block_date: form.block_date,
        is_full_day: form.is_full_day,
        start_time: form.is_full_day ? null : form.start_time,
        end_time: form.is_full_day ? null : form.end_time,
        reason: form.reason || null,
      });
      if (error) throw error;
      toast({ title: 'Horário bloqueado com sucesso!' });
      setForm({ block_date: '', is_full_day: true, start_time: '', end_time: '', reason: '' });
      setShowForm(false);
      await loadBlocks();
      onBlocksChange?.();
    } catch (err: any) {
      toast({ title: 'Erro ao bloquear horário', description: err.message, variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('blocked_times').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Bloqueio removido' });
      await loadBlocks();
      onBlocksChange?.();
    } catch (err: any) {
      toast({ title: 'Erro ao remover bloqueio', description: err.message, variant: 'destructive' });
    }
  };

  const getFeriadoDate = (month: number, day: number) => {
    const year = new Date().getFullYear();
    const today = new Date().toISOString().split('T')[0];
    const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return date < today
      ? `${year + 1}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      : date;
  };

  // Verifica se todos os feriados estão bloqueados
  const allHolidaysBlocked = FERIADOS_NACIONAIS.every(f =>
    blocks.some(b => b.block_date === getFeriadoDate(f.month, f.day) && b.is_full_day)
  );

  const handleToggleAllHolidays = async () => {
    if (!professional?.id) return;
    if (allHolidaysBlocked) {
      // Remover todos os feriados nacionais bloqueados
      const feriadoDates = FERIADOS_NACIONAIS.map(f => getFeriadoDate(f.month, f.day));
      const feriadoIds = blocks
        .filter(b => feriadoDates.includes(b.block_date) && FERIADOS_NACIONAIS.some(f => f.name === b.reason))
        .map(b => b.id);
      if (feriadoIds.length > 0) {
        await supabase.from('blocked_times').delete().in('id', feriadoIds);
      }
      toast({ title: 'Feriados nacionais desbloqueados' });
    } else {
      // Bloquear todos os feriados que ainda não estão bloqueados
      const toInsert = FERIADOS_NACIONAIS
        .filter(f => !blocks.some(b => b.block_date === getFeriadoDate(f.month, f.day) && b.is_full_day))
        .map(f => ({
          professional_id: professional.id,
          block_date: getFeriadoDate(f.month, f.day),
          is_full_day: true,
          reason: f.name,
        }));
      if (toInsert.length > 0) {
        const { error } = await supabase.from('blocked_times').insert(toInsert);
        if (error) {
          toast({ title: 'Erro ao bloquear feriados', description: error.message, variant: 'destructive' });
          return;
        }
      }
      toast({ title: `${toInsert.length} feriados nacionais bloqueados!` });
    }
    await loadBlocks();
    onBlocksChange?.();
  };

  const addFeriado = async (month: number, day: number, name: string) => {
    if (!professional?.id) return;
    const blockDate = getFeriadoDate(month, day);
    try {
      const { error } = await supabase.from('blocked_times').insert({
        professional_id: professional.id,
        block_date: blockDate,
        is_full_day: true,
        reason: name,
      });
      if (error) throw error;
      toast({ title: `Feriado "${name}" bloqueado!` });
      await loadBlocks();
      onBlocksChange?.();
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    }
  };

  const formatBlockLabel = (block: BlockedTime) => {
    const date = format(parseISO(block.block_date), "dd/MM/yyyy (EEE)", { locale: ptBR });
    if (block.is_full_day) return `${date} — Dia inteiro`;
    return `${date} — ${block.start_time?.slice(0, 5)} às ${block.end_time?.slice(0, 5)}`;
  };

  return (
    <div className="space-y-6">
      {/* Feriados Nacionais */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-red-500" />
              Feriados Nacionais
            </CardTitle>
            <div className="flex items-center gap-2">
              <Label htmlFor="toggle-holidays" className="text-sm text-gray-600 cursor-pointer">
                Bloquear todos
              </Label>
              <Switch
                id="toggle-holidays"
                checked={allHolidaysBlocked}
                onCheckedChange={handleToggleAllHolidays}
                disabled={loading}
              />
            </div>
          </div>
          <p className="text-sm text-gray-500">Clique em um feriado para bloquear individualmente, ou use o toggle para bloquear todos de uma vez</p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {FERIADOS_NACIONAIS.map((f) => {
              const blockDate = getFeriadoDate(f.month, f.day);
              const alreadyBlocked = blocks.some(b => b.block_date === blockDate && b.is_full_day);
              return (
                <button
                  key={f.name}
                  onClick={() => !alreadyBlocked && addFeriado(f.month, f.day, f.name)}
                  disabled={alreadyBlocked}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    alreadyBlocked
                      ? 'bg-red-50 border-red-200 text-red-400 cursor-default'
                      : 'bg-white border-gray-200 text-gray-700 hover:bg-red-50 hover:border-red-300 hover:text-red-700 cursor-pointer'
                  }`}
                >
                  {alreadyBlocked && <span className="mr-1">✓</span>}
                  {f.day}/{f.month} · {f.name}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Bloqueios Manuais */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Ban className="w-4 h-4 text-orange-500" />
              Bloqueios Personalizados
            </CardTitle>
            <Button size="sm" onClick={() => setShowForm(!showForm)} variant="outline">
              {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4 mr-1" />}
              {showForm ? 'Cancelar' : 'Novo Bloqueio'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Formulário */}
          {showForm && (
            <div className="border border-orange-200 bg-orange-50 rounded-lg p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">Data *</label>
                  <input
                    type="date"
                    value={form.block_date}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => setForm(p => ({ ...p, block_date: e.target.value }))}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">Motivo (opcional)</label>
                  <input
                    type="text"
                    value={form.reason}
                    placeholder="Ex: Férias, Médico..."
                    onChange={e => setForm(p => ({ ...p, reason: e.target.value }))}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_full_day}
                    onChange={e => setForm(p => ({ ...p, is_full_day: e.target.checked }))}
                    className="w-4 h-4 accent-orange-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Bloquear dia inteiro</span>
                </label>
              </div>

              {!form.is_full_day && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-700 block mb-1">Início *</label>
                    <input
                      type="time"
                      value={form.start_time}
                      onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-700 block mb-1">Fim *</label>
                    <input
                      type="time"
                      value={form.end_time}
                      onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                  </div>
                </div>
              )}

              <Button onClick={handleSave} className="w-full bg-orange-500 hover:bg-orange-600 text-white">
                <Ban className="w-4 h-4 mr-2" />
                Confirmar Bloqueio
              </Button>
            </div>
          )}

          {/* Lista de bloqueios */}
          {loading ? (
            <p className="text-sm text-gray-500 text-center py-4">Carregando...</p>
          ) : blocks.length === 0 ? (
            <div className="text-center py-6 text-gray-400">
              <Clock className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Nenhum bloqueio configurado</p>
            </div>
          ) : (
            <div className="space-y-2">
              {blocks.map(block => (
                <div key={block.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center gap-3 min-w-0">
                    <Ban className="w-4 h-4 text-orange-400 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{formatBlockLabel(block)}</p>
                      {block.reason && (
                        <p className="text-xs text-gray-500 truncate">{block.reason}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    <Badge variant="secondary" className="text-xs">
                      {block.is_full_day ? 'Dia inteiro' : 'Parcial'}
                    </Badge>
                    <button
                      onClick={() => handleDelete(block.id)}
                      className="text-red-400 hover:text-red-600 transition-colors p-1"
                      title="Remover bloqueio"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default BlockedTimesManager;
