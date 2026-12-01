import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export const SubscriptionSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { fetchSubscription } = useSubscription();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    
    if (!sessionId) {
      toast({
        title: "Erro",
        description: "Parâmetros inválidos. Redirecionando para a página de assinaturas.",
        variant: "destructive",
      });
      navigate('/app/subscription');
      return;
    }

    const verifySession = async () => {
      try {
        // Atualizar os dados da assinatura
        await fetchSubscription();
        setIsLoading(false);
      } catch (error) {
        console.error('Erro ao verificar sessão:', error);
        toast({
          title: "Erro",
          description: "Não foi possível verificar sua assinatura. Por favor, entre em contato com o suporte.",
          variant: "destructive",
        });
        navigate('/app/subscription');
      }
    };

    verifySession();
  }, [searchParams, navigate, toast, fetchSubscription]);

  return (
    <div className="container max-w-4xl mx-auto py-12 px-4">
      <motion.div 
        className="bg-white rounded-xl shadow-lg p-8 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col items-center justify-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
          
          <h1 className="text-3xl font-bold text-gray-900">Assinatura Confirmada!</h1>
          
          <p className="text-lg text-gray-600 max-w-md">
            Sua assinatura foi processada com sucesso. Agora você tem acesso a todos os recursos do seu plano.
          </p>
          
          {isLoading ? (
            <div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <div className="space-y-6 w-full">
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-green-800">
                  Obrigado por assinar o Você Agenda! Seu pagamento foi confirmado e sua assinatura está ativa.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={() => navigate('/app')}
                  variant="default"
                  size="lg"
                >
                  Ir para o Dashboard
                </Button>
                
                <Button 
                  onClick={() => navigate('/app/subscription')}
                  variant="outline"
                  size="lg"
                >
                  Gerenciar Assinatura
                </Button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default SubscriptionSuccessPage;
