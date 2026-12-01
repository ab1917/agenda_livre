import React, { useState, useEffect } from 'react';
import { ProtectedFeature } from '@/components/ProtectedFeature';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { useProfessional } from '@/hooks/useProfessional';
import {
  DollarSign, TrendingUp, TrendingDown, Plus, Download,
  Calendar, Trash2, RefreshCw
} from 'lucide-react';

type Period = 'day' | 'week' | 'month';

interface Expense {
  id: string;
  professional_id: string;
  description: string;
  amount: number;
  category: string;
  expense_date: string;
  created_at: string;
}

const CATEGORIES = ['Aluguel', 'Energia', 'Água', 'Produtos', 'Equipamentos', 'Marketing', 'Outros'];

export default function CashFlowPage() {
  const { professional } = useProfessional();
  const { toast } = useToast();

  const [period, setPeriod] = useState<Period>('month');
  const [revenue, setRevenue] = useState(0);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    description: '', amount: '', category: 'Outros', expense_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    if (professional?.id) loadData();
  }, [professional?.id, period]);

  const getDateRange = () => {
    const now = new Date();
    let start: Date;
    if (period === 'day') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (period === 'week') {
      const day = now.getDay();
      start = new Date(now);
      start.setDate(now.getDate() - day);
      start.setHours(0, 0, 0, 0);
    } else {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    return { start: start.toISOString(), end: now.toISOString() }
  };

  const loadData = async () => {
    if (!professional?.id) return;
    setLoading(true);
    try {
      const { start, end } = getDateRange();
      const startDate = start.split('T')[0];
      const endDate = end.split('T')[0];

      // Receitas: agendamentos pagos no período
      const { data: apts } = await supabase
        .from('appointments')
        .select('total_price, payment_status')
        .eq('professional_id', professional.id)
        .eq('payment_status', 'paid')
        .gte('appointment_date', startDate)
        .lte('appointment_date', endDate);

      const totalRevenue = (apts || []).reduce((s, a) => s + (a.total_price || 0), 0);
      setRevenue(totalRevenue);

      // Despesas
      const { data: exp } = await supabase
        .from('expenses')
        .select('*')
        .eq('professional_id', professional.id)
        .gte('expense_date', startDate)
        .lte('expense_date', endDate)
        .order('expense_date', { ascending: false });

      setExpenses(exp || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = revenue - totalExpenses;

  const handleAddExpense = async () => {
    if (!professional?.id || !expenseForm.description || !expenseForm.amount) {
      toast({ title: 'Preencha todos os campos', variant: 'destructive' });
      return;
    }
    setSavingExpense(true);
    try {
      const { error } = await supabase.from('expenses').insert([{
        professional_id: professional.id,
        description: expenseForm.description,
        amount: parseFloat(expenseForm.amount),
        category: expenseForm.category,
        expense_date: expenseForm.expense_date,
      }]);
      if (error) throw error;
      toast({ title: 'Despesa registrada!' });
      setShowExpenseForm(false);
      setExpenseForm({ description: '', amount: '', category: 'Outros', expense_date: new Date().toISOString().split('T')[0] });
      loadData();
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Excluir esta despesa?')) return;
    await supabase.from('expenses').delete().eq('id', id);
    loadData();
  };

  const exportCSV = () => {
    const rows = [
      ['Tipo', 'Descrição', 'Categoria', 'Data', 'Valor'],
      ['Receita', 'Agendamentos pagos', '-', '-', revenue.toFixed(2)],
      ...expenses.map(e => ['Despesa', e.description, e.category, e.expense_date, e.amount.toFixed(2)]),
      ['', '', '', 'Lucro Líquido', netProfit.toFixed(2)]
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluxo-caixa-${period}.csv`;
    a.click();
  };

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const PERIOD_LABELS = { day: 'Hoje', week: 'Esta semana', month: 'Este mês' };

  return (
    <ProtectedFeature feature="Relatórios e Fluxo de Caixa" requiredPlan="pro">
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-green-600" /> Fluxo de Caixa
            </h1>
            <p className="text-gray-500 text-sm">Receitas, despesas e lucro líquido</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={loadData}>
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={exportCSV}>
              <Download className="w-4 h-4 mr-1" /> Exportar CSV
            </Button>
            <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => setShowExpenseForm(true)}>
              <Plus className="w-4 h-4 mr-1" /> Despesa
            </Button>
          </div>
        </div>

        {/* Filtro de período */}
        <div className="flex gap-2">
          {(['day', 'week', 'month'] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                period === p
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>

        {/* Cards de resumo */}
        {loading ? (
          <div className="text-center py-12 text-gray-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" /> Carregando...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="border-green-200">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Receitas</p>
                      <p className="text-2xl font-bold text-green-600">{fmt(revenue)}</p>
                    </div>
                    <TrendingUp className="w-8 h-8 text-green-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-red-200">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Despesas</p>
                      <p className="text-2xl font-bold text-red-500">{fmt(totalExpenses)}</p>
                    </div>
                    <TrendingDown className="w-8 h-8 text-red-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className={netProfit >= 0 ? 'border-blue-200' : 'border-orange-200'}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Lucro Líquido</p>
                      <p className={`text-2xl font-bold ${netProfit >= 0 ? 'text-blue-600' : 'text-orange-500'}`}>
                        {fmt(netProfit)}
                      </p>
                    </div>
                    <DollarSign className={`w-8 h-8 ${netProfit >= 0 ? 'text-blue-400' : 'text-orange-400'}`} />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Lista de despesas */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-red-500" />
                  Despesas — {PERIOD_LABELS[period]}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {expenses.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <p>Nenhuma despesa registrada.</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => setShowExpenseForm(true)}>
                      <Plus className="w-4 h-4 mr-1" /> Registrar despesa
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {expenses.map(exp => (
                      <div key={exp.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                        <div>
                          <div className="font-medium text-sm">{exp.description}</div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant="secondary" className="text-xs">{exp.category}</Badge>
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(exp.expense_date + 'T00:00:00').toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-red-500">{fmt(exp.amount)}</span>
                          <Button variant="ghost" size="sm" onClick={() => handleDeleteExpense(exp.id)}
                            className="text-red-400 hover:text-red-600 p-1">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Modal nova despesa */}
      <Dialog open={showExpenseForm} onOpenChange={setShowExpenseForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Registrar Despesa</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>Descrição *</Label>
              <Input value={expenseForm.description}
                onChange={e => setExpenseForm(p => ({ ...p, description: e.target.value }))}
                placeholder="Ex: Aluguel do espaço" />
            </div>
            <div>
              <Label>Valor (R$) *</Label>
              <Input type="number" min="0" step="0.01" value={expenseForm.amount}
                onChange={e => setExpenseForm(p => ({ ...p, amount: e.target.value }))}
                placeholder="0,00" />
            </div>
            <div>
              <Label>Categoria</Label>
              <select value={expenseForm.category}
                onChange={e => setExpenseForm(p => ({ ...p, category: e.target.value }))}
                className="w-full border rounded px-3 py-2 text-sm">
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <Label>Data</Label>
              <Input type="date" value={expenseForm.expense_date}
                onChange={e => setExpenseForm(p => ({ ...p, expense_date: e.target.value }))} />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowExpenseForm(false)}>Cancelar</Button>
              <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={handleAddExpense} disabled={savingExpense}>
                {savingExpense ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </ProtectedFeature>
  );
}
