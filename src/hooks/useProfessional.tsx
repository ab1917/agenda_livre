import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Professional, Service } from '@/types/professional';
import { toast } from '@/hooks/use-toast';
import { WhatsAppInstanceManager } from '@/utils/whatsappInstanceManager';
import { safeSupabaseCall } from '../utils/networkUtils';

export const useProfessional = () => {
  const { user } = useAuth();
  const [professional, setProfessional] = useState<Professional | null>(null);
  const [teamMembers, setTeamMembers] = useState<Professional[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const validatePlan = (plan: string): 'free' | 'start' | 'pro' | 'pro_plus' | 'super_plus' => {
    const normalized = plan?.toLowerCase();
    if (normalized === 'free') return 'free';
    if (normalized === 'start') return 'start';
    if (normalized === 'pro_plus') return 'pro_plus';
    if (normalized === 'pro') return 'pro';
    if (normalized === 'super_plus') return 'super_plus';
    return 'free';
  };

  useEffect(() => {
    if (user) {
      fetchProfessional();
    }
  }, [user]);

  const fetchProfessional = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('🔍 Buscando perfil profissional para usuário:', user?.id);
      
      // Buscar todos profissionais da conta (admin + staff)
      const { data: professionalsData, error: professionalsError } = await supabase
        .from('professionals')
        .select('*')
        .or(`user_id.eq.${user?.id},owner_user_id.eq.${user?.id}`)
        .eq('is_active', true)
        .order('role', { ascending: false }) // admin primeiro
        .order('name', { ascending: true }); // depois alfabético

      if (professionalsError && professionalsError.code !== 'PGRST116') {
        console.error('❌ Erro ao buscar profissionais:', professionalsError);
        throw professionalsError;
      }

      if (professionalsData && professionalsData.length > 0) {
        console.log('✅ Profissionais encontrados:', professionalsData.length);
        
        // Validar planos de todos profissionais
        const validatedProfessionals = professionalsData.map(p => ({
          ...p,
          plan: validatePlan(p.plan)
        }));
        
        // O admin é sempre o primeiro (role='admin')
        const admin = validatedProfessionals.find(p => p.role === 'admin') || validatedProfessionals[0];
        
        setProfessional(admin);
        setTeamMembers(validatedProfessionals);

        // Buscar serviços da conta (owner_user_id do admin)
        await fetchServices(admin.user_id || admin.id);
      } else {
        console.log('ℹ️ Nenhum perfil profissional encontrado');
        setProfessional(null);
        setTeamMembers([]);
        setServices([]);
      }

    } catch (err: any) {
      console.error('❌ Erro ao buscar dados do profissional:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchServices = async (ownerUserId: string) => {
    try {
      // Buscar serviços por owner_user_id OU por professional_id do profissional admin
      const { data: byOwner } = await safeSupabaseCall(
        () => supabase
          .from('services')
          .select('*')
          .eq('owner_user_id', ownerUserId)
          .eq('is_active', true)
          .order('created_at')
      );

      // Buscar também por professional_id (serviços criados antes do owner_user_id ser implementado)
      const { data: profData } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', ownerUserId)
        .eq('role', 'admin')
        .maybeSingle();

      let allServices = byOwner || [];

      if (profData?.id) {
        const { data: byProfId } = await safeSupabaseCall(
          () => supabase
            .from('services')
            .select('*')
            .eq('professional_id', profData.id)
            .eq('is_active', true)
            .order('created_at')
        );
        // Merge sem duplicatas
        const existingIds = new Set(allServices.map((s: any) => s.id));
        (byProfId || []).forEach((s: any) => {
          if (!existingIds.has(s.id)) allServices.push(s);
        });
      }
      
      console.log('✅ Serviços encontrados:', allServices.length);
      setServices(allServices);
    } catch (err: any) {
      console.error('❌ Erro ao buscar serviços:', err);
      setServices([]);
    }
  };

  const createProfessional = async (data: Partial<Professional>) => {
    try {
      console.log('🔧 Criando perfil profissional com dados:', data);
      
      if (!user?.id) {
        throw new Error('Usuário não encontrado');
      }

      // Verificar se já existe um perfil para evitar duplicatas
      const { data: existingProfessional } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();

      if (existingProfessional) {
        console.log('⚠️ Perfil já existe, buscando o existente');
        await fetchProfessional();
        return;
      }

      // Inserir novo perfil profissional (sempre como admin)
      const { data: newProfessional, error } = await supabase
        .from('professionals')
        .insert([{
          user_id: user.id,
          name: data.name || user?.name || '',
          slug: data.slug || '',
          phone: data.phone || '',
          whatsapp_number: data.whatsapp_number || '',
          address: data.address || '',
          bio: data.bio || '',
          plan: 'free',
          role: 'admin', // Novo campo
          owner_user_id: null, // Admin não tem owner
          display_name: data.name || user?.name || '',
          is_active: true,
          monthly_bookings_count: 0,
          rating: 0,
          review_count: 0,
          is_profile_complete: data.is_profile_complete || false
        }])
        .select()
        .single();

      if (error) {
        console.error('❌ Erro ao criar perfil profissional:', error);
        throw error;
      }

      console.log('✅ Perfil profissional criado com sucesso:', newProfessional);

      const validatedProfessional: Professional = {
        ...newProfessional,
        plan: validatePlan(newProfessional.plan)
      };

      // Criar instância WhatsApp automaticamente
      if (newProfessional.id && data.whatsapp_number) {
        console.log('📱 Criando instância WhatsApp automaticamente...');
        try {
          const instanceResult = await WhatsAppInstanceManager.createInstance({
            professionalId: newProfessional.id,
            professionalName: newProfessional.name
          });
          
          if (instanceResult.success) {
            console.log('✅ Instância WhatsApp criada:', instanceResult.instanceName);
            toast({
              title: "Perfil criado com sucesso!",
              description: "Sua instância WhatsApp foi configurada automaticamente. Você pode conectar seu WhatsApp na seção de Automação.",
            });
          } else {
            console.warn('⚠️ Falha ao criar instância WhatsApp:', instanceResult.error);
            toast({
              title: "Perfil criado!",
              description: "Perfil criado com sucesso, mas houve um problema ao configurar o WhatsApp. Você pode configurar manualmente na seção de Automação.",
              variant: "default"
            });
          }
        } catch (instanceError) {
          console.error('❌ Erro ao criar instância WhatsApp:', instanceError);
          toast({
            title: "Perfil criado!",
            description: "Perfil criado com sucesso. Configure o WhatsApp manualmente na seção de Automação.",
            variant: "default"
          });
        }
      }

      setProfessional(validatedProfessional);
      setTeamMembers([validatedProfessional]); // Novo admin é o único membro inicialmente
      setServices([]); // Novo perfil não tem serviços ainda
      setError(null);
      return validatedProfessional;
    } catch (err: any) {
      console.error('❌ Erro ao criar perfil profissional:', err);
      setError(err.message);
      throw err;
    }
  };

  const updateProfessional = async (data: Partial<Professional>) => {
    try {
      if (!professional) return;

      const { data: updatedProfessional, error } = await supabase
        .from('professionals')
        .update(data)
        .eq('id', professional.id)
        .select()
        .single();

      if (error) throw error;

      const validatedProfessional: Professional = {
        ...updatedProfessional,
        plan: validatePlan(updatedProfessional.plan)
      };

      setProfessional(validatedProfessional);
      return validatedProfessional;
    } catch (err: any) {
      console.error('❌ Erro ao atualizar perfil profissional:', err);
      setError(err.message);
      throw err;
    }
  };

  const createService = async (serviceData: Partial<Service>) => {
    try {
      if (!professional) {
        throw new Error('Perfil profissional não encontrado');
      }

      // Verificar se pode criar serviço (limites do plano)
      if (user?.id) {
        const { data: canCreate, error: limitError } = await supabase.rpc('can_create_service', {
          p_user_id: user.id
        });

        if (limitError) {
          console.error('❌ Erro ao verificar limite de serviços:', limitError);
          // Continuar mesmo com erro na verificação
        } else if (!canCreate) {
          toast({
            title: 'Limite atingido',
            description: 'Você atingiu o limite de serviços do seu plano. Faça upgrade para criar mais serviços.',
            variant: 'destructive',
          });
          throw new Error('Limite de serviços atingido');
        }
      }

      console.log('🔧 Criando serviço:', serviceData);
      console.log('🔍 Usando owner_user_id:', user.id);

      const { data: newService, error } = await safeSupabaseCall(
         () => supabase
           .from('services')
           .insert([{
             owner_user_id: user.id, // Serviços pertencem à conta (admin)
             professional_id: professional.id, // Manter para compatibilidade
             name: serviceData.name,
             description: serviceData.description,
             duration: serviceData.duration,
             price: serviceData.price,
             is_active: true
           }])
           .select()
           .single()
       );

      if (error) {
        console.error('❌ Erro ao criar serviço:', error);
        console.error('❌ Detalhes do erro:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
        throw error;
      }

      console.log('✅ Serviço criado:', newService);

      // Vincular automaticamente ao profissional em service_professionals
      if (newService?.id && professional?.id) {
        const { error: spError } = await supabase
          .from('service_professionals')
          .insert([{ service_id: newService.id, professional_id: professional.id }]);
        if (spError) {
          console.warn('⚠️ Não foi possível vincular serviço ao profissional:', spError.message);
        }
      }

      setServices([...services, newService]);
      toast({
        title: 'Sucesso',
        description: 'Serviço criado com sucesso!',
      });
      return newService;
    } catch (err: any) {
      console.error('❌ Erro ao criar serviço:', err);
      setError(err.message);
      
      // Não mostrar toast duplicado se já foi mostrado o de limite
      if (err.message !== 'Limite de serviços atingido') {
        toast({
          title: 'Erro',
          description: err.message || 'Não foi possível criar o serviço.',
          variant: 'destructive',
        });
      }
      throw err;
    }
  };

  const updateService = async (serviceId: string, data: Partial<Service>) => {
    try {
      const { data: updatedService, error } = await safeSupabaseCall(
        () => supabase
          .from('services')
          .update(data)
          .eq('id', serviceId)
          .select()
          .single()
      );

      if (error) throw error;

      setServices(services.map(s => s.id === serviceId ? updatedService : s));
      toast({
        title: 'Sucesso',
        description: 'Serviço atualizado com sucesso!',
      });
      return updatedService;
    } catch (err: any) {
      console.error('❌ Erro ao atualizar serviço:', err);
      setError(err.message);
      toast({
        title: 'Erro',
        description: err.message || 'Não foi possível atualizar o serviço.',
        variant: 'destructive',
      });
      throw err;
    }
  };

  const deleteService = async (serviceId: string) => {
    try {
      const { error } = await safeSupabaseCall(
        () => supabase
          .from('services')
          .update({ is_active: false })
          .eq('id', serviceId)
      );

      if (error) throw error;

      setServices(services.filter(s => s.id !== serviceId));
      toast({
        title: 'Sucesso',
        description: 'Serviço removido com sucesso!',
      });
    } catch (err: any) {
      console.error('❌ Erro ao deletar serviço:', err);
      setError(err.message);
      toast({
        title: 'Erro',
        description: err.message || 'Não foi possível remover o serviço.',
        variant: 'destructive',
      });
      throw err;
    }
  };

  return {
    professional,
    teamMembers, // Nova propriedade
    services,
    isLoading,
    error,
    createProfessional,
    updateProfessional,
    createService,
    updateService,
    deleteService,
    refetch: fetchProfessional
  };
};
