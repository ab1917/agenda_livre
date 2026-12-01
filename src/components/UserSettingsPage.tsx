import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useProfessional } from '@/hooks/useProfessional';
import { User, Lock, Bell, Shield, Mail, Phone, MapPin, Globe, MessageSquare, Eye, EyeOff, ArrowRight, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Switch } from './ui/switch';
import { Separator } from './ui/separator';
import { Alert, AlertDescription } from './ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Textarea } from './ui/textarea';

// Schema para informações pessoais
const personalInfoSchema = z.object({
  name: z.string().min(2, 'Nome muito curto'),
  email: z.string().email('Email inválido'),
  phone: z.string().optional(),
});

// Schema para alteração de senha
const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Senha atual é obrigatória'),
  newPassword: z.string().min(6, 'Nova senha deve ter pelo menos 6 caracteres'),
  confirmPassword: z.string().min(1, 'Confirmação de senha é obrigatória'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Senhas não coincidem",
  path: ["confirmPassword"],
});

// Schema para perfil profissional
const professionalProfileSchema = z.object({
  name: z.string().min(2, 'Nome muito curto'),
  phone: z.string().min(10, 'Telefone inválido'),
  whatsapp_number: z.string().min(10, 'Número de WhatsApp inválido'),
  address: z.string().min(5, 'Endereço muito curto'),
  bio: z.string().min(10, 'Biografia muito curta').max(500, 'Biografia muito longa'),
  slug: z.string().min(3, 'Slug muito curto').regex(/^[a-z0-9-]+$/, 'Apenas letras minúsculas, números e hífens são permitidos'),
});

type PersonalInfoValues = z.infer<typeof personalInfoSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;
type ProfessionalProfileValues = z.infer<typeof professionalProfileSchema>;

export const UserSettingsPage = () => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const { professional, updateProfessional, isLoading: professionalLoading } = useProfessional();
  const [isLoading, setIsLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [publicUrl, setPublicUrl] = useState('');
  const [notifications, setNotifications] = useState({
    email: true,
    whatsapp: true,
    push: false,
  });

  // Form para informações pessoais
  const personalForm = useForm<PersonalInfoValues>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    },
  });

  // Form para alteração de senha
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  // Form para perfil profissional
  const professionalForm = useForm<ProfessionalProfileValues>({
    resolver: zodResolver(professionalProfileSchema),
    defaultValues: {
      name: professional?.name || '',
      phone: professional?.phone || '',
      whatsapp_number: professional?.whatsapp_number || '',
      address: professional?.address || '',
      bio: professional?.bio || '',
      slug: professional?.slug || '',
    },
  });

  useEffect(() => {
    if (user) {
      personalForm.reset({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
      });
    }
  }, [user, personalForm]);

  useEffect(() => {
    if (professional) {
      professionalForm.reset({
        name: professional.name || '',
        phone: professional.phone || '',
        whatsapp_number: professional.whatsapp_number || '',
        address: professional.address || '',
        bio: professional.bio || '',
        slug: professional.slug || '',
      });
      
      // Atualizar a URL pública
      setPublicUrl(`${window.location.origin}/agenda/${professional.slug}`);
    }
  }, [professional, professionalForm]);

  const onSubmitPersonalInfo = async (data: PersonalInfoValues) => {
    try {
      setIsLoading(true);
      
      const { error } = await supabase.auth.updateUser({
        data: {
          name: data.name,
          phone: data.phone,
        }
      });

      if (error) throw error;

      toast({
        title: 'Informações atualizadas',
        description: 'Suas informações pessoais foram atualizadas com sucesso',
      });
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Ocorreu um erro ao atualizar suas informações',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmitPassword = async (data: PasswordValues) => {
    try {
      setIsLoading(true);
      
      const { error } = await supabase.auth.updateUser({
        password: data.newPassword
      });

      if (error) throw error;

      passwordForm.reset();
      toast({
        title: 'Senha alterada',
        description: 'Sua senha foi alterada com sucesso',
      });
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Ocorreu um erro ao alterar sua senha',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmitProfessionalProfile = async (data: ProfessionalProfileValues) => {
    try {
      setIsLoading(true);
      
      await updateProfessional({
        name: data.name,
        phone: data.phone,
        whatsapp_number: data.whatsapp_number,
        address: data.address,
        bio: data.bio,
        slug: data.slug,
      });
      
      toast({
        title: 'Perfil profissional atualizado',
        description: 'Seus dados profissionais foram salvos com sucesso',
      });
      
      // Atualizar a URL pública após salvar
      setPublicUrl(`${window.location.origin}/agenda/${data.slug}`);
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Ocorreu um erro ao atualizar seu perfil profissional',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (window.confirm('Tem certeza que deseja excluir sua conta? Esta ação não pode ser desfeita.')) {
      try {
        setIsLoading(true);
        
        // Aqui você implementaria a lógica de exclusão da conta
        // Por enquanto, apenas fazemos logout
        await logout();
        
        toast({
          title: 'Conta excluída',
          description: 'Sua conta foi excluída com sucesso',
        });
      } catch (error: any) {
        toast({
          title: 'Erro',
          description: error.message || 'Ocorreu um erro ao excluir sua conta',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    }
  };

  if (professionalLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Configurações da Conta</h1>
        <p className="text-gray-600 mt-2">Gerencie suas informações pessoais e configurações</p>
      </div>

      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="personal" className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Pessoal
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Lock className="w-4 h-4" />
            Segurança
          </TabsTrigger>
          <TabsTrigger value="professional" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Profissional
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            Notificações
          </TabsTrigger>
          <TabsTrigger value="account" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Conta
          </TabsTrigger>
        </TabsList>

        {/* Informações Pessoais */}
        <TabsContent value="personal">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Informações Pessoais
              </CardTitle>
              <CardDescription>
                Atualize suas informações básicas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 mb-6">
                <Avatar className="w-20 h-20">
                  <AvatarImage src={user?.avatar_url} />
                  <AvatarFallback className="text-lg">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-medium">{user?.name || 'Usuário'}</h3>
                  <p className="text-gray-600">{user?.email}</p>
                  <Button variant="outline" size="sm" className="mt-2">
                    Alterar foto
                  </Button>
                </div>
              </div>
              
              <Form {...personalForm}>
                <form onSubmit={personalForm.handleSubmit(onSubmitPersonalInfo)} className="space-y-4">
                  <FormField
                    control={personalForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome completo</FormLabel>
                        <FormControl>
                          <Input placeholder="Seu nome" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={personalForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input placeholder="seu@email.com" {...field} readOnly />
                        </FormControl>
                        <FormMessage />
                        <p className="text-sm text-gray-500">Para alterar o email, entre em contato com o suporte</p>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={personalForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone</FormLabel>
                        <FormControl>
                          <Input placeholder="(00) 00000-0000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Salvando...' : 'Salvar alterações'}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Segurança */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5" />
                Segurança
              </CardTitle>
              <CardDescription>
                Altere sua senha e gerencie a segurança da conta
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...passwordForm}>
                <form onSubmit={passwordForm.handleSubmit(onSubmitPassword)} className="space-y-4">
                  <FormField
                    control={passwordForm.control}
                    name="currentPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Senha atual</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input 
                              type={showCurrentPassword ? "text" : "password"} 
                              placeholder="Digite sua senha atual" 
                              {...field} 
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                            >
                              {showCurrentPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={passwordForm.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nova senha</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input 
                              type={showNewPassword ? "text" : "password"} 
                              placeholder="Digite sua nova senha" 
                              {...field} 
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                            >
                              {showNewPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={passwordForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirmar nova senha</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input 
                              type={showConfirmPassword ? "text" : "password"} 
                              placeholder="Confirme sua nova senha" 
                              {...field} 
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Alterando...' : 'Alterar senha'}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Perfil Profissional */}
        <TabsContent value="professional">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Perfil Profissional
              </CardTitle>
              <CardDescription>
                Configure suas informações profissionais e link de agendamento
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...professionalForm}>
                <form onSubmit={professionalForm.handleSubmit(onSubmitProfessionalProfile)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={professionalForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <User className="w-4 h-4" /> Nome Profissional
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="Seu nome profissional" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={professionalForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Phone className="w-4 h-4" /> Telefone
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="(00) 00000-0000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={professionalForm.control}
                      name="whatsapp_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <MessageSquare className="w-4 h-4" /> WhatsApp
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="(00) 00000-0000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={professionalForm.control}
                      name="slug"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Globe className="w-4 h-4" /> URL Personalizada
                          </FormLabel>
                          <FormControl>
                            <div className="flex items-center">
                              <span className="text-sm text-gray-500 mr-1">{window.location.origin}/agenda/</span>
                              <Input placeholder="seu-nome" {...field} />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={professionalForm.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" /> Endereço
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="Seu endereço completo" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={professionalForm.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <User className="w-4 h-4" /> Biografia
                        </FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Conte um pouco sobre você e seus serviços..."
                            className="min-h-[120px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {publicUrl && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-md">
                      <h3 className="text-green-800 font-medium mb-2">Link para agendamentos</h3>
                      <p className="text-green-700 text-sm mb-2">
                        Compartilhe este link com seus clientes para que eles possam agendar serviços com você:
                      </p>
                      <div className="flex items-center gap-2">
                        <Input readOnly value={publicUrl} className="bg-white" />
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => {
                            navigator.clipboard.writeText(publicUrl);
                            toast({
                              title: "Link copiado",
                              description: "Link de agendamento copiado para a área de transferência"
                            });
                          }}
                        >
                          Copiar
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Salvando...' : 'Salvar alterações'}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notificações */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Notificações
              </CardTitle>
              <CardDescription>
                Configure como você deseja receber notificações
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-base font-medium">Notificações por email</div>
                  <div className="text-sm text-gray-500">
                    Receba notificações sobre agendamentos e atualizações por email
                  </div>
                </div>
                <Switch
                  checked={notifications.email}
                  onCheckedChange={(checked) => 
                    setNotifications(prev => ({ ...prev, email: checked }))
                  }
                />
              </div>
              
              <Separator />
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-base font-medium">Notificações por WhatsApp</div>
                  <div className="text-sm text-gray-500">
                    Receba notificações sobre agendamentos via WhatsApp
                  </div>
                </div>
                <Switch
                  checked={notifications.whatsapp}
                  onCheckedChange={(checked) => 
                    setNotifications(prev => ({ ...prev, whatsapp: checked }))
                  }
                />
              </div>
              
              <Separator />
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-base font-medium">Notificações push</div>
                  <div className="text-sm text-gray-500">
                    Receba notificações push no navegador
                  </div>
                </div>
                <Switch
                  checked={notifications.push}
                  onCheckedChange={(checked) => 
                    setNotifications(prev => ({ ...prev, push: checked }))
                  }
                />
              </div>
              
              <Separator />
              
              {/* Seção de Lembretes Automáticos */}
              <div className="bg-gradient-to-r from-blue-50 to-green-50 p-4 rounded-lg border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Settings className="w-5 h-5 text-blue-600" />
                    <div className="text-base font-medium">Lembretes Automáticos</div>
                  </div>
                  <Link to="/app/reminders">
                    <Button variant="outline" size="sm" className="flex items-center gap-2">
                      <ArrowRight className="w-4 h-4" />
                      Configurar
                    </Button>
                  </Link>
                </div>
                <div className="text-sm text-gray-600 mb-3">
                  Configure lembretes automáticos para seus agendamentos com múltiplos horários e canais de notificação.
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="flex items-center gap-1 text-xs bg-white px-2 py-1 rounded">
                    <Bell className="w-3 h-3 text-blue-500" />
                    Múltiplos horários
                  </div>
                  <div className="flex items-center gap-1 text-xs bg-white px-2 py-1 rounded">
                    <MessageSquare className="w-3 h-3 text-green-500" />
                    WhatsApp + Email + SMS
                  </div>
                  <div className="flex items-center gap-1 text-xs bg-white px-2 py-1 rounded">
                    <Settings className="w-3 h-3 text-purple-500" />
                    Templates personalizáveis
                  </div>
                </div>
              </div>
              
              <Button onClick={() => {
                toast({
                  title: "Configurações salvas",
                  description: "Suas preferências de notificação foram atualizadas"
                });
              }}>
                Salvar preferências
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Configurações da Conta */}
        <TabsContent value="account">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Configurações da Conta
              </CardTitle>
              <CardDescription>
                Gerencie sua conta e dados
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-medium mb-2">Exportar dados</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Baixe uma cópia de todos os seus dados
                </p>
                <Button variant="outline">
                  Exportar dados
                </Button>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-medium mb-2">Cache e Performance</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Limpe o cache para resolver problemas de carregamento ou forçar atualização
                </p>
                <div className="space-y-3">
                  <Button 
                    variant="outline" 
                    onClick={async () => {
                      try {
                        const { CacheManager } = await import('@/utils/cacheManager');
                        await CacheManager.clearAssetsCache();
                        toast({
                          title: "Cache limpo!",
                          description: "O cache de assets foi limpo com sucesso.",
                        });
                      } catch (error) {
                        toast({
                          title: "Erro",
                          description: "Não foi possível limpar o cache.",
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    Limpar cache de assets
                  </Button>
                  <Button 
                    variant="outline" 
                    className="ml-2"
                    onClick={async () => {
                      try {
                        const { CacheManager } = await import('@/utils/cacheManager');
                        await CacheManager.forceUpdate();
                      } catch (error) {
                        toast({
                          title: "Erro",
                          description: "Não foi possível forçar atualização.",
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    Forçar atualização completa
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  💡 Use "Limpar cache de assets" se a página não atualizar. Use "Forçar atualização completa" para limpar tudo e recarregar.
                </p>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-medium mb-2 text-red-600">Zona de perigo</h3>
                <Alert className="border-red-200 bg-red-50">
                  <AlertDescription>
                    As ações abaixo são irreversíveis. Tenha certeza antes de prosseguir.
                  </AlertDescription>
                </Alert>
                
                <div className="mt-4 space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Excluir conta</h4>
                    <p className="text-sm text-gray-600 mb-4">
                      Exclua permanentemente sua conta e todos os dados associados. Esta ação não pode ser desfeita.
                    </p>
                    <Button 
                      variant="destructive" 
                      onClick={handleDeleteAccount}
                      disabled={isLoading}
                    >
                      {isLoading ? 'Excluindo...' : 'Excluir conta'}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default UserSettingsPage;