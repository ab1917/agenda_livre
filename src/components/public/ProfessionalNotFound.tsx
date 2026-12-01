import React from 'react';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';

const ProfessionalNotFound: React.FC<{ slug?: string }> = ({ slug }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <Card className="shadow-lg">
          <CardHeader className="bg-orange-50 border-b border-orange-100 text-center">
            <div className="flex justify-center mb-2">
              <AlertTriangle className="h-12 w-12 text-orange-500" />
            </div>
            <CardTitle className="text-xl font-bold text-gray-800">Profissional não encontrado</CardTitle>
          </CardHeader>
          
          <CardContent className="pt-6 pb-6 text-center">
            <p className="text-lg mb-2">
              Não foi possível encontrar um profissional com o identificador{' '}
              <span className="font-semibold">
                {slug || 'especificado'}
              </span>
              .
            </p>
            
            <p className="text-gray-600 mb-6">
              O link que você acessou pode estar incorreto ou o profissional pode não estar mais disponível.
            </p>
            
            <div className="mt-4">
              <Button 
                onClick={() => navigate('/')}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar para a página inicial
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProfessionalNotFound;
