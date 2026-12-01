import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSuperAdmin } from '@/contexts/SuperAdminContext';
import { safeSupabaseCall } from '../../utils/networkUtils';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

interface Service {
  id: string;
  name: string;
  price: number;
  duration: number;
}

interface Appointment {
  id: string;
  date: string;
  time: string;
  service: Service;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
}

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  created_at: string;
  appointments: Appointment[];
  total_spent: number;
  last_appointment: string;
}

const ClientModule = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const { isAuthenticated: isSuperAdmin } = useSuperAdmin();
  const navigate = useNavigate();

  useEffect(() => {
    // Atualizar a função loadClients para usar a nova estrutura de tabelas
    const loadClients = async () => {
      try {
        let baseQuery = supabase
          .from('clients')
          .select(`
            id,
            name,
            email,
            phone,
            created_at,
            user_id
          `);

        // Se não for super admin, filtrar apenas os clientes do usuário logado
        if (!isSuperAdmin && user?.id) {
          baseQuery = baseQuery.eq('user_id', user.id);
        }

        const { data, error } = await safeSupabaseCall(
          () => baseQuery.order('created_at', { ascending: false })
        );
    
        if (error) throw error;
        
        // Formatar os dados para o formato esperado pelo componente
        const formattedClients: Client[] = (data || []).map((client: any) => ({
          ...client,
          appointments: [],
          total_spent: 0,
          last_appointment: client.created_at // fallback
        }));
        
        setClients(formattedClients);
      } catch (err) {
        setError('Erro ao carregar clientes');
        console.error('Erro ao carregar clientes:', err);
      } finally {
        setLoading(false);
      }
    };
    
    // Adicionar função para criar novo cliente
    const createClient = async (clientData: Omit<Client, 'id' | 'created_at'>) => {
      try {
        // Preparar dados do cliente
        const clientToInsert = {
          ...clientData,
          // Se não for super admin, adicionar o user_id do usuário logado
          ...((!isSuperAdmin && user?.id) && { user_id: user.id })
        };

        const { data, error } = await supabase
          .from('clients')
          .insert([clientToInsert])
          .select();
    
        if (error) throw error;
        if (data) loadClients();
      } catch (err) {
        setError('Erro ao criar cliente');
        console.error('Erro ao criar cliente:', err);
      }
    };
    
    // Adicionar função para agendamento
    const createAppointment = async (appointmentData: Omit<Appointment, 'id'>) => {
      try {
        const { data, error } = await supabase
          .from('appointments')
          .insert([{
            client_id: selectedClient?.id,
            ...appointmentData
          }])
          .select();
    
        if (error) throw error;
        if (data) loadClients();
      } catch (err) {
        setError('Erro ao criar agendamento');
      }
    };
    
    loadClients();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8">
      <div className="flex justify-between items-center px-1 sm:px-0">
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">
          {isSuperAdmin ? 'Gestão de Clientes (Super Admin)' : 'Meus Clientes'}
        </h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg sm:text-xl">Lista de Clientes</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <ScrollArea className="h-[400px] sm:h-[500px] lg:h-[600px] pr-2 sm:pr-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-sm sm:text-base">Nome</TableHead>
                    <TableHead className="hidden sm:table-cell text-sm sm:text-base">Último Agendamento</TableHead>
                    <TableHead className="text-right text-sm sm:text-base">Total Gasto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clients.map((client) => (
                    <TableRow
                      key={client.id}
                      onClick={() => setSelectedClient(client)}
                      className="cursor-pointer"
                    >
                      <TableCell className="text-sm sm:text-base">
                        <div>
                          <div className="font-medium">{client.name}</div>
                          <div className="sm:hidden text-xs text-muted-foreground">
                            {new Date(client.last_appointment).toLocaleDateString('pt-BR')}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-sm sm:text-base">
                        {new Date(client.last_appointment).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell className="text-right text-sm sm:text-base">
                        {formatCurrency(client.total_spent)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg sm:text-xl">Detalhes do Cliente</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {selectedClient ? (
              <div className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm sm:text-base">Nome Completo</Label>
                    <Input value={selectedClient.name} readOnly className="text-sm sm:text-base" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm sm:text-base">Telefone</Label>
                    <Input value={selectedClient.phone} readOnly className="text-sm sm:text-base" />
                  </div>
                </div>

                <Separator />

                <div className="space-y-3 sm:space-y-4">
                  <h3 className="font-semibold text-base sm:text-lg">Histórico de Agendamentos</h3>
                  <ScrollArea className="h-[300px] sm:h-[350px] lg:h-[400px] pr-2 sm:pr-4">
                    {selectedClient.appointments.map((appointment) => (
                      <Card key={appointment.id} className="mb-3 sm:mb-4">
                        <CardContent className="p-3 sm:p-4">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                            <div className="sm:col-span-1">
                              <p className="font-medium text-sm sm:text-base">{appointment.service?.name || 'Serviço não encontrado'}</p>
                              <p className="text-xs sm:text-sm text-muted-foreground">
                                {appointment.service?.duration || 0} minutos
                              </p>
                            </div>
                            <div className="sm:col-span-1">
                              <p className="text-xs sm:text-sm">
                                {new Date(appointment.date).toLocaleDateString('pt-BR')}
                              </p>
                              <p className="text-xs sm:text-sm text-muted-foreground">
                                {appointment.time}
                              </p>
                            </div>
                            <div className="sm:col-span-1 sm:text-right">
                              <p className="text-sm sm:text-base font-medium">{formatCurrency(appointment.service?.price || 0)}</p>
                              <p
                                className={`text-xs sm:text-sm ${
                                  appointment.status === 'completed'
                                    ? 'text-green-500'
                                    : 'text-yellow-500'
                                }`}
                              >
                                {appointment.status === 'completed'
                                  ? 'Concluído'
                                  : 'Pendente'}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </ScrollArea>
                </div>
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-6 sm:py-8">
                <p className="text-sm sm:text-base">Selecione um cliente para visualizar detalhes</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ClientModule;