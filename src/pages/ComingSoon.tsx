import React from 'react';
import InstitutionalLayout from '@/components/InstitutionalLayout';
import { Construction, Rocket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

const ComingSoon = () => {
  const navigate = useNavigate();

  return (
    <InstitutionalLayout
      title="Em Construção"
      subtitle="Estamos trabalhando nesta funcionalidade"
      heroIcon={<Construction className="w-12 h-12 text-blue-600" />}
    >
      <div className="min-h-[40vh] flex flex-col items-center justify-center px-4 text-center">
        <div className="relative mb-8">
          <div className="absolute inset-0 flex items-center justify-center opacity-10">
            <Rocket className="w-64 h-64 text-blue-600" />
          </div>
          <div className="relative z-10 bg-white p-6 rounded-full shadow-xl inline-block border-2 border-gray-100">
            <Construction className="w-12 h-12 text-blue-600" />
          </div>
        </div>

        <div className="space-y-4 relative z-10 max-w-2xl">
          <h2 className="text-3xl font-bold text-gray-900 tracking-tight">
            Em breve uma novidade incrível
          </h2>
          <p className="text-lg text-gray-600">
            Nossa equipe de engenharia está trabalhando duro para trazer esta funcionalidade para você. 
            Fique ligado para novidades!
          </p>
        </div>

        <div className="pt-8 relative z-10">
          <Button 
            onClick={() => navigate('/')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 rounded-xl text-lg shadow-lg hover:shadow-xl transition-all duration-300"
          >
            Voltar para o Início
          </Button>
        </div>
      </div>
    </InstitutionalLayout>
  );
};

export default ComingSoon;