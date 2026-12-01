import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash, Clock, DollarSign, List, Grid, Check } from 'lucide-react';
import { 
  Card, 
  CardHeader, 
  CardContent, 
  Button, 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  Badge,
  Modal,
  Input,
  Alert
} from './ui';
import { useProfessional } from '@/hooks/useProfessional';
import { Service } from '@/types/professional';
import { toast } from '@/hooks/use-toast';

const ServiceManagementNew = () => {
  // Usar o hook useProfessional para gerenciar os serviços
  const { 
    services, 
    createService, 
    updateService, 
    deleteService, 
    professional,
    isLoading 
  } = useProfessional();

  // Estado para controlar a visualização (tabela ou cards)
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentService, setCurrentService] = useState<Service | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration: 30,
    price: 0,
    is_active: true
  });

  const handleOpenModal = (service: Service | null = null) => {
    if (service) {
      setCurrentService(service);
      setFormData({
        name: service.name,
        description: service.description || '',
        duration: service.duration,
        price: service.price,
        is_active: service.is_active
      });
    } else {
      setCurrentService(null);
      setFormData({
        name: '',
        description: '',
        duration: 30,
        price: 0,
        is_active: true
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentService(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    setFormData({
      ...formData,
      [name]: type === 'number' ? parseFloat(value) : value
    });
  };

  const handleStatusChange = (isActive: boolean) => {
    setFormData({
      ...formData,
      is_active: isActive
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (currentService) {
        // Atualizar serviço existente
        await updateService(currentService.id, formData);
        toast({
          title: 'Serviço atualizado',
          description: 'O serviço foi atualizado com sucesso!'
        });
      } else {
        // Adicionar novo serviço
        await createService(formData);
        toast({
          title: 'Serviço criado',
          description: 'O serviço foi criado com sucesso!'
        });
      }
      
      handleCloseModal();
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Ocorreu um erro ao salvar o serviço',
        variant: 'destructive'
      });
    }
  };

  const handleDeleteService = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este serviço?')) {
      try {
        await deleteService(id);
        toast({
          title: 'Serviço excluído',
          description: 'O serviço foi excluído com sucesso!'
        });
      } catch (error: any) {
        toast({
          title: 'Erro',
          description: error.message || 'Ocorreu um erro ao excluir o serviço',
          variant: 'destructive'
        });
      }
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes} min`;
    } else {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}min` : `${hours}h`;
    }
  };

  return (
    <div className="py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Serviços</h1>
          <p className="text-gray-600">Gerencie os serviços oferecidos pelo seu negócio</p>
        </div>
        <Button icon={Plus} onClick={() => handleOpenModal()}>
          Novo Serviço
        </Button>
      </div>

      <Card>
        <CardHeader 
          title="Lista de Serviços" 
          action={
            <div className="flex items-center gap-2">
              <div className="flex border rounded-md overflow-hidden mr-2">
                <Button 
                  variant={viewMode === 'table' ? 'primary' : 'ghost'}
                  size="sm"
                  className="rounded-none"
                  onClick={() => setViewMode('table')}
                >
                  <List className="w-4 h-4 mr-1" />
                  Lista
                </Button>
                <Button 
                  variant={viewMode === 'cards' ? 'primary' : 'ghost'}
                  size="sm"
                  className="rounded-none"
                  onClick={() => setViewMode('cards')}
                >
                  <Grid className="w-4 h-4 mr-1" />
                  Cards
                </Button>
              </div>
              <Input 
                placeholder="Buscar serviço..." 
                size="sm" 
                className="w-64" 
              />
            </div>
          }
        />
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-8">
              <p>Carregando serviços...</p>
            </div>
          ) : services.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">Nenhum serviço cadastrado</p>
              <Button onClick={() => handleOpenModal()} icon={Plus}>
                Adicionar Serviço
              </Button>
            </div>
          ) : viewMode === 'table' ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Duração</TableHead>
                  <TableHead>Preço</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {services.map((service) => (
                  <TableRow key={service.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{service.name}</div>
                        {service.description && (
                          <div className="text-sm text-gray-500 truncate max-w-xs">{service.description}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1 text-gray-500" />
                        {formatDuration(service.duration)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <DollarSign className="w-4 h-4 mr-1 text-gray-500" />
                        {formatCurrency(service.price)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={service.is_active ? 'success' : 'default'}>
                        {service.is_active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          icon={Edit} 
                          onClick={() => handleOpenModal(service)}
                        >
                          Editar
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          icon={Trash} 
                          onClick={() => handleDeleteService(service.id)}
                        >
                          Excluir
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.map((service) => (
                <Card key={service.id} className="overflow-hidden border hover:shadow-md transition-shadow">
                  <div className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-lg">{service.name}</h3>
                      <Badge variant={service.is_active ? 'success' : 'default'}>
                        {service.is_active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </div>
                    
                    {service.description && (
                      <p className="text-gray-600 text-sm mb-3">{service.description}</p>
                    )}
                    
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex items-center text-gray-600">
                        <Clock className="w-4 h-4 mr-1" />
                        <span>{formatDuration(service.duration)}</span>
                      </div>
                      <div className="font-bold text-green-600">
                        {formatCurrency(service.price)}
                      </div>
                    </div>
                    
                    <div className="flex justify-end space-x-2 mt-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        icon={Edit} 
                        onClick={() => handleOpenModal(service)}
                      >
                        Editar
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        icon={Trash} 
                        onClick={() => handleDeleteService(service.id)}
                      >
                        Excluir
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal para adicionar/editar serviço */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal} 
        title={currentService ? 'Editar Serviço' : 'Novo Serviço'}
      >
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <Input 
              label="Nome do Serviço" 
              name="name" 
              value={formData.name} 
              onChange={handleInputChange} 
              fullWidth 
              required
            />
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descrição
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <Input 
                label="Duração (minutos)" 
                name="duration" 
                type="number" 
                value={formData.duration} 
                onChange={handleInputChange} 
                fullWidth 
                required
              />
              
              <Input 
                label="Preço (R$)" 
                name="price" 
                type="number" 
                step="0.01" 
                value={formData.price} 
                onChange={handleInputChange} 
                fullWidth 
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <div className="flex space-x-4">
                <label className="inline-flex items-center">
                  <input
                    type="radio"
                    name="is_active"
                    checked={formData.is_active === true}
                    onChange={() => handleStatusChange(true)}
                    className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">Ativo</span>
                </label>
                <label className="inline-flex items-center">
                  <input
                    type="radio"
                    name="is_active"
                    checked={formData.is_active === false}
                    onChange={() => handleStatusChange(false)}
                    className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">Inativo</span>
                </label>
              </div>
            </div>
          </div>
          
          <div className="mt-6 flex justify-end space-x-3">
            <Button variant="outline" onClick={handleCloseModal}>
              Cancelar
            </Button>
            <Button type="submit">
              {currentService ? 'Salvar Alterações' : 'Adicionar Serviço'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ServiceManagementNew;
