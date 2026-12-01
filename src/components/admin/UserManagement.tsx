import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Users, Search, RefreshCw, Trash2, Edit, Eye, UserPlus, UserCheck, UserX, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/supabaseManager';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  plan: string;
  is_active: boolean;
  created_at: string;
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateUserDialog, setShowCreateUserDialog] = useState(false);
  const [showEditUserDialog, setShowEditUserDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  // Estados para formulário de novo usuário
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'client',
    plan: 'free',
    password: ''
  });

  // Carregar usuários
  useEffect(() => {
    fetchUsers();
  }, []);

  // Filtrar usuários quando a busca mudar
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredUsers(users);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredUsers(
        users.filter(
          user => 
            user.name.toLowerCase().includes(query) || 
            user.email.toLowerCase().includes(query) ||
            user.role.toLowerCase().includes(query) ||
            user.plan.toLowerCase().includes(query)
        )
      );
    }
  }, [searchQuery, users]);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Buscar dados reais de profissionais do Supabase
      const { data: professionals, error: profError } = await supabase
        .from('professionals')
        .select(`
          id,
          name,
          user_id,
          plan,
          created_at,
          updated_at
        `);
      
      if (profError) {
        throw profError;
      }
      
      // Buscar e-mails da tabela users (se existir)
      let usersMap: Record<string, string> = {};
      try {
        const userIds = professionals?.map(p => p.user_id).filter(Boolean) || [];
        if (userIds.length > 0) {
          const { data: usersData, error: usersError } = await supabase
            .from('users')
            .select('id, email')
            .in('id', userIds);
            
          if (!usersError && usersData) {
            usersData.forEach(u => {
              usersMap[u.id] = u.email;
            });
          }
        }
      } catch (e) {
        console.warn('Não foi possível carregar emails:', e);
      }
      
      // Transformar dados dos profissionais para o formato esperado
      const transformedUsers: User[] = professionals?.map(prof => ({
        id: prof.id,
        name: prof.name || 'Sem nome',
        email: prof.user_id ? (usersMap[prof.user_id] || 'email@exemplo.com') : 'email@exemplo.com',
        role: 'client', // Por padrão, profissionais são clientes do SaaS
        plan: prof.plan || 'free',
        is_active: true, // Por padrão, considerar ativo
        created_at: prof.created_at
      })) || [];
      
      const allUsers = [...transformedUsers];
      
      setUsers(allUsers);
      setFilteredUsers(allUsers);
    } catch (err: any) {
      console.error('Erro ao carregar usuários:', err);
      setError(err.message || 'Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  // Função para criar um novo usuário
  const handleCreateUser = async () => {
    try {
      // Validar campos
      if (!newUser.name || !newUser.email || !newUser.password) {
        setError('Preencha todos os campos obrigatórios');
        return;
      }
      
      // Simular criação de usuário
      const newUserData: User = {
        id: `user-${Date.now()}`,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        plan: newUser.plan,
        is_active: true,
        created_at: new Date().toISOString()
      };
      
      // Adicionar à lista de usuários
      setUsers(prevUsers => [newUserData, ...prevUsers]);
      setFilteredUsers(prevUsers => [newUserData, ...prevUsers]);
      
      // Resetar formulário e fechar diálogo
      setNewUser({
        name: '',
        email: '',
        role: 'client',
        plan: 'free',
        password: ''
      });
      
      setShowCreateUserDialog(false);
      
      // Recarregar usuários
      fetchUsers();
      
    } catch (err: any) {
      console.error('Erro ao criar usuário:', err);
      setError(err.message || 'Erro ao criar usuário');
    }
  };

  // Função para atualizar status do usuário
  const toggleUserStatus = async (user: User) => {
    try {
      const newStatus = !user.is_active;
      
      const { error } = await supabase
        .from('professionals')
        .update({ is_active: newStatus })
        .eq('id', user.id);
        
      if (error) throw error;
      
      // Atualizar estado local
      setUsers(users.map(u => 
        u.id === user.id ? { ...u, is_active: newStatus } : u
      ));
      
      // Atualizar usuários filtrados também
      setFilteredUsers(filteredUsers.map(u => 
        u.id === user.id ? { ...u, is_active: newStatus } : u
      ));
      
    } catch (err: any) {
      console.error('Erro ao atualizar status:', err);
      setError(err.message || 'Erro ao atualizar status do usuário');
    }
  };

  // Função para editar usuário
  const handleEditUser = async () => {
    if (!selectedUser) return;
    
    try {
      // Atualizar estado local apenas (simulado)
      setUsers(users.map(u => 
        u.id === selectedUser.id ? selectedUser : u
      ));
      
      // Atualizar usuários filtrados também
      setFilteredUsers(filteredUsers.map(u => 
        u.id === selectedUser.id ? selectedUser : u
      ));
      
      setShowEditUserDialog(false);
      
    } catch (err: any) {
      console.error('Erro ao editar usuário:', err);
      setError(err.message || 'Erro ao editar usuário');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Gerenciamento de Usuários</h2>
        <div className="flex space-x-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
            <Input
              placeholder="Buscar usuários..."
              className="pl-8 w-64"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button onClick={fetchUsers} variant="outline" size="icon" title="Atualizar">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button onClick={() => setShowCreateUserDialog(true)}>
            <UserPlus className="h-4 w-4 mr-2" />
            Novo Usuário
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex justify-between items-center">
            <span>Usuários</span>
            <Badge variant="outline" className="bg-blue-50 text-blue-800 border-blue-300">
              {filteredUsers.length} usuários
            </Badge>
          </CardTitle>
          <CardDescription>
            Gerencie todos os usuários do sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium">Nome</th>
                    <th className="text-left py-3 px-4 font-medium">Email</th>
                    <th className="text-left py-3 px-4 font-medium">Função</th>
                    <th className="text-left py-3 px-4 font-medium">Plano</th>
                    <th className="text-left py-3 px-4 font-medium">Status</th>
                    <th className="text-left py-3 px-4 font-medium">Criado em</th>
                    <th className="text-right py-3 px-4 font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b border-gray-100">
                      <td className="py-3 px-4 font-medium">{user.name}</td>
                      <td className="py-3 px-4 text-gray-600">{user.email}</td>
                      <td className="py-3 px-4">
                        <Badge 
                          variant="outline"
                          className={
                            user.role === 'super_admin' 
                              ? 'bg-purple-100 text-purple-800 border-purple-300' 
                              : user.role === 'admin' 
                                ? 'bg-blue-100 text-blue-800 border-blue-300'
                                : 'bg-gray-100 text-gray-800 border-gray-300'
                          }
                        >
                          {user.role === 'super_admin' 
                            ? 'Super Admin' 
                            : user.role === 'admin' 
                              ? 'Admin' 
                              : 'Cliente'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge 
                          variant="outline"
                          className={
                            user.plan === 'pro' 
                              ? 'bg-blue-100 text-blue-800 border-blue-300' 
                              : user.plan === 'start' 
                                ? 'bg-green-100 text-green-800 border-green-300'
                                : 'bg-gray-100 text-gray-800 border-gray-300'
                          }
                        >
                          {user.plan === 'pro' 
                            ? 'Pro Plus' 
                            : user.plan === 'start' 
                              ? 'Start' 
                              : 'Grátis'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge 
                          variant="outline"
                          className={
                            user.is_active
                              ? 'bg-green-100 text-green-800 border-green-300'
                              : 'bg-red-100 text-red-800 border-red-300'
                          }
                        >
                          {user.is_active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {new Date(user.created_at).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex justify-end space-x-2">
                          <Button 
                            variant="outline" 
                            size="icon"
                            onClick={() => {
                              setSelectedUser(user);
                              setShowEditUserDialog(true);
                            }}
                            title="Editar"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="icon"
                            onClick={() => toggleUserStatus(user)}
                            title={user.is_active ? "Desativar" : "Ativar"}
                            className={
                              user.is_active
                                ? 'text-red-600 border-red-200 hover:bg-red-50'
                                : 'text-green-600 border-green-200 hover:bg-green-50'
                            }
                          >
                            {user.is_active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Diálogo para criar novo usuário */}
      <Dialog open={showCreateUserDialog} onOpenChange={setShowCreateUserDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Criar Novo Usuário</DialogTitle>
            <DialogDescription>
              Preencha os dados para criar um novo usuário no sistema.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Nome
              </Label>
              <Input
                id="name"
                value={newUser.name}
                onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                className="col-span-3"
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="email" className="text-right">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                className="col-span-3"
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="password" className="text-right">
                Senha
              </Label>
              <Input
                id="password"
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                className="col-span-3"
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="role" className="text-right">
                Função
              </Label>
              <Select 
                value={newUser.role} 
                onValueChange={(value) => setNewUser({...newUser, role: value})}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Selecione a função" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client">Cliente</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="plan" className="text-right">
                Plano
              </Label>
              <Select 
                value={newUser.plan} 
                onValueChange={(value) => setNewUser({...newUser, plan: value})}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Selecione o plano" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Grátis</SelectItem>
                  <SelectItem value="start">Start</SelectItem>
                  <SelectItem value="pro">Pro Plus</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateUserDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreateUser}>
              Criar Usuário
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo para editar usuário */}
      <Dialog open={showEditUserDialog} onOpenChange={setShowEditUserDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Usuário</DialogTitle>
            <DialogDescription>
              Atualize os dados do usuário.
            </DialogDescription>
          </DialogHeader>
          
          {selectedUser && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-name" className="text-right">
                  Nome
                </Label>
                <Input
                  id="edit-name"
                  value={selectedUser.name}
                  onChange={(e) => setSelectedUser({...selectedUser, name: e.target.value})}
                  className="col-span-3"
                />
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-email" className="text-right">
                  Email
                </Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={selectedUser.email}
                  disabled
                  className="col-span-3 bg-gray-50"
                />
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-role" className="text-right">
                  Função
                </Label>
                <Select 
                  value={selectedUser.role} 
                  onValueChange={(value) => setSelectedUser({...selectedUser, role: value})}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Selecione a função" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="client">Cliente</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-plan" className="text-right">
                  Plano
                </Label>
                <Select 
                  value={selectedUser.plan} 
                  onValueChange={(value) => setSelectedUser({...selectedUser, plan: value})}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Selecione o plano" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Grátis</SelectItem>
                    <SelectItem value="start">Start</SelectItem>
                    <SelectItem value="pro">Pro Plus</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditUserDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleEditUser}>
              Salvar Alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserManagement;
