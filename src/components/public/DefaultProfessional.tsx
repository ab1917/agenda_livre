import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, UserPlus, Users } from 'lucide-react';

const DefaultProfessional: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <Card className="shadow-lg">
          <CardHeader className="bg-blue-50 border-b border-blue-100 text-center">
            <div className="flex justify-center mb-2">
              <Calendar className="h-12 w-12 text-blue-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-800">Bem-vindo ao Você Agenda</CardTitle>
          </CardHeader>
          
          <CardContent className="pt-6 pb-6">
            <div className="text-center mb-8">
              <p className="text-lg mb-4">
                Para agendar um horário, selecione um dos nossos profissionais disponíveis:
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all">
                <CardContent className="p-4 flex items-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mr-4">
                    <UserPlus className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-lg">Carlos Oliveira</h3>
                    <p className="text-gray-600 text-sm">Especialista em cortes masculinos</p>
                  </div>
                </CardContent>
                <div className="px-4 pb-4">
                  <Button 
                    className="w-full" 
                    onClick={() => window.location.href = '/agenda/carlos-oliveira'}
                  >
                    Ver agenda
                  </Button>
                </div>
              </Card>
              
              <Card className="border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all">
                <CardContent className="p-4 flex items-center">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mr-4">
                    <UserPlus className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-lg">Ana Souza</h3>
                    <p className="text-gray-600 text-sm">Especialista em tratamentos capilares</p>
                  </div>
                </CardContent>
                <div className="px-4 pb-4">
                  <Button 
                    className="w-full" 
                    onClick={() => window.location.href = '/agenda/ana-souza'}
                  >
                    Ver agenda
                  </Button>
                </div>
              </Card>
            </div>
            
            <div className="mt-8 text-center">
              <p className="text-gray-600 mb-4">
                Não encontrou o profissional que procurava?
              </p>
              <Button 
                variant="outline"
                onClick={() => window.location.href = '/'}
                className="flex items-center gap-2"
              >
                <Users className="h-4 w-4" />
                Ver todos os profissionais
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DefaultProfessional;
