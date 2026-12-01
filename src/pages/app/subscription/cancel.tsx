import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export const SubscriptionCancelPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="container max-w-4xl mx-auto py-12 px-4">
      <motion.div 
        className="bg-white rounded-xl shadow-lg p-8 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col items-center justify-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center">
            <XCircle className="w-12 h-12 text-red-600" />
          </div>
          
          <h1 className="text-3xl font-bold text-gray-900">Assinatura Cancelada</h1>
          
          <p className="text-lg text-gray-600 max-w-md">
            Você cancelou o processo de assinatura. Não se preocupe, nenhuma cobrança foi realizada.
          </p>
          
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-gray-800">
              Você ainda pode continuar usando os recursos do plano gratuito ou tentar assinar novamente quando desejar.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={() => navigate('/app/subscription')}
              variant="default"
              size="lg"
            >
              Voltar para Planos
            </Button>
            
            <Button 
              onClick={() => navigate('/app')}
              variant="outline"
              size="lg"
            >
              Ir para o Dashboard
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default SubscriptionCancelPage;
