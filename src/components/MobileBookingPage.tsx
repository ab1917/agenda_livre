import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabasePublic } from '@/integrations/supabase/publicClient';
import { MobileBooking } from './MobileBooking';
import ProfessionalNotFound from '@/components/public/ProfessionalNotFound';
import { Loader2 } from 'lucide-react';

export default function MobileBookingPage() {
  const { slug } = useParams<{ slug: string }>();
  const [professionalExists, setProfessionalExists] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkProfessional = async () => {
      if (!slug) {
        setProfessionalExists(false);
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabasePublic
          .from('professionals')
          .select('id')
          .eq('slug', slug)
          .single();

        if (error || !data) {
          setProfessionalExists(false);
        } else {
          setProfessionalExists(true);
        }
      } catch (error) {
        console.error('Erro ao verificar profissional:', error);
        setProfessionalExists(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkProfessional();
  }, [slug]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (professionalExists === false) {
    return <ProfessionalNotFound />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileBooking slug={slug!} />
    </div>
  );
}