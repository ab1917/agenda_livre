import React, { useState, useEffect, createContext } from 'react';
import WhatsAppConnectionNew from '@/components/admin/WhatsAppConnectionNew';
import { useAuth, AuthProvider } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

// Componente wrapper que fornece o contexto de autenticação simulado
const TestWhatsAppConnectionWrapper: React.FC = () => {
  return (
    <AuthProvider>
      <TestWhatsAppConnectionContent />
    </AuthProvider>
  );
};

// Componente de conteúdo que usa o contexto de autenticação
const TestWhatsAppConnectionContent: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const checkAuth = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        // Redirecionar para login se não estiver autenticado
        window.location.href = '/login?redirect=/test-whatsapp';
      } else {
        setLoading(false);
      }
    };
    
    checkAuth();
  }, []);
  
  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }
  
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-6">Teste de Conexão WhatsApp</h1>
      <p className="mb-4">Usuário logado: {user?.email}</p>
      <WhatsAppConnectionNew />
    </div>
  );
};

export default TestWhatsAppConnectionWrapper;
