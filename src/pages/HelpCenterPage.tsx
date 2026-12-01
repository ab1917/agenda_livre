import React from 'react';
import InstitutionalLayout from '@/components/InstitutionalLayout';
import { HelpCircle, Search, Book, MessageSquare, Video } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

const HelpCenterPage = () => {
  return (
    <InstitutionalLayout 
      title="Central de Ajuda" 
      subtitle="Como podemos ajudar você hoje?"
      heroIcon={<HelpCircle className="w-12 h-12 text-blue-600" />}
    >
      {/* Search Bar */}
      <div className="max-w-2xl mx-auto mb-16 relative">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input 
            placeholder="Busque por artigos, tutoriais ou dúvidas..." 
            className="pl-12 py-6 text-lg rounded-xl shadow-sm border-gray-200 focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        <Card className="hover:shadow-md transition-shadow cursor-pointer hover:border-blue-200">
          <CardContent className="p-8 text-center">
            <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Book className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-bold mb-2">Primeiros Passos</h3>
            <p className="text-gray-500 text-sm">Configure sua conta e comece a usar</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow cursor-pointer hover:border-green-200">
          <CardContent className="p-8 text-center">
            <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-lg font-bold mb-2">WhatsApp & Automação</h3>
            <p className="text-gray-500 text-sm">Configurando o bot e mensagens</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow cursor-pointer hover:border-purple-200">
          <CardContent className="p-8 text-center">
            <div className="w-12 h-12 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Video className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="text-lg font-bold mb-2">Tutoriais em Vídeo</h3>
            <p className="text-gray-500 text-sm">Aprenda assistindo passo a passo</p>
          </CardContent>
        </Card>
      </div>

      {/* Popular Articles */}
      <div className="max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold mb-8 text-center">Artigos Populares</h2>
        <div className="space-y-4">
          {[
            "Como integrar meu WhatsApp Business?",
            "Configurando pagamentos via PIX",
            "Como criar um link de agendamento personalizado?",
            "Gerenciando horários de folga e feriados",
            "Como exportar relatórios financeiros?"
          ].map((article, i) => (
            <div key={i} className="bg-white border border-gray-100 p-4 rounded-lg hover:bg-gray-50 cursor-pointer flex justify-between items-center group">
              <span className="text-gray-700 group-hover:text-blue-600">{article}</span>
              <Search className="w-4 h-4 text-gray-300 group-hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all" />
            </div>
          ))}
        </div>
      </div>
    </InstitutionalLayout>
  );
};

export default HelpCenterPage;