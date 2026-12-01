
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import PublicBooking from '@/components/PublicBooking';
import ProfessionalNotFound from '@/components/public/ProfessionalNotFound';
import DefaultProfessional from '@/components/public/DefaultProfessional';
import { MobileRedirectBanner } from '@/components/MobileRedirectBanner';
import { supabasePublic } from '@/integrations/supabase/publicClient';
import { getProfessionalBySlug } from '@/utils/supabaseHelpers';

const PublicBookingPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const [professionalExists, setProfessionalExists] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Se não houver slug, mostrar a página padrão
    if (!slug) {
      setProfessionalExists(false);
      setIsLoading(false);
      return;
    }

    // Verificar se o profissional existe antes de renderizar o componente de agendamento
    const checkProfessionalExists = async (slug: string) => {
      if (!slug) {
        return { data: null, error: null };
      }

      try {
        console.log('🔍 Verificando se o profissional existe:', slug);
        
        // Usar o helper para buscar o profissional (tenta view pública, tabela direta ou simulação)
        const { data, error } = await getProfessionalBySlug(slug);
        
        // Se encontrou dados, retornar apenas o ID para manter a interface consistente
        if (data) {
          return { data: { id: data.id }, error: null };
        }

        return { data, error };
      } catch (error) {
        console.error('❌ Erro ao verificar profissional:', error);
        return { data: null, error };
      }
    };

    const checkProfessional = async () => {
      try {
        const { data, error } = await checkProfessionalExists(slug);
        
        if (error) {
          console.error('❌ Erro ao verificar profissional:', error);
          setProfessionalExists(false);
        } else if (data) {
          console.log('✅ Profissional encontrado:', data);
          setProfessionalExists(true);
        } else {
          console.log('❌ Profissional não encontrado');
          setProfessionalExists(false);
        }
      } catch (error) {
        console.error('❌ Erro inesperado:', error);
        setProfessionalExists(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkProfessional();
  }, [slug]);

  // Mostrar um indicador de carregamento enquanto verifica o profissional
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-pulse text-gray-500">Carregando...</div>
      </div>
    );
  }

  // Se o profissional não existir, mostrar a página de erro ou a página padrão
  if (professionalExists === false) {
    return (
      <>
        <MobileRedirectBanner />
        {slug ? <ProfessionalNotFound slug={slug} /> : <DefaultProfessional />}
      </>
    );
  }

  // Esta página é pública e não requer autenticação
  return (
    <>
      <MobileRedirectBanner />
      <PublicBooking />
    </>
  );
};

export default PublicBookingPage;
