# 🚀 Sistema de Testes WhatsApp - N8N + Evolution API + Supabase

Este conjunto de scripts foi criado para testar e validar o fluxo completo do sistema WhatsApp que integra:
- **N8N** (Automação e workflows)
- **Evolution API** (API do WhatsApp)
- **Supabase** (Banco de dados e proxy)
- **Sistema de Fallback** (Redundância e confiabilidade)

## 📁 Scripts Disponíveis

### 🎬 Scripts Principais

#### 1. `test-menu.cjs` ⭐ **RECOMENDADO**
**Propósito**: Menu interativo principal para todos os testes

**Funcionalidades**:
- Interface amigável para escolher testes
- Execução de qualquer script disponível
- Relatório de status do sistema
- Histórico de execuções da sessão
- Verificação automática de dependências

#### 2. `demo-whatsapp-system.cjs` ⭐ **DEMONSTRAÇÃO COMPLETA**
**Propósito**: Demonstração end-to-end de todo o sistema

**Funcionalidades**:
- Fluxo completo: registro → criação → conexão → mensagens → limpeza
- Sistema de fallback automático
- Simulação realística de uso
- Relatório detalhado em JSON
- Validação de todos os componentes

#### 3. `setup-test-environment.cjs`
**Propósito**: Configuração do ambiente de testes

**Funcionalidades**:
- Configuração interativa de variáveis de ambiente
- Detecção de configurações existentes
- Validação de entradas
- Menu para executar diferentes conjuntos de testes

### 🧪 Scripts de Teste Específicos

#### 4. `run-all-whatsapp-tests.cjs`
**Propósito**: Executa todos os testes de forma organizada

**Funcionalidades**:
- Executa testes com sistema de retry
- Gera relatórios em HTML e JSON
- Fornece resumo detalhado dos resultados
- Inclui recomendações baseadas nas falhas

#### 5. `test-n8n-workflow-specific.cjs`
**Propósito**: Testa especificamente o workflow N8N multi-client

**Funcionalidades**:
- Baseado no arquivo `whatsapp_connection_workflow_multi_client.json`
- Testa webhook multi-client
- Valida sistema de fallback completo
- Simula eventos de webhook

#### 6. `test-whatsapp-fallback-integration.cjs`
**Propósito**: Verifica a integração do sistema de fallback

**Funcionalidades**:
- Acesso direto à Evolution API
- Proxy Supabase Edge Function
- Webhook N8N como último recurso
- Integração com banco Supabase

#### 7. `test-n8n-workflow-integration.cjs`
**Propósito**: Simula integração completa do workflow N8N

**Funcionalidades**:
- Simula criação e obtenção de QR Code
- Testa deleção de instâncias com fallback
- Simula eventos de webhook
- Gera relatórios detalhados

#### 8. `test-n8n-whatsapp-workflow.cjs`
**Propósito**: Testa o workflow N8N WhatsApp multi-client (versão básica)

**Funcionalidades**:
- Criação, atualização e deleção de instâncias
- Simulação de eventos de conexão
- Validação de QR codes

## 🔧 Configuração Inicial

### Método 1: Configuração Automática (Recomendado)

```bash
# Execute o configurador interativo
node setup-test-environment.cjs
```

O script irá:
1. Detectar configurações existentes automaticamente
2. Solicitar as informações necessárias
3. Validar URLs e chaves
4. Salvar em `.env` e `test-config.json`
5. Permitir executar os testes diretamente

### Método 2: Configuração Manual

Crie um arquivo `.env` na raiz do projeto:

```env
# N8N Webhooks
N8N_WEBHOOK_URL=https://seu-n8n.com/webhook/whatsapp-multi-client
N8N_FALLBACK_URL=https://seu-n8n.com/webhook/whatsapp-fallback

# Evolution API
EVOLUTION_API_URL=https://sua-evolution-api.com
EVOLUTION_API_KEY=sua-chave-da-evolution-api

# Supabase
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_ANON_KEY=sua-chave-anonima-supabase
SUPABASE_PROXY_URL=https://seu-projeto.supabase.co/functions/v1/whatsapp-proxy
```

## 🚀 Como Usar

### 🎯 Opção 1: Menu Interativo (Mais Fácil) ⭐
```bash
# Execute o menu principal
node test-menu.cjs

# Escolha uma das opções:
# 1. 🎬 Demonstração Completa do Sistema
# 2. 🔧 Configuração do Ambiente de Teste  
# 3. 🚀 Todos os Testes (Completo)
# 4. 🎯 Teste Específico do Workflow N8N
# 5. 🔄 Teste do Sistema de Fallback
# 6. 🌐 Teste de Integração do Workflow N8N
# 7. 📊 Relatório de Status do Sistema
```

### 🔧 Opção 2: Configuração Automática
```bash
# 1. Execute o configurador
node setup-test-environment.cjs

# 2. Siga as instruções interativas
# 3. Escolha o tipo de teste no menu
```

### 🎬 Opção 3: Demonstração Rápida
```bash
# Execute a demonstração completa do sistema
node demo-whatsapp-system.cjs

# Mostra todo o fluxo funcionando:
# ✅ Configurações → 👤 Registro → 📱 Instância → 
# 🔗 QR Code → 🔄 Conexão → 📨 Mensagens → 🧹 Limpeza
```

## 🚀 Executando os Testes

### Opção 1: Todos os Testes (Recomendado)

```bash
# Executa todos os testes e gera relatório completo
node run-all-whatsapp-tests.cjs
```

**Saída:**
- Relatório HTML: `./test-reports/whatsapp-tests-[timestamp].html`
- Relatório JSON: `./test-reports/whatsapp-tests-[timestamp].json`
- Log detalhado no console

### Opção 2: Testes Específicos

```bash
# Testes específicos do workflow N8N
node test-n8n-workflow-specific.cjs

# Testes do sistema de fallback
node test-whatsapp-fallback-integration.cjs

# Testes básicos de integração
node test-n8n-whatsapp-workflow.cjs
```

### Opção 3: Via Configurador

```bash
# Menu interativo com todas as opções
node setup-test-environment.cjs
```

## 📊 Interpretando os Resultados

### Taxa de Sucesso

- **≥ 80%**: ✅ Sistema funcionando adequadamente
- **60-79%**: ⚠️ Sistema com problemas moderados
- **< 60%**: ❌ Sistema com problemas críticos

### Códigos de Saída

- **0**: Todos os testes passaram (≥ 80% sucesso)
- **1**: Problemas moderados (60-79% sucesso)
- **2**: Problemas críticos (< 60% sucesso)
- **3**: Erro fatal na execução

### Relatórios Gerados

#### Relatório HTML
- Interface visual com gráficos
- Detalhes de cada teste
- Recomendações automáticas
- Tempo de execução e tentativas

#### Relatório JSON
- Dados estruturados para análise
- Informações do ambiente
- Resultados detalhados
- Metadados de execução

## 🔍 Testes Realizados

### 1. Sistema de Fallback

#### Acesso Direto Evolution API
- ✅ Conectividade direta
- ✅ Autenticação com chave API
- ✅ Criação de instâncias
- ✅ Obtenção de QR codes

#### Proxy Supabase Edge Function
- ✅ Conectividade com Supabase
- ✅ Funcionamento do proxy
- ✅ Fallback automático

#### Webhook N8N
- ✅ Webhook acessível
- ✅ Processamento de payloads
- ✅ Resposta adequada

### 2. Workflow N8N Multi-Client

#### Webhook Multi-Instance
- ✅ Recebimento de eventos
- ✅ Roteamento por tipo de evento
- ✅ Processamento de múltiplos clientes

#### Operações CRUD
- ✅ Criação de instâncias com fallback
- ✅ Obtenção de QR codes com fallback
- ✅ Atualização de status
- ✅ Deleção de instâncias com fallback

#### Eventos de Webhook
- ✅ QR Code gerado
- ✅ Conexão estabelecida
- ✅ Mensagens recebidas
- ✅ Desconexões

### 3. Integração Supabase

#### Banco de Dados
- ✅ Conectividade
- ✅ Inserção de dados
- ✅ Consultas
- ✅ Atualizações
- ✅ Deleções

#### Tabela whatsapp_connection
- ✅ Estrutura correta
- ✅ Permissões adequadas
- ✅ Triggers funcionando

## 🛠️ Solução de Problemas

### Problemas Comuns

#### 1. Erro de Conectividade
```
❌ Evolution API direta: Erro - connect ECONNREFUSED
```

**Soluções:**
- Verificar se a Evolution API está rodando
- Validar URL da API
- Verificar firewall/proxy
- Testar conectividade: `curl -I https://sua-evolution-api.com`

#### 2. Erro de Autenticação
```
❌ Evolution API direta: Falhou (401)
```

**Soluções:**
- Verificar chave da API
- Validar permissões da chave
- Regenerar chave se necessário

#### 3. Erro no Supabase
```
❌ Integração Supabase falhou: 403
```

**Soluções:**
- Verificar chave anônima do Supabase
- Validar políticas RLS (Row Level Security)
- Verificar permissões da tabela

#### 4. Webhook N8N Inacessível
```
❌ Webhook N8N: Erro - getaddrinfo ENOTFOUND
```

**Soluções:**
- Verificar se o N8N está rodando
- Validar URL do webhook
- Verificar se o workflow está ativo
- Testar webhook: `curl -X POST https://seu-n8n.com/webhook/test`

### Debug Avançado

#### Logs Detalhados
```bash
# Executar com logs verbosos
DEBUG=* node test-n8n-workflow-specific.cjs
```

#### Teste Individual de Componentes
```bash
# Testar apenas Evolution API
curl -H "apikey: sua-chave" https://sua-evolution-api.com/instance/fetchInstances

# Testar apenas Supabase
curl -H "Authorization: Bearer sua-chave" https://seu-projeto.supabase.co/rest/v1/whatsapp_connection

# Testar apenas N8N
curl -X POST https://seu-n8n.com/webhook/whatsapp-multi-client -d '{"test": true}'
```

## 📈 Monitoramento Contínuo

### Execução Automática

Crie um cron job para executar os testes periodicamente:

```bash
# Executar testes a cada hora
0 * * * * cd /www/wwwroot/agenda_livre && node run-all-whatsapp-tests.cjs >> /var/log/whatsapp-tests.log 2>&1
```

### Integração com CI/CD

```yaml
# .github/workflows/whatsapp-tests.yml
name: WhatsApp System Tests

on:
  schedule:
    - cron: '0 */6 * * *'  # A cada 6 horas
  push:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      - name: Run WhatsApp Tests
        env:
          N8N_WEBHOOK_URL: ${{ secrets.N8N_WEBHOOK_URL }}
          EVOLUTION_API_URL: ${{ secrets.EVOLUTION_API_URL }}
          EVOLUTION_API_KEY: ${{ secrets.EVOLUTION_API_KEY }}
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
        run: node run-all-whatsapp-tests.cjs
```

## 🔒 Segurança

### Proteção de Chaves

- ✅ Nunca commitar chaves no repositório
- ✅ Usar variáveis de ambiente
- ✅ Mascarar chaves nos logs
- ✅ Rotacionar chaves periodicamente

### Ambiente de Teste

- ✅ Usar instâncias de teste separadas
- ✅ Dados fictícios apenas
- ✅ Limpeza automática após testes
- ✅ Isolamento do ambiente de produção

## 📞 Suporte

Para problemas ou dúvidas:

1. Verifique os logs detalhados
2. Execute testes individuais
3. Consulte a documentação das APIs
4. Verifique conectividade de rede
5. Valide configurações

## 🔄 Atualizações

Para manter os testes atualizados:

1. Monitore mudanças nas APIs
2. Atualize URLs e endpoints
3. Valide compatibilidade
4. Execute testes após atualizações
5. Documente mudanças

---

**Criado para o sistema de integração WhatsApp com N8N, Evolution API e Supabase**

*Última atualização: $(date)*