import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

const EmailConfirmation = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isProcessing, setIsProcessing] = useState(true);

  useEffect(() => {
    const processEmailConfirmation = async () => {
      try {
        // Verificar se há parâmetros de erro na URL
        const error = searchParams.get('error');
        const errorDescription = searchParams.get('error_description');
        
        if (error) {
          console.error('❌ Erro na confirmação:', error, errorDescription);
          toast({
            title: "Erro na confirmação",
            description: "Link de confirmação inválido ou expirado. Solicite um novo email de confirmação.",
            variant: "destructive"
          });
          navigate('/login');
          return;
        }

        // Verificar se há token_hash nos parâmetros da URL
        const tokenHash = searchParams.get('token_hash');
        const type = searchParams.get('type');
        
        if (tokenHash && type === 'email') {
          console.log('🔑 Processando confirmação de email com token_hash...');
          
          const { data, error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'email'
          });
          
          if (verifyError) {
            throw verifyError;
          }
          
          if (data.user) {
            console.log('✅ Email confirmado com sucesso');
            toast({
              title: "Email confirmado!",
              description: "Agora complete seu perfil profissional."
            });
            navigate('/setup-profile?confirmed=true');
            return;
          }
        }

        // Verificar se há tokens no hash (fallback para outros fluxos)
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        
        if (accessToken && refreshToken) {
          console.log('🔑 Processando tokens do hash...');
          
          const { data, error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          
          if (sessionError) {
            throw sessionError;
          }
          
          if (data.user) {
            console.log('✅ Sessão estabelecida com sucesso');
            navigate('/setup-profile?confirmed=true');
            return;
          }
        }

        // Se chegou até aqui, verificar se já há uma sessão ativa
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          navigate('/setup-profile?confirmed=true');
        } else {
          navigate('/login');
        }
        
      } catch (error: any) {
        console.error('❌ Erro no processamento:', error);
        toast({
          title: "Erro",
          description: error.message || "Erro ao processar confirmação",
          variant: "destructive"
        });
        navigate('/login');
      } finally {
        setIsProcessing(false);
      }
    };

    processEmailConfirmation();
  }, [navigate, searchParams]);

  if (isProcessing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Confirmando seu email...</p>
        </div>
      </div>
    );
  }

  return null;
};

export default EmailConfirmation;