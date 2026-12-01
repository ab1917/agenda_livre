# PWA - Compatibilidade com Windows

## 🪟 Progressive Web App no Windows

O **Agenda Livre** é um PWA (Progressive Web App) totalmente compatível com Windows, oferecendo uma experiência nativa em todos os dispositivos Windows.

## ✨ Funcionalidades no Windows

### 🔧 Instalação
- **Microsoft Edge**: Ícone de instalação na barra de endereços
- **Chrome**: Botão "Instalar" no menu ou barra de endereços
- **Microsoft Store**: Compatível para distribuição (futuro)

### 📱 Experiência Nativa
- **Janela própria**: Executa como aplicativo independente
- **Ícone no Menu Iniciar**: Acesso rápido via Windows
- **Barra de tarefas**: Fixar na barra de tarefas
- **Alt+Tab**: Aparece na troca de aplicativos

### 🔔 Notificações
- **Push notifications**: Notificações do sistema Windows
- **Badges**: Contador de notificações no ícone
- **Action Center**: Integração com central de notificações

### ⚡ Performance
- **Cache offline**: Funciona sem internet
- **Startup rápido**: Carregamento instantâneo
- **Background sync**: Sincronização em segundo plano
- **Auto-update**: Atualizações automáticas

## 🎯 Atalhos de Teclado (Windows)

| Atalho | Ação |
|--------|------|
| `Ctrl + N` | Novo agendamento |
| `Ctrl + D` | Dashboard |
| `Ctrl + W` | WhatsApp |
| `F5` | Atualizar |
| `Ctrl + R` | Recarregar |
| `F11` | Tela cheia |

## 🛠️ Configurações Específicas Windows

### Manifest.json
```json
{
  "display": "standalone",
  "orientation": "portrait-primary",
  "theme_color": "#3b82f6",
  "background_color": "#ffffff",
  "scope": "/",
  "start_url": "/auth"
}
```

### Browserconfig.xml
- **Tiles do Windows**: Ícones personalizados
- **Cores do tema**: Integração visual
- **Notificações**: Configuração de polling

## 📊 Compatibilidade de Navegadores

| Navegador | Versão Mínima | Suporte PWA | Instalação |
|-----------|---------------|-------------|------------|
| **Microsoft Edge** | 79+ | ✅ Completo | ✅ Nativo |
| **Chrome** | 73+ | ✅ Completo | ✅ Nativo |
| **Firefox** | 44+ | ⚠️ Parcial | ❌ Não |
| **Opera** | 60+ | ✅ Completo | ✅ Nativo |

## 🔐 Recursos de Segurança

- **HTTPS obrigatório**: Conexão segura
- **Service Worker**: Controle de cache seguro
- **CSP Headers**: Política de segurança de conteúdo
- **Permissions API**: Controle granular de permissões

## 🚀 Como Instalar no Windows

### Via Microsoft Edge:
1. Acesse `https://agendalivre.com`
2. Clique no ícone de instalação (⬇️) na barra de endereços
3. Clique em "Instalar"
4. O app aparecerá no Menu Iniciar

### Via Chrome:
1. Acesse `https://agendalivre.com`
2. Clique nos três pontos (⋮) > "Instalar Agenda Livre"
3. Confirme a instalação
4. Acesse via Menu Iniciar ou Desktop

## 🎨 Integração Visual Windows

### Tiles Dinâmicos
- **Tile pequeno**: 70x70px
- **Tile médio**: 150x150px
- **Tile grande**: 310x150px
- **Tile largo**: 310x310px

### Cores do Sistema
- **Tema claro**: Branco (#ffffff)
- **Tema escuro**: Azul escuro (#1e293b)
- **Accent color**: Azul (#3b82f6)

## 📱 Recursos Mobile-First

Mesmo no Windows, o PWA mantém:
- **Design responsivo**: Adapta-se a qualquer tela
- **Touch support**: Suporte a toque em dispositivos híbridos
- **Gestos**: Navegação por gestos
- **Acessibilidade**: Compatível com leitores de tela

## 🔄 Atualizações Automáticas

- **Background updates**: Atualizações silenciosas
- **Version check**: Verificação automática de versões
- **Cache refresh**: Atualização inteligente do cache
- **User notification**: Notificação de atualizações disponíveis

## 📈 Vantagens do PWA no Windows

### vs. Aplicativo Nativo
- ✅ **Menor tamanho**: ~2MB vs ~50MB+
- ✅ **Atualizações instantâneas**: Sem downloads
- ✅ **Cross-platform**: Mesmo código, múltiplas plataformas
- ✅ **Sem app store**: Instalação direta

### vs. Site Web
- ✅ **Funciona offline**: Cache inteligente
- ✅ **Notificações push**: Engajamento do usuário
- ✅ **Ícone nativo**: Presença no sistema
- ✅ **Performance**: Carregamento mais rápido

## 🛡️ Suporte e Troubleshooting

### Problemas Comuns

**PWA não instala:**
- Verificar se está usando HTTPS
- Confirmar manifest.json válido
- Testar em navegador compatível

**Notificações não funcionam:**
- Verificar permissões do navegador
- Confirmar service worker ativo
- Testar em modo standalone

**Cache não atualiza:**
- Forçar atualização (Ctrl+F5)
- Limpar cache do navegador
- Verificar service worker

### Logs de Debug
```javascript
// Verificar service worker
navigator.serviceWorker.getRegistrations()
  .then(registrations => console.log(registrations));

// Verificar cache
caches.keys()
  .then(cacheNames => console.log(cacheNames));
```

## 🎯 Roadmap Futuro

- [ ] **Microsoft Store**: Submissão para loja oficial
- [ ] **Windows 11 Widgets**: Integração com widgets
- [ ] **Cortana**: Comandos de voz
- [ ] **Windows Hello**: Autenticação biométrica
- [ ] **Timeline**: Integração com linha do tempo

---

**Desenvolvido com ❤️ para Windows**  
*Agenda Livre - PWA de última geração*