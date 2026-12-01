import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useProfessional } from '@/hooks/useProfessional'
import { ProtectedFeature } from './ProtectedFeature'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import {
  Users, Plus, Search, RefreshCw, X, Phone, Mail, Calendar,
  Tag, FileText, ChevronRight, Clock, DollarSign, Edit2, Trash2
} from 'lucide-react'

interface Client {
  id: string
  professional_id: string
  name: string
  phone: string | null
  email: string | null
  birth_date: string | null
  tags: string[]
  notes: string | null
  created_at: string
}

interface AppointmentHistory {
  id: string
  appointment_date: string
  appointment_time: string
  status: string
  total_price: number | null
  services: { name: string } | null
}

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Confirmado',
  pending: 'Pendente',
  cancelled: 'Cancelado',
  completed: 'Concluído'
}

const STATUS_COLORS: Record<string, string> = {
  confirmed: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  cancelled: 'bg-red-100 text-red-800',
  completed: 'bg-blue-100 text-blue-800'
}

const PRESET_TAGS = ['VIP', 'Inativo', 'Novo', 'Fidelidade', 'Indicação']

export default function ClientManagement() {
  const { professional } = useProfessional()
  const { toast } = useToast()

  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Modal de cadastro/edição
  const [showForm, setShowForm] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [formData, setFormData] = useState({
    name: '', phone: '', email: '', birth_date: '', notes: '', tagInput: ''
  })
  const [formTags, setFormTags] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  // Modal de histórico
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [history, setHistory] = useState<AppointmentHistory[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  useEffect(() => {
    if (professional?.id) fetchClients()
  }, [professional?.id])

  const fetchClients = async () => {
    if (!professional?.id) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('professional_id', professional.id)
        .order('name')
      if (error) throw error
      setClients(data || [])
    } catch (e) {
      console.error(e)
      toast({ title: 'Erro', description: 'Não foi possível carregar clientes.', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const openNew = () => {
    setEditingClient(null)
    setFormData({ name: '', phone: '', email: '', birth_date: '', notes: '', tagInput: '' })
    setFormTags([])
    setShowForm(true)
  }

  const openEdit = (client: Client) => {
    setEditingClient(client)
    setFormData({
      name: client.name,
      phone: client.phone || '',
      email: client.email || '',
      birth_date: client.birth_date || '',
      notes: client.notes || '',
      tagInput: ''
    })
    setFormTags(client.tags || [])
    setShowForm(true)
  }

  const addTag = (tag: string) => {
    const t = tag.trim()
    if (t && !formTags.includes(t)) setFormTags(prev => [...prev, t])
    setFormData(prev => ({ ...prev, tagInput: '' }))
  }

  const removeTag = (tag: string) => setFormTags(prev => prev.filter(t => t !== tag))

  const handleSave = async () => {
    if (!professional?.id || !formData.name.trim()) {
      toast({ title: 'Erro', description: 'Nome é obrigatório.', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      // Verificar duplicados apenas para novos clientes
      if (!editingClient) {
        let duplicateQuery = supabase
          .from('clients')
          .select('id, name, phone, email')
          .eq('professional_id', professional.id)
          .limit(10);

        // Verificar phone se fornecido
        if (formData.phone.trim()) {
          const { data: phoneMatches } = await supabase
            .from('clients')
            .select('id, name, phone')
            .eq('professional_id', professional.id)
            .eq('phone', formData.phone.trim())
            .limit(1);

          if (phoneMatches && phoneMatches.length > 0) {
            toast({
              title: 'Cliente já existente',
              description: `Já existe um cliente com este telefone: ${phoneMatches[0].name}`,
              variant: 'destructive'
            });
            setSaving(false);
            return;
          }
        }

        // Verificar email se fornecido
        if (formData.email.trim()) {
          const { data: emailMatches } = await supabase
            .from('clients')
            .select('id, name, email')
            .eq('professional_id', professional.id)
            .eq('email', formData.email.trim().toLowerCase())
            .limit(1);

          if (emailMatches && emailMatches.length > 0) {
            toast({
              title: 'Cliente já existente',
              description: `Já existe um cliente com este email: ${emailMatches[0].name}`,
              variant: 'destructive'
            });
            setSaving(false);
            return;
          }
        }
      }

      const payload = {
        professional_id: professional.id,
        name: formData.name.trim(),
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
        birth_date: formData.birth_date || null,
        notes: formData.notes.trim() || null,
        tags: formTags,
        updated_at: new Date().toISOString()
      }

      if (editingClient) {
        const { error } = await supabase.from('clients').update(payload).eq('id', editingClient.id)
        if (error) throw error
        toast({ title: 'Salvo!', description: 'Cliente atualizado.' })
      } else {
        const { error } = await supabase.from('clients').insert([payload])
        if (error) throw error
        toast({ title: 'Cadastrado!', description: 'Novo cliente adicionado.' })
      }

      setShowForm(false)
      fetchClients()
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message || 'Não foi possível salvar.', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (client: Client) => {
    if (!confirm(`Excluir "${client.name}"?`)) return
    try {
      const { error } = await supabase.from('clients').delete().eq('id', client.id)
      if (error) throw error
      toast({ title: 'Excluído', description: 'Cliente removido.' })
      fetchClients()
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const openHistory = async (client: Client) => {
    setSelectedClient(client)
    setLoadingHistory(true)
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('id, appointment_date, appointment_time, status, total_price, services(name)')
        .eq('professional_id', professional!.id)
        .or(`client_phone.eq.${client.phone},client_name.eq.${client.name}`)
        .order('appointment_date', { ascending: false })
      if (error) throw error
      setHistory((data || []) as AppointmentHistory[])
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingHistory(false)
    }
  }

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search) ||
    (c.email || '').toLowerCase().includes(search.toLowerCase())
  )

  const totalSpent = history.reduce((s, a) => s + (a.total_price || 0), 0)
  const futureAppointments = history.filter(a => a.appointment_date >= new Date().toISOString().split('T')[0])
  const pastAppointments = history.filter(a => a.appointment_date < new Date().toISOString().split('T')[0])

  return (
    <ProtectedFeature feature="Clientes" requiredPlan="start">
      <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Users className="w-6 h-6" /> Clientes
            </h1>
            <p className="text-gray-500 text-sm">Gestão completa da sua base de clientes</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchClients}>
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button size="sm" onClick={openNew} className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-1" /> Novo Cliente
            </Button>
          </div>
        </div>

        {/* Busca */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Buscar por nome, telefone ou email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Lista */}
        {loading ? (
          <div className="text-center py-12 text-gray-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
            Carregando clientes...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p>{search ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado ainda.'}</p>
            {!search && (
              <Button variant="outline" size="sm" className="mt-3" onClick={openNew}>
                <Plus className="w-4 h-4 mr-1" /> Cadastrar primeiro cliente
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-3">
            {filtered.map(client => (
              <Card key={client.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-900">{client.name}</span>
                        {client.tags?.map(tag => (
                          <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                        ))}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                        {client.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {client.phone}
                          </span>
                        )}
                        {client.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {client.email}
                          </span>
                        )}
                        {client.birth_date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(client.birth_date + 'T00:00:00').toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </div>
                      {client.notes && (
                        <p className="mt-1 text-xs text-gray-400 italic truncate">{client.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="sm" onClick={() => openHistory(client)}>
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(client)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(client)}
                        className="text-red-500 hover:text-red-700">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Modal Cadastro/Edição */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingClient ? 'Editar Cliente' : 'Novo Cliente'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>Nome *</Label>
              <Input value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                placeholder="Nome completo" />
            </div>
            <div>
              <Label>WhatsApp *</Label>
              <Input value={formData.phone} onChange={e => setFormData(p => ({ ...p, phone: e.target.value }))}
                placeholder="(11) 99999-9999" />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={formData.email}
                onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                placeholder="cliente@email.com" />
            </div>
            <div>
              <Label>Data de Nascimento</Label>
              <Input type="date" value={formData.birth_date}
                onChange={e => setFormData(p => ({ ...p, birth_date: e.target.value }))} />
            </div>
            <div>
              <Label>Etiquetas (Tags)</Label>
              <div className="flex gap-2 mb-2 flex-wrap">
                {PRESET_TAGS.map(tag => (
                  <button key={tag} type="button"
                    onClick={() => addTag(tag)}
                    className="text-xs px-2 py-1 rounded-full border border-gray-300 hover:bg-gray-100">
                    {tag}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Input value={formData.tagInput}
                  onChange={e => setFormData(p => ({ ...p, tagInput: e.target.value }))}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(formData.tagInput) } }}
                  placeholder="Tag personalizada + Enter" />
                <Button type="button" variant="outline" size="sm" onClick={() => addTag(formData.tagInput)}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              {formTags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {formTags.map(tag => (
                    <Badge key={tag} variant="secondary" className="gap-1">
                      {tag}
                      <button onClick={() => removeTag(tag)}><X className="w-3 h-3" /></button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <div>
              <Label>Notas internas</Label>
              <Textarea value={formData.notes}
                onChange={e => setFormData(p => ({ ...p, notes: e.target.value }))}
                placeholder="Ex: Prefere café sem açúcar, alérgico a..."
                rows={3} />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowForm(false)}>Cancelar</Button>
              <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={handleSave} disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Histórico */}
      <Dialog open={!!selectedClient} onOpenChange={() => setSelectedClient(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" /> {selectedClient?.name}
            </DialogTitle>
          </DialogHeader>
          {loadingHistory ? (
            <div className="text-center py-8 text-gray-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" /> Carregando histórico...
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-3">
                <Card>
                  <CardContent className="p-3 text-center">
                    <Clock className="w-4 h-4 mx-auto mb-1 text-blue-500" />
                    <div className="text-lg font-bold">{history.length}</div>
                    <div className="text-xs text-gray-500">Total</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <DollarSign className="w-4 h-4 mx-auto mb-1 text-green-500" />
                    <div className="text-lg font-bold">R$ {totalSpent.toFixed(0)}</div>
                    <div className="text-xs text-gray-500">Gasto</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <Calendar className="w-4 h-4 mx-auto mb-1 text-purple-500" />
                    <div className="text-lg font-bold">{futureAppointments.length}</div>
                    <div className="text-xs text-gray-500">Futuros</div>
                  </CardContent>
                </Card>
              </div>

              {/* Notas */}
              {selectedClient?.notes && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 text-sm text-yellow-800">
                  <FileText className="w-4 h-4 inline mr-1" />
                  {selectedClient.notes}
                </div>
              )}

              {/* Histórico */}
              {history.length === 0 ? (
                <p className="text-center text-gray-400 py-4">Nenhum agendamento encontrado.</p>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Histórico de Agendamentos</p>
                  {history.map(apt => (
                    <div key={apt.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md text-sm">
                      <div>
                        <div className="font-medium">{apt.services?.name || 'Serviço'}</div>
                        <div className="text-gray-500">
                          {new Date(apt.appointment_date + 'T00:00:00').toLocaleDateString('pt-BR')} às {apt.appointment_time?.slice(0, 5)}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[apt.status] || 'bg-gray-100 text-gray-600'}`}>
                          {STATUS_LABELS[apt.status] || apt.status}
                        </span>
                        {apt.total_price != null && (
                          <div className="text-xs text-gray-500 mt-1">R$ {apt.total_price.toFixed(2)}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </ProtectedFeature>
  )
}
