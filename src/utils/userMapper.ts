
import { supabase } from '@/integrations/supabase/client';
import { User } from '@/types/auth';
import { validatePlan, createMissingProfessionalProfile, checkIfProfileIsComplete } from './authHelpers';
import { toast } from '@/hooks/use-toast';

// No início do arquivo, fora da função mapUserFromAuth
const userCache = new Map();
const professionalCache = new Map();

// Adicionar função para limpar cache
export const clearUserCache = () => {
  console.log('🧹 Limpando cache de usuários...');
  userCache.clear();
  professionalCache.clear();
};

// Adicionar função para remover usuário específico do cache
export const removeUserFromCache = (userId: string) => {
  console.log('🗑️ Removendo usuário do cache:', userId);
  userCache.delete(userId);
  professionalCache.delete(userId);
};

export const mapUserFromAuth = async (authUser: any): Promise<User> => {
  console.log('🔍 Mapeando usuário:', {
    email: authUser.email,
    id: authUser.id,
    provider: authUser.app_metadata?.provider,
    timestamp: new Date().toISOString()
  });
  
  // Verificar cache antes de fazer consultas
  const cachedUser = userCache.get(authUser.id);
  if (cachedUser) {
    console.log('✅ Usuário encontrado no cache:', cachedUser.email);
    return cachedUser;
  }
  
  try {
    // Verificar se é usuário Google
    const isGoogleUser = authUser.app_metadata?.provider === 'google';
    console.log('🔍 Tipo de usuário:', { isGoogleUser, provider: authUser.app_metadata?.provider });

    // Reduzir timeout para 15 segundos para falhar mais rápido
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Timeout na busca do usuário após 15s')), 15000); 
    });

    console.log('🔍 Iniciando consultas paralelas ao banco...');
    const queryStart = Date.now();
    
    // Fazer consultas em paralelo para reduzir o tempo total
    const [userResult, professionalResult] = await Promise.all([
      Promise.race([
        supabase.from('users').select('*').eq('id', authUser.id).maybeSingle(),
        timeoutPromise
      ]),
      Promise.race([
        supabase.from('professionals').select('*').eq('user_id', authUser.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        timeoutPromise
      ])
    ]);
    
    const queryEnd = Date.now();
    console.log(`⏱️ Consultas concluídas em ${queryEnd - queryStart}ms`);

    const { data: userData, error: userError } = userResult as any;
    let { data: professional, error: professionalError } = professionalResult as any;
    
    // Log detalhado dos resultados
    console.log('📊 Resultados das consultas:', {
      userData: !!userData,
      userError: userError?.message,
      professional: !!professional,
      professionalError: professionalError?.message,
      professionalComplete: professional?.is_profile_complete
    });
    
    // Tratar erros e criar usuário se necessário
    if (userError) {
      console.error('❌ Erro ao buscar usuário:', userError);
      // Continuar com o fallback em vez de lançar erro
    }

    if (!userData) {
      console.log('🆕 Usuário não encontrado - criando registro');
      try {
        const { error: createError } = await supabase
          .from('users')
          .insert({
            id: authUser.id,
            email: authUser.email
          });

        if (createError) {
          console.error('❌ Erro ao criar usuário:', createError);
          // Continuar com o fallback em vez de lançar erro
        }
      } catch (error) {
        console.error('❌ Erro ao criar usuário:', error);
        // Continuar com o fallback em vez de lançar erro
      }
    }
    
    // Se não tem perfil profissional e é usuário Google, criar automaticamente
    if (!professional && isGoogleUser) {
      console.log('🔧 Criando perfil automático para usuário Google');
      try {
        await createMissingProfessionalProfile(authUser, true);
        
        // Buscar novamente o perfil criado
        const { data: newProfessional } = await supabase
          .from('professionals')
          .select('*')
          .eq('user_id', authUser.id)
          .single();
        
        if (newProfessional) {
          professional = newProfessional;
        }
      } catch (error) {
        console.error('❌ Erro ao criar perfil automático:', error);
      }
    }
    
    // Usar a função atualizada para verificar perfil completo
    const hasCompleteProfile = checkIfProfileIsComplete(professional, isGoogleUser);
    
    console.log('🔍 Status do perfil:', {
      hasCompleteProfile,
      professionalExists: !!professional,
      requiredFieldsCheck: checkIfProfileIsComplete(professional, isGoogleUser),
      dbFlag: professional?.is_profile_complete
    });
    
    // Construir o objeto User com logs
    const mappedUser = {
      id: authUser.id,
      email: authUser.email!,
      name: authUser.user_metadata?.name || authUser.email!,
      role: authUser.email === 'admin@agenda.demo' ? 'super_admin' : 'client',
      plan: 'free',
      createdAt: authUser.created_at,
      isActive: true,
      hasCompleteProfile: hasCompleteProfile,
      email_confirmed_at: authUser.email_confirmed_at,
      app_metadata: authUser.app_metadata
    } as User;
    
    console.log('✅ Usuário mapeado:', {
      id: mappedUser.id,
      email: mappedUser.email,
      hasCompleteProfile: mappedUser.hasCompleteProfile,
      role: mappedUser.role
    });
    
    // Armazenar no cache antes de retornar
    userCache.set(authUser.id, mappedUser);
    return mappedUser;
    
  } catch (error) {
    console.error('❌ Erro no mapeamento do usuário:', {
      error: error.message,
      stack: error.stack,
      userId: authUser.id,
      email: authUser.email,
      timestamp: new Date().toISOString()
    });
    
    // Retornar usuário básico em caso de erro
    const fallbackUser = {
      id: authUser.id,
      email: authUser.email!,
      name: authUser.user_metadata?.name || authUser.email!,
      role: authUser.email === 'admin@agenda.demo' ? 'super_admin' : 'client',
      plan: 'free',
      createdAt: authUser.created_at,
      isActive: true,
      hasCompleteProfile: true, // Assumir completo no fallback para não redirecionar para setup
      email_confirmed_at: authUser.email_confirmed_at,
      app_metadata: authUser.app_metadata
    } as User;
    
    console.log('🆘 Retornando usuário fallback:', fallbackUser);
    return fallbackUser;
  }
};
