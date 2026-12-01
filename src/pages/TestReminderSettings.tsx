/**
 * Página de teste para as configurações de lembrete
 * 
 * Esta página permite testar os componentes de lembrete
 * com dados simulados.
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TestTube, User, Settings, Eye } from 'lucide-react';
import ReminderSettingsForm from '@/components/reminder/ReminderSettingsForm';
import ReminderSettingsSummary from '@/components/reminder/ReminderSettingsSummary';

// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

const TestReminderSettings: React.FC = () => {
  const [testProfessionalId, setTestProfessionalId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>('form');

  // IDs de teste (você pode usar IDs reais do seu banco)
  const testIds = [
    'test-professional-1',
    'test-professional-2',
    'existing-professional-id' // substitua por um ID real se tiver
  ];

  const handleProfessionalIdChange = (id: string) => {
    setTestProfessionalId(id);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TestTube className="h-6 w-6 text-primary" />
              Teste - Configurações de Lembrete
            </CardTitle>
            <CardDescription>
              Teste os componentes de configuração de lembrete com diferentes cenários
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {/* Seletor de ID do profissional */}
            <div className="space-y-2">
              <Label htmlFor="professional-id">ID do Profissional para Teste</Label>
              <div className="flex gap-2">
                <Input
                  id="professional-id"
                  value={testProfessionalId}
                  onChange={(e) => setTestProfessionalId(e.target.value)}
                  placeholder="Digite um ID de profissional ou use um dos exemplos"
                  className="flex-1"
                />
                <div className="flex gap-1">
                  {testIds.map((id) => (
                    <Button
                      key={id}
                      variant="outline"
                      size="sm"
                      onClick={() => handleProfessionalIdChange(id)}
                    >
                      {id.includes('test') ? 'Teste' : 'Real'}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {/* Instruções */}
            <Alert>
              <User className="h-4 w-4" />
              <AlertDescription>
                <strong>Como testar:</strong>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Digite um ID de profissional (pode ser fictício para teste)</li>
                  <li>Use a aba "Formulário" para testar a interface de configuração</li>
                  <li>Use a aba "Resumo" para ver como as configurações são exibidas</li>
                  <li>Teste diferentes cenários: profissional novo, existente, etc.</li>
                </ul>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Componentes de teste */}
        {testProfessionalId && (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="form" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Formulário Completo
              </TabsTrigger>
              <TabsTrigger value="summary" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Resumo
              </TabsTrigger>
            </TabsList>

            {/* Aba do Formulário */}
            <TabsContent value="form" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Teste do Formulário de Configurações</CardTitle>
                  <CardDescription>
                    Teste completo da interface de configuração de lembretes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ReminderSettingsForm
                    professionalId={testProfessionalId}
                    onSettingsChange={(settings) => {
                      console.log('Configurações alteradas:', settings);
                    }}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Aba do Resumo */}
            <TabsContent value="summary" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Resumo com botão de edição */}
                <Card>
                  <CardHeader>
                    <CardTitle>Resumo com Botão</CardTitle>
                    <CardDescription>
                      Como apareceria no dashboard do profissional
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ReminderSettingsSummary
                      professionalId={testProfessionalId}
                      showEditButton={true}
                      onEditClick={() => {
                        setActiveTab('form');
                        console.log('Botão de edição clicado');
                      }}
                    />
                  </CardContent>
                </Card>

                {/* Resumo sem botão */}
                <Card>
                  <CardHeader>
                    <CardTitle>Resumo Simples</CardTitle>
                    <CardDescription>
                      Versão apenas para visualização
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ReminderSettingsSummary
                      professionalId={testProfessionalId}
                      showEditButton={false}
                    />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        )}

        {/* Informações de debug */}
        {testProfessionalId && (
          <Card>
            <CardHeader>
              <CardTitle>Informações de Debug</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p><strong>ID do Profissional:</strong> {testProfessionalId}</p>
                <p><strong>Aba Ativa:</strong> {activeTab}</p>
                <p><strong>Console:</strong> Abra o console do navegador para ver logs detalhados</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Instruções de teste */}
        <Card>
          <CardHeader>
            <CardTitle>Cenários de Teste Sugeridos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h4 className="font-medium">1. Profissional Novo</h4>
                <p className="text-sm text-muted-foreground">
                  Use um ID fictício (ex: "test-new-professional"). O sistema deve criar configurações padrão automaticamente.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium">2. Configurações Existentes</h4>
                <p className="text-sm text-muted-foreground">
                  Use um ID que já tenha configurações. O sistema deve carregar as configurações existentes.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium">3. Teste de Validação</h4>
                <p className="text-sm text-muted-foreground">
                  Tente inserir dados inválidos (tempos negativos, templates vazios) para testar a validação.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium">4. Teste de Templates</h4>
                <p className="text-sm text-muted-foreground">
                  Edite os templates e use as variáveis disponíveis para ver como funcionam.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TestReminderSettings;