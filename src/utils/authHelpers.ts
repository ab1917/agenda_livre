
import { supabase } from '@/integrations/supabase/client';
import { User } from '@/types/auth';
import { toast } from '@/hooks/use-toast';

export const validatePlan = (plan: string): 'free' | 'start' | 'pro_plus' => {
  if (plan === 'free' || plan === 'start' || plan === 'pro_plus') {
    return plan;
  }
  return 'free';
};

export const generateSlug = (name: string): string => {
  const baseSlug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
  
  // Adicionar timestamp para garantir unicidade
  const timestamp = Date.now().toString(36);
  return `${baseSlug}-${timestamp}`;
};

export const createMissingProfessionalProfile = async (authUser: any, isGoogleUser: boolean = false): Promise<void> => {
  try {
    console.log('🔧 Criando perfil profissional para:', authUser.email);
    
    const userName = authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email.split('@')[0];
    const slug = generateSlug(userName);
    
    const profileData: any = {
      user_id: authUser.id,
      name: userName,
      slug: slug,
      plan: 'free',
      phone: '', // Permitir vazio inicialmente
      address: '', // Permitir vazio inicialmente
      monthly_bookings_count: 0,
      rating: 0,
      review_count: 0,
      // Para usuários Google, marcar como incompleto para forçar o preenchimento do perfil
      is_profile_complete: false,
    };

    // Se for usuário Google, adicionar informações disponíveis
    if (isGoogleUser && authUser.user_metadata) {
      console.log('📝 Adicionando informações do Google ao perfil:', authUser.user_metadata);
      
      // Adicionar avatar se disponível
      if (authUser.user_metadata.avatar_url) {
        profileData.avatar_url = authUser.user_metadata.avatar_url;
      }
      if (authUser.user_metadata.picture) {
        profileData.avatar_url = authUser.user_metadata.picture;
      }
      
      // Adicionar outras informações disponíveis
      if (authUser.user_metadata.full_name) {
        profileData.full_name = authUser.user_metadata.full_name;
      }
    }
    
    const { data: newProfessional, error } = await supabase
      .from('professionals')
      .insert(profileData)
      .select()
      .single();

    if (error) {
      console.error('❌ Erro ao criar perfil profissional:', error);
      throw error;
    } else if (newProfessional) {
      // Garantir que newProfessional não é null antes de usar
      const professionalData = newProfessional;
      console.log('✅ Perfil profissional criado automaticamente:', professionalData);
      
      // Verificar se professionalData tem a propriedade id
      // TypeScript já sabe que professionalData não é null aqui porque verificamos newProfessional acima
      if (professionalData && 'id' in professionalData && typeof professionalData.id === 'string') {
        await createDefaultServices(professionalData.id);
      } else {
        console.warn('⚠️ Perfil profissional criado, mas sem ID válido');
      }
    }
  } catch (error) {
    console.error('❌ Erro na criação automática do perfil:', error);
    throw error;
  }
};

export const createDefaultServices = async (professionalId: string): Promise<void> => {
  try {
    console.log('🔧 Criando serviços padrão para profissional:', professionalId);
    
    const defaultServices = [
      {
        professional_id: professionalId,
        name: 'Consulta Inicial',
        description: 'Primeira consulta para avaliação das necessidades',
        duration: 60,
        price: 150.00,
        is_active: true
      },
      {
        professional_id: professionalId,
        name: 'Consultoria Padrão',
        description: 'Consultoria especializada no seu segmento',
        duration: 90,
        price: 250.00,
        is_active: true
      }
    ];

    // Usar tipagem any para evitar erros de tipagem com o Supabase
    // Isso é seguro porque sabemos que os dados estão no formato correto
    const { data: services, error } = await supabase
      .from('services')
      .insert(defaultServices as any)
      .select();

    if (error) {
      console.error('❌ Erro ao criar serviços padrão:', error);
    } else {
      console.log('✅ Serviços padrão criados:', services);
    }
  } catch (error) {
    console.error('❌ Erro na criação de serviços padrão:', error);
  }
};

export const checkIfProfileIsComplete = (professional: any, isGoogleUser: boolean = false): boolean => {
  if (!professional) return false;
  
  // Confiar na flag do banco como fonte de verdade
  if (professional.is_profile_complete === true) {
    return true;
  }
  
  if (professional.is_profile_complete === false) {
    return false;
  }
  
  // Fallback: verificar campos mínimos se a flag não estiver definida
  const hasName = !!professional.name?.trim();
  const hasSlug = !!professional.slug?.trim();
  
  return hasName && hasSlug;
};
