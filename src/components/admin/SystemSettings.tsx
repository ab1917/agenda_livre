import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Settings, Shield, Server, Globe, RefreshCw, Save, CheckCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/supabaseManager';

interface SystemConfig {
  maintenance_mode: boolean;
  allow_new_registrations: boolean;
  site_name: string;
  contact_email: string;
  support_phone: string;
  privacy_policy: string;
  terms_of_service: string;
  max_file_size: number;
  smtp_host: string;
  smtp_port: number;
  smtp_user: string;
  smtp_password: string;
  smtp_from_email: string;
  smtp_from_name: string;
}

const SystemSettings: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('general');
  
  const [config, setConfig] = useState<SystemConfig>({
    maintenance_mode: false,
    allow_new_registrations: true,
    site_name: 'Você Agenda',
    contact_email: 'contato@agendalivre.com',
    support_phone: '',
    privacy_policy: '',
    terms_of_service: '',
    max_file_size: 5,
    smtp_host: '',
    smtp_port: 587,
    smtp_user: '',
    smtp_password: '',
    smtp_from_email: '',
    smtp_from_name: ''
  });

  // Carregar configurações
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Simular carregamento de configurações
      // Usando valores padrão já definidos no estado inicial
      // Apenas simulando um pequeno delay para mostrar o loading
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Não precisamos fazer nada aqui, já que estamos usando os valores padrão
      // Se quisesse simular configurações diferentes, poderia fazer:
      // setConfig({
      //   ...config,
      //   site_name: 'Você Agenda Pro',
      //   contact_email: 'suporte@agendalivre.com'
      // });
      
    } catch (err: any) {
      console.error('Erro ao carregar configurações:', err);
      setError(err.message || 'Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      // Simular salvamento de configurações
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Configurações já estão atualizadas no estado local
      // Em um ambiente real, aqui seria feita a chamada para o Supabase
      
      setSuccess('Configurações salvas com sucesso!');
      
      // Limpar mensagem de sucesso após 3 segundos
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err: any) {
      console.error('Erro ao salvar configurações:', err);
      setError(err.message || 'Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setConfig(prev => ({ ...prev, [name]: value }));
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setConfig(prev => ({ ...prev, [name]: Number(value) }));
  };

  const handleSwitchChange = (name: string, checked: boolean) => {
    setConfig(prev => ({ ...prev, [name]: checked }));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Configurações do Sistema</h2>
        <div className="flex space-x-2">
          <Button onClick={fetchSettings} variant="outline" title="Atualizar">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          <Button onClick={handleSaveSettings} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </div>
      </div>

      {error && (
        <Alert className="mb-4 bg-red-50 border-red-200">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700">{error}</AlertDescription>
        </Alert>
      )}
      
      {success && (
        <Alert className="mb-4 bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700">{success}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Configurações do Sistema</CardTitle>
          <CardDescription>
            Gerencie as configurações globais do sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid grid-cols-4 mb-8">
                <TabsTrigger value="general">
                  <Settings className="h-4 w-4 mr-2" />
                  Geral
                </TabsTrigger>
                <TabsTrigger value="security">
                  <Shield className="h-4 w-4 mr-2" />
                  Segurança
                </TabsTrigger>
                <TabsTrigger value="email">
                  <Globe className="h-4 w-4 mr-2" />
                  Email
                </TabsTrigger>
                <TabsTrigger value="advanced">
                  <Server className="h-4 w-4 mr-2" />
                  Avançado
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="general" className="space-y-6">
                <div className="grid gap-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="maintenance_mode" className="text-base">Modo de Manutenção</Label>
                      <p className="text-sm text-gray-500">
                        Ativa o modo de manutenção para todos os usuários exceto super admins
                      </p>
                    </div>
                    <Switch
                      id="maintenance_mode"
                      checked={config.maintenance_mode}
                      onCheckedChange={(checked) => handleSwitchChange('maintenance_mode', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="allow_new_registrations" className="text-base">Permitir Novos Registros</Label>
                      <p className="text-sm text-gray-500">
                        Permite que novos usuários se registrem no sistema
                      </p>
                    </div>
                    <Switch
                      id="allow_new_registrations"
                      checked={config.allow_new_registrations}
                      onCheckedChange={(checked) => handleSwitchChange('allow_new_registrations', checked)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="site_name">Nome do Site</Label>
                    <Input
                      id="site_name"
                      name="site_name"
                      value={config.site_name}
                      onChange={handleInputChange}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="contact_email">Email de Contato</Label>
                    <Input
                      id="contact_email"
                      name="contact_email"
                      type="email"
                      value={config.contact_email}
                      onChange={handleInputChange}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="support_phone">Telefone de Suporte</Label>
                    <Input
                      id="support_phone"
                      name="support_phone"
                      value={config.support_phone}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="security" className="space-y-6">
                <div className="grid gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="privacy_policy">Política de Privacidade</Label>
                    <Textarea
                      id="privacy_policy"
                      name="privacy_policy"
                      value={config.privacy_policy}
                      onChange={handleInputChange}
                      rows={8}
                      className="min-h-[200px]"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="terms_of_service">Termos de Serviço</Label>
                    <Textarea
                      id="terms_of_service"
                      name="terms_of_service"
                      value={config.terms_of_service}
                      onChange={handleInputChange}
                      rows={8}
                      className="min-h-[200px]"
                    />
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="email" className="space-y-6">
                <div className="grid gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="smtp_host">Servidor SMTP</Label>
                    <Input
                      id="smtp_host"
                      name="smtp_host"
                      value={config.smtp_host}
                      onChange={handleInputChange}
                      placeholder="smtp.exemplo.com"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="smtp_port">Porta SMTP</Label>
                    <Input
                      id="smtp_port"
                      name="smtp_port"
                      type="number"
                      value={config.smtp_port}
                      onChange={handleNumberChange}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="smtp_user">Usuário SMTP</Label>
                    <Input
                      id="smtp_user"
                      name="smtp_user"
                      value={config.smtp_user}
                      onChange={handleInputChange}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="smtp_password">Senha SMTP</Label>
                    <Input
                      id="smtp_password"
                      name="smtp_password"
                      type="password"
                      value={config.smtp_password}
                      onChange={handleInputChange}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="smtp_from_email">Email de Envio</Label>
                    <Input
                      id="smtp_from_email"
                      name="smtp_from_email"
                      type="email"
                      value={config.smtp_from_email}
                      onChange={handleInputChange}
                      placeholder="noreply@agendalivre.com"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="smtp_from_name">Nome de Envio</Label>
                    <Input
                      id="smtp_from_name"
                      name="smtp_from_name"
                      value={config.smtp_from_name}
                      onChange={handleInputChange}
                      placeholder="Você Agenda"
                    />
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="advanced" className="space-y-6">
                <div className="grid gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="max_file_size">Tamanho Máximo de Arquivo (MB)</Label>
                    <Input
                      id="max_file_size"
                      name="max_file_size"
                      type="number"
                      value={config.max_file_size}
                      onChange={handleNumberChange}
                    />
                  </div>
                  
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
                    <h3 className="text-yellow-800 font-medium mb-2">Área de Configurações Avançadas</h3>
                    <p className="text-yellow-700 text-sm">
                      Esta área contém configurações avançadas que podem afetar o funcionamento do sistema.
                      Tenha cuidado ao modificar estes valores.
                    </p>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SystemSettings;
