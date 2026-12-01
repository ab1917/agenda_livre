import React from 'react';
import InstitutionalLayout from '@/components/InstitutionalLayout';
import { Briefcase, Users, Rocket, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const CareersPage = () => {
  return (
    <InstitutionalLayout 
      title="Carreiras no Você Agenda" 
      subtitle="Junte-se a nós para transformar a vida de milhões de profissionais autônomos"
      heroIcon={<Briefcase className="w-12 h-12 text-blue-600" />}
    >
      {/* Values Section */}
      <div className="mb-20">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Nossos Valores</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-xl font-bold mb-3">Foco no Cliente</h3>
              <p className="text-gray-600">Trabalhamos todos os dias para facilitar a vida dos nossos usuários.</p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Rocket className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold mb-3">Inovação Constante</h3>
              <p className="text-gray-600">Não temos medo de errar para descobrir o novo.</p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold mb-3">Paixão pelo que faz</h3>
              <p className="text-gray-600">Amamos tecnologia e o impacto que ela gera no mundo.</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Open Positions */}
      <div>
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Vagas Abertas</h2>
        <div className="space-y-4 max-w-3xl mx-auto">
          <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col sm:flex-row justify-between items-center hover:border-blue-500 transition-colors">
            <div className="mb-4 sm:mb-0 text-center sm:text-left">
              <h3 className="text-lg font-bold text-gray-900">Desenvolvedor Full Stack Senior</h3>
              <p className="text-gray-600">Remoto • Engenharia</p>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700">Aplicar Agora</Button>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col sm:flex-row justify-between items-center hover:border-blue-500 transition-colors">
            <div className="mb-4 sm:mb-0 text-center sm:text-left">
              <h3 className="text-lg font-bold text-gray-900">Customer Success Manager</h3>
              <p className="text-gray-600">Remoto • Suporte</p>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700">Aplicar Agora</Button>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col sm:flex-row justify-between items-center hover:border-blue-500 transition-colors">
            <div className="mb-4 sm:mb-0 text-center sm:text-left">
              <h3 className="text-lg font-bold text-gray-900">Product Designer</h3>
              <p className="text-gray-600">Remoto • Design</p>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700">Aplicar Agora</Button>
          </div>
        </div>
      </div>
    </InstitutionalLayout>
  );
};

export default CareersPage;