import { useAuth } from '@/contexts/AuthContext';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useProfessional } from '@/hooks/useProfessional';
import { useNavigate } from 'react-router-dom';
import { User, Phone, MapPin, Globe, MessageSquare, Gift, Copy, Share2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { ReferralService, ReferralCode } from '@/services/ReferralService';

const profileFormSchema = z.object({
  name: z.string().min(2, 'Nome muito curto'),
  email: z.string().email('Email inválido').optional(),
  phone: z.string().min(10, 'Telefone inválido'),
  whatsapp_number: z.string().min(10, 'Número de WhatsApp inválido'),
  address: z.string().min(5, 'Endereço muito curto'),
  bio: z.string().min(10, 'Biografia muito curta').max(500, 'Biografia muito longa'),
  slug: z.string().min(3, 'Slug muito curto').regex(/^[a-z0-9-]+$/, 'Apenas letras minúsculas, números e hífens são permitidos'),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const ProfilePage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { professional, updateProfessional, isLoading } = useProfessional();
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);
  const [publicUrl, setPublicUrl] = useState('');
  const [referralCode, setReferralCode] = useState<ReferralCode | null>(null);
  const [referralLink, setReferralLink] = useState('');

  useEffect(() => {
    if (user?.id) {
      ReferralService.getOrCreateCode(user.id).then((code) => {
        if (code) {
          setReferralCode(code);
          setReferralLink(ReferralService.buildReferralLink(code.code));
        }
      });
    }
  }, [user?.id]);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: professional?.name || user?.name || '',
      email: user?.email || '',
      phone: professional?.phone || '',
      whatsapp_number: professional?.whatsapp_number || '',
      address: professional?.address || '',
      bio: professional?.bio || '',
      slug: professional?.slug || '',
    },
  });

  useEffect(() => {
    if (professional) {
      form.reset({
        name: professional.name || '',
        email: user?.email || '',
        phone: professional.phone || '',
        whatsapp_number: professional.whatsapp_number || '',
        address: professional.address || '',
        bio: professional.bio || '',
        slug: professional.slug || '',
      });
      
      // Atualizar a URL pública
      setPublicUrl(`${window.location.origin}/agenda/${professional.slug}`);
    }
  }, [professional, user, form]);

  const onSubmit = async (data: ProfileFormValues) => {
    try {
      setIsSaving(true);
      
      await updateProfessional({
        name: data.name,
        phone: data.phone,
        whatsapp_number: data.whatsapp_number,
        address: data.address,
        bio: data.bio,
        slug: data.slug,
      });
      
      toast({
        title: 'Perfil atualizado',
        description: 'Seus dados foram salvos com sucesso',
      });
      
      // Atualizar a URL pública após salvar
      setPublicUrl(`${window.location.origin}/agenda/${data.slug}`);
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Ocorreu um erro ao atualizar seu perfil',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <User className="w-5 h-5" />
            <span>Meu Perfil Profissional</span>
          </CardTitle>
          <CardDescription>
            Atualize suas informações profissionais
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <User className="w-4 h-4" /> Nome Completo
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Seu nome" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <User className="w-4 h-4" /> Email
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="seu@email.com" {...field} readOnly />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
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
                  control={form.control}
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
                  control={form.control}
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
                control={form.control}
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
                control={form.control}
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
              
              <div className="flex justify-end gap-2">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-b-transparent"></div>
                      Salvando...
                    </>
                  ) : (
                    'Salvar Alterações'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Card de Indicação */}
      {referralCode && (
        <Card className="mt-6 border-2 border-green-200 bg-gradient-to-br from-green-50 to-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-700">
              <Gift className="w-5 h-5" />
              Indique e Ganhe
            </CardTitle>
            <CardDescription>
              Compartilhe seu link exclusivo. Quem se cadastrar pelo seu link ganha{' '}
              <strong>{ReferralService.getDiscountPercent()}% de desconto</strong> na ativação dos planos Start ou Pro.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-gray-500 mb-1">Seu código de indicação</p>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-white border border-green-300 rounded-md px-3 py-2 font-mono font-bold text-green-700 text-lg tracking-widest">
                  {referralCode.code}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-green-300 text-green-700 hover:bg-green-50"
                  onClick={() => {
                    navigator.clipboard.writeText(referralCode.code);
                    toast({ title: 'Código copiado!' });
                  }}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div>
              <p className="text-xs text-gray-500 mb-1">Link de indicação</p>
              <div className="flex items-center gap-2">
                <Input readOnly value={referralLink} className="bg-white text-sm" />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-green-300 text-green-700 hover:bg-green-50 flex-shrink-0"
                  onClick={() => {
                    navigator.clipboard.writeText(referralLink);
                    toast({ title: 'Link copiado!', description: 'Compartilhe com seus colegas.' });
                  }}
                >
                  <Copy className="w-4 h-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="bg-green-600 hover:bg-green-700 text-white flex-shrink-0"
                  onClick={() => {
                    const text = `Experimente o Você Agenda! Use meu link e ganhe ${ReferralService.getDiscountPercent()}% de desconto no plano Start ou Pro: ${referralLink}`;
                    if (navigator.share) {
                      navigator.share({ title: 'Você Agenda', text, url: referralLink });
                    } else {
                      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                    }
                  }}
                >
                  <Share2 className="w-4 h-4 mr-1" />
                  Compartilhar
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-600 bg-white rounded-md px-3 py-2 border border-gray-100">
              <Gift className="w-4 h-4 text-green-500 flex-shrink-0" />
              <span>Indicações realizadas: <strong>{referralCode.uses_count}</strong></span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
