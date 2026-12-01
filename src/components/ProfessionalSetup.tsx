
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { User, Phone, MapPin, Globe, Check, ArrowRight } from 'lucide-react';
import { useProfessional } from '@/hooks/useProfessional';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';
import { useLocation } from 'react-router-dom';

const ProfessionalSetup = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const isEmailConfirmed = searchParams.get('confirmed') === 'true';
  const isGoogleUser = searchParams.get('provider') === 'google';
  
  // Adicionar um estado para mostrar uma mensagem especial quando o usuário vem da confirmação de e-mail ou login Google
  const [showConfirmationMessage, setShowConfirmationMessage] = useState(isEmailConfirmed || isGoogleUser);
  
  const { user } = useAuth();
  const { professional, createProfessional, updateProfessional, isLoading } = useProfessional();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    phone: '',
    whatsapp_number: '',
    address: '',
    bio: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [justCreated, setJustCreated] = useState(false);

  // Carregar dados do perfil quando o componente for montado ou quando o professional mudar
  useEffect(() => {
    if (professional) {
      console.log('📝 Carregando dados do perfil existente:', professional);
      setFormData({
        name: professional.name || '',
        slug: professional.slug || '',
        phone: professional.phone || '',
        whatsapp_number: professional.whatsapp_number || '',
        address: professional.address || '',
        bio: professional.bio || ''
      });
    } else if (user && !isLoading) {
      // Se não há perfil mas há usuário, usar dados básicos do usuário
      console.log('👤 Usando dados básicos do usuário para inicializar formulário');
      setFormData(prev => ({
        ...prev,
        name: user.name || '',
        slug: prev.slug || generateSlug(user.name || '')
      }));
    }
  }, [professional, user, isLoading]);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  const handleNameChange = (name: string) => {
    setFormData(prev => ({
      ...prev,
      name,
      // Só gerar novo slug se não há perfil existente ou se o slug atual está vazio
      slug: (!professional || !prev.slug) ? generateSlug(name) : prev.slug
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      if (professional) {
        console.log('🔄 Atualizando perfil existente com dados:', formData);
        await updateProfessional(formData);
        toast({
          title: "Perfil atualizado",
          description: "Suas informações foram salvas com sucesso!",
        });
      } else {
        console.log('🆕 Criando novo perfil com dados:', formData);
      const newProfile = await createProfessional({
        ...formData,
        is_profile_complete: true
      });
      setJustCreated(true);
      toast({
        title: "Perfil criado",
        description: "Seu perfil profissional foi criado com sucesso!",
      });
      navigate('/app');
      }
    } catch (error: any) {
      console.error('❌ Erro ao salvar perfil:', error);
      toast({
        title: "Erro ao salvar",
        description: error.message || "Ocorreu um erro ao salvar seu perfil. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const goToDashboard = () => {
    navigate('/app');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    );
  }

  const publicUrl = professional ? `${window.location.origin}/agenda/${professional.slug}` : '';

  return (
    <div className="max-w-2xl mx-auto space-y-6 px-4 py-6 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <User className="w-5 h-5" />
            <span>{professional ? 'Editar Perfil Profissional' : 'Configurar Perfil Profissional'}</span>
          </CardTitle>
          <CardDescription>
            {professional ? 'Atualize suas informações profissionais' : 'Complete seu perfil para começar a receber agendamentos'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {showConfirmationMessage && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md">
              <h3 className="text-green-800 font-medium mb-2">
                {isGoogleUser ? 'Bem-vindo à Você Agenda!' : 'Conta criada com sucesso!'}
              </h3>
              <p className="text-green-700 text-sm">
                {isGoogleUser 
                  ? 'Você se conectou usando sua conta Google. Para começar a usar o sistema, complete seu perfil profissional abaixo.'
                  : 'Seu email foi confirmado. Agora complete seu perfil profissional para começar a receber agendamentos.'}
              </p>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Nome Profissional *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Ex: Safety BR - Consultoria em Segurança"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="slug">Link da Agenda *</Label>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">agendalivre.com/</span>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                  placeholder="safety-br"
                  required
                />
              </div>
              <p className="text-xs text-gray-500">
                Este será o link único da sua agenda que você pode compartilhar com clientes
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Telefone Comercial</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(11) 3456-7890"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    id="whatsapp"
                    value={formData.whatsapp_number}
                    onChange={(e) => setFormData(prev => ({ ...prev, whatsapp_number: e.target.value }))}
                    placeholder="(11) 99999-9999"
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Endereço Comercial</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 text-gray-400 w-4 h-4" />
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Rua Exemplo, 123 - Centro, São Paulo - SP"
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Sobre Sua Empresa</Label>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                placeholder="Descreva seus serviços, especialidades e diferenciais..."
                rows={4}
              />
            </div>

            <div className="space-y-3">
              <Button 
                type="submit" 
                className="w-full bg-green-600 hover:bg-green-700 py-4 sm:py-2"
                disabled={isSaving}
              >
                {isSaving ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Salvando...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <Check className="w-4 h-4" />
                    <span>{professional ? 'Atualizar Perfil' : 'Criar Perfil'}</span>
                  </div>
                )}
              </Button>

              {(professional || justCreated) && (
                <Button 
                  type="button"
                  onClick={goToDashboard}
                  className="w-full bg-blue-600 hover:bg-blue-700 py-4 sm:py-2"
                >
                  <div className="flex items-center space-x-2">
                    <ArrowRight className="w-4 h-4" />
                    <span>Voltar ao Dashboard</span>
                  </div>
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {professional && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Globe className="w-5 h-5" />
              <span>Seu Link de Agendamento Público</span>
            </CardTitle>
            <CardDescription>
              Compartilhe este link com seus clientes para que eles possam agendar consultorias
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 bg-green-50 rounded-lg">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-green-800">
                  Link da sua agenda:
                </p>
                <p className="text-sm text-green-600 font-mono truncate">
                  {publicUrl}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(publicUrl);
                    toast({
                      title: "Link copiado!",
                      description: "O link foi copiado para a área de transferência.",
                    });
                  }}
                >
                  Copiar
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open(publicUrl, '_blank')}
                >
                  Visualizar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProfessionalSetup;
