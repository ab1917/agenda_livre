import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PaymentSettingsForm } from '@/components/payment/PaymentSettingsForm';
import { PagBankSettingsForm } from '@/components/payment/PagBankSettingsForm';
import { useAuth } from '@/contexts/AuthContext';
import { supabase as supabaseClient } from '@/integrations/supabase/client';
import { Loader2, CreditCard } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import ResponsiveContainer from './ui/responsive-container';
import AdaptiveHeader from './ui/adaptive-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import '../styles/mobile-responsive.css';

export default function PaymentSettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [professionalId, setProfessionalId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Verificar se o usuário está autenticado
    if (!user) {
      navigate('/login');
      return;
    }

    // Buscar o ID do profissional associado ao usuário
    async function fetchProfessionalId() {
      try {
        const { data, error } = await supabaseClient
          .from('professionals')
          .select('id')
          .eq('user_id', user.id)
          .single();

        if (error) {
          throw error;
        }

        if (!data) {
          toast({
            title: 'Perfil não encontrado',
            description: 'Você precisa completar seu perfil profissional antes de configurar pagamentos.',
            variant: 'destructive'
          });
          navigate('/app/profile');
          return;
        }

        setProfessionalId(data.id);
      } catch (error) {
        console.error('Erro ao buscar perfil profissional:', error);
        toast({
          title: 'Erro',
          description: 'Não foi possível carregar seu perfil profissional.',
          variant: 'destructive'
        });
      } finally {
        setIsLoading(false);
      }
    }

    fetchProfessionalId();
  }, [user, navigate]);

  const handleSaved = () => {
    toast({
      title: 'Configurações salvas',
      description: 'Suas configurações de pagamento foram salvas com sucesso.',
      variant: 'default'
    });
  };

  if (isLoading) {
    return (
      <ResponsiveContainer>
        <div className="mobile-loading">
          <Loader2 className="mobile-loading-spinner" />
          <span className="ml-2 mobile-text-responsive">Carregando...</span>
        </div>
      </ResponsiveContainer>
    );
  }

  if (!professionalId) {
    return (
      <ResponsiveContainer>
        <div className="mobile-card bg-yellow-50 border-l-4 border-yellow-400">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm text-yellow-700 mb-4">
                Você precisa completar seu perfil profissional antes de configurar pagamentos.
              </p>
              <button
                type="button"
                className="mobile-button bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                onClick={() => navigate('/app/profile')}
              >
                Completar Perfil
              </button>
            </div>
          </div>
        </div>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer maxWidth="lg" padding="md">
      <div className="mobile-space-y">
        {/* Header Responsivo */}
        <AdaptiveHeader
          title="Configurações de Pagamento"
          subtitle="Configure suas opções de pagamento"
          icon={CreditCard}
        />

        {/* Abas por provedor */}
        <Tabs defaultValue="mercadopago">
          <TabsList className="w-full">
            <TabsTrigger value="mercadopago" className="flex-1">Mercado Pago</TabsTrigger>
            <TabsTrigger value="pagbank" className="flex-1">PagBank</TabsTrigger>
          </TabsList>
          <TabsContent value="mercadopago" className="mt-4">
            <PaymentSettingsForm professionalId={professionalId} onSaved={handleSaved} />
          </TabsContent>
          <TabsContent value="pagbank" className="mt-4">
            <PagBankSettingsForm professionalId={professionalId} onSaved={handleSaved} />
          </TabsContent>
        </Tabs>
      </div>
    </ResponsiveContainer>
  );
}