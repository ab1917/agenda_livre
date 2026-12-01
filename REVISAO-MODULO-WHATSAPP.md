# Revisão do Módulo WhatsApp - Agenda Livre

## 📋 Visão Geral

Este documento apresenta uma revisão completa do módulo WhatsApp, incluindo a estrutura das tabelas do Supabase, a comunicação do frontend com a API da Evolution, e o sistema de gerenciamento de QR codes.

## 🗄️ Estrutura das Tabelas do Supabase

### 1. Tabela `whatsapp_connection`

**Propósito**: Armazena informações sobre as instâncias do WhatsApp conectadas

**Campos principais**:
- `instance_name` (string): Nome único da instância
- `professional_id` (string): ID do profissional
- `professional_name` (string): Nome do profissional
- `status` (string): Status da conexão (`qr_ready`, `connected`, `disconnected`)
- `phone_number` (string): Número do telefone conectado
- `qr_code` (string): QR code em base64 para conexão
- `evolution_api_url` (string): URL da API Evolution
- `evolution_api_key` (string): Chave de autenticação
- `created_at` (timestamp): Data de criação
- `updated_at` (timestamp): Data da última atualização
- `error_message` (string): Mensagem de erro, se houver

### 2. Tabela `whatsapp_configs`

**Propósito**: Configurações de automação do WhatsApp por profissional

**Campos principais**:
- `professional_id` (string): ID do profissional
- `instance_id` (string): ID da instância WhatsApp
- `is_active` (boolean): Se a automação está ativa
- `confirmation_enabled` (boolean): Se confirmações estão habilitadas
- `reminder_enabled` (boolean): Se lembretes estão habilitados
- `confirmation_delay_minutes` (number): Atraso para envio de confirmação
- `reminder_delay_hours` (number): Atraso para envio de lembrete
- `confirmation_template` (string): Template da mensagem de confirmação
- `reminder_template` (string): Template da mensagem de lembrete
- `webhook_url` (string): URL do webhook para eventos

## 🔧 Componentes do Frontend

### WhatsAppAutomation.tsx

**Localização**: `/src/components/WhatsAppAutomation.tsx`

**Funcionalidades principais**:

1. **Gerenciamento de Conexão**:
   - Exibição do status de conexão
   - Geração e atualização de QR codes
   - Verificação automática do status da instância

2. **Interface de QR Code**:
   - Exibição do QR code quando não conectado
   - Botão "Atualizar QR Code" com função `handleRefreshQR`
   - Salvamento automático do QR code no Supabase

3. **Configurações**:
   - Ativação/desativação da automação
   - Configuração de templates de mensagens
   - Ajuste de delays para confirmação e lembretes

4. **Testes**:
   - Envio de mensagens de teste
   - Verificação de conectividade

### Funções Principais

#### `handleRefreshQR()`
```typescript
const handleRefreshQR = async () => {
  if (!config.instance_id) {
    toast({ title: 'Erro', description: 'Nenhuma instância configurada' });
    return;
  }

  setIsLoading(true);
  try {
    // Usar WhatsAppInstanceManager.refreshQRCode
    const newQrCode = await WhatsAppInstanceManager.refreshQRCode(config.instance_id);
    
    if (newQrCode) {
      setQrCode(newQrCode);
      toast({ title: 'QR Code atualizado', description: 'Escaneie o novo código' });
    } else {
      // Fallback para método antigo
      await getQRCode();
    }
  } catch (error) {
    toast({ title: 'Erro', description: 'Não foi possível atualizar o QR Code' });
  } finally {
    setIsLoading(false);
  }
};
```

#### `checkInstanceStatus()`
- Verifica o status da conexão na Evolution API
- Atualiza o estado local e o banco de dados
- Obtém QR code se necessário

#### `loadWhatsAppConfig()`
- Carrega configurações do Supabase
- Cria configuração padrão se não existir

## 🔄 Sistema de Gerenciamento (WhatsAppInstanceManager)

### Localização
`/src/utils/whatsappInstanceManager.ts`

### Métodos Principais

#### `getQRCode(instanceName: string)`
1. **Verificação no Supabase**: Confirma se a instância existe
2. **Obtenção via Proxy**: Usa `EvolutionApiProxy.getQRCode()`
3. **Salvamento Automático**: Atualiza o QR code na tabela `whatsapp_connection`
4. **Tratamento de Estados**:
   - Se conectado: atualiza status para 'connected'
   - Se QR disponível: salva e retorna o código
   - Se instância não existe: tenta recriar

#### `refreshQRCode(instanceName: string)`
1. **Reinicia a instância**: Chama `refreshInstance()`
2. **Aguarda estabilização**: Delay de 1 segundo
3. **Obtém novo QR**: Chama `getQRCode()`
4. **Retorna resultado**: QR code atualizado ou null

#### `checkConnectionStatus(instanceName: string)`
- Verifica status via Evolution API
- Retorna: `{ connected: boolean, status: string, phoneNumber?: string }`

## 🌐 Integração com Evolution API

### Configuração Atual
- **URL**: `https://evo.ab7digital.com.br`
- **Chave**: `ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj`
- **Proxy**: Supabase Edge Function para contornar CORS

### Endpoints Utilizados
1. `/instance/qrcode/{instanceName}` - Obter QR code
2. `/instance/connect/{instanceName}` - Conectar instância
3. `/instance/connectionState/{instanceName}` - Verificar status
4. `/instance/restart/{instanceName}` - Reiniciar instância

### Sistema de Fallback
Implementado nos workflows do n8n:
1. **Acesso Direto**: Tentativa direta à Evolution API
2. **Proxy Supabase**: Via Edge Function
3. **Webhook n8n**: Fallback final

## 🔄 Fluxo de Atualização do QR Code

### 1. Usuário clica em "Atualizar QR Code"
```mermaid
graph TD
    A[Usuário clica no botão] --> B[handleRefreshQR()]
    B --> C[WhatsAppInstanceManager.refreshQRCode()]
    C --> D[refreshInstance()]
    D --> E[getQRCode()]
    E --> F[EvolutionApiProxy.getQRCode()]
    F --> G[Salvar no Supabase]
    G --> H[Atualizar UI]
```

### 2. Salvamento no Supabase
```sql
UPDATE whatsapp_connection 
SET 
  qr_code = 'base64_qr_code_data',
  status = 'qr_ready',
  updated_at = NOW()
WHERE instance_name = 'prof_xxxxx';
```

### 3. Atualização da Interface
- Estado `qrCode` é atualizado
- Componente re-renderiza com novo QR
- Toast de sucesso é exibido

## 📊 Monitoramento e Logs

### Logs Implementados
- ✅ Início de operações
- 📱 Obtenção de QR codes
- 🔄 Atualizações de status
- ❌ Tratamento de erros
- 💾 Operações no banco de dados

### Eventos Rastreados
- Criação de instâncias
- Conexões/desconexões
- Atualizações de QR code
- Envio de mensagens
- Erros de API

## 🚀 Melhorias Implementadas

### 1. Correção da Chave de API
- ❌ Chave antiga: `evolution123`
- ✅ Chave correta: `ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj`
- 📁 Arquivos atualizados: 5 arquivos JavaScript

### 2. Sistema de Fallback Robusto
- Múltiplos endpoints para QR code
- Recuperação automática de instâncias
- Logs detalhados para debugging

### 3. Integração Completa com Supabase
- Salvamento automático de QR codes
- Sincronização de status
- Histórico de eventos

### 4. Interface Melhorada
- Botão de atualização de QR code
- Feedback visual para usuário
- Tratamento de erros amigável

## 📋 Status Atual

### ✅ Funcionando
- Autenticação com Evolution API
- Geração de QR codes
- Salvamento no Supabase
- Interface de usuário
- Sistema de fallback

### 🔧 Instância do Profissional
- **ID**: `prof_87aebc36_62b9_4481_bb3b_4b997b8149b2`
- **Status**: `open` (conectado)
- **Telefone**: `557998575261@s.whatsapp.net`
- **QR Code**: Não necessário (já conectado)

## 🎯 Próximos Passos

1. **Monitoramento Contínuo**:
   - Verificar logs de erro
   - Monitorar performance da API
   - Acompanhar taxa de sucesso

2. **Melhorias de UX**:
   - Indicador de progresso durante atualização
   - Preview do QR code antes de salvar
   - Histórico de conexões

3. **Segurança**:
   - Rotação periódica de chaves
   - Validação de instâncias
   - Auditoria de acessos

4. **Automação**:
   - Renovação automática de QR codes
   - Reconexão automática
   - Alertas de desconexão

## 📚 Arquivos de Referência

- `src/components/WhatsAppAutomation.tsx` - Interface principal
- `src/utils/whatsappInstanceManager.ts` - Gerenciador de instâncias
- `src/utils/evolutionApiProxy.ts` - Proxy para Evolution API
- `database.types.ts` - Tipos das tabelas Supabase
- `fix_whatsapp_api_key.cjs` - Script de correção da chave
- `SOLUCAO-WHATSAPP-API-KEY.md` - Documentação da solução

---

**Data da Revisão**: $(date)
**Status**: ✅ Módulo funcionando corretamente
**Próxima Revisão**: Recomendada em 30 dias