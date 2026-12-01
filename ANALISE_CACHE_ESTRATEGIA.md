# Análise de Cache e Estratégia de Melhoria

## 🔍 Situação Atual

### 1. Service Worker (public/sw.js)
**Problemas identificados:**
- ❌ Cache version usa timestamp → cria novo cache a cada deploy
- ❌ Network First para TUDO → não aproveita cache eficientemente
- ❌ Cacheia apenas 4 arquivos estáticos
- ❌ Não cacheia chunks JS/CSS do Vite (que têm hash no nome)
- ❌ Auto-registra em produção mas sem controle de versão

**Comportamento atual:**
```javascript
const CACHE_VERSION = 'v1-' + new Date().getTime(); // ❌ Muda sempre
```

### 2. Nginx Cache Headers
**Configuração atual:**
```nginx
location = / {
  add_header Cache-Control "no-cache, no-store, must-revalidate" always;
  add_header Pragma "no-cache" always;
  add_header Expires "0" always;
}

location = /index.html {
  add_header Cache-Control "no-cache, no-store, must-revalidate" always;
  add_header Pragma "no-cache" always;
  add_header Expires "0" always;
}

location ^~ / {
  # Sem headers de cache específicos para assets
}
```

**Problemas:**
- ❌ `index.html` com no-cache → correto
- ❌ Assets JS/CSS **SEM cache headers** → navegador decide (geralmente cacheia agressivamente)
- ❌ Não diferencia entre assets com hash (imutáveis) e sem hash

### 3. Vite Build
**Configuração atual:**
```typescript
output: {
  entryFileNames: 'assets/[name]-[hash].js',
  chunkFileNames: 'assets/[name]-[hash].js',
  assetFileNames: 'assets/[name]-[hash].[ext]',
}
```

✅ **Correto**: Todos os assets têm hash → são imutáveis → podem ter cache longo

### 4. CacheManager.ts
**Funcionalidades:**
- ✅ Limpar cache completo
- ✅ Limpar apenas assets
- ✅ Forçar atualização
- ❌ Não é usado automaticamente na aplicação
- ❌ Não detecta novas versões automaticamente

---

## 🎯 Problemas Identificados

### A. Cache Agressivo de Assets
**Sintoma**: Usuário vê código antigo mesmo após deploy
**Causa**: Assets JS/CSS sem headers de cache → navegador cacheia por padrão (heurística)
**Impacto**: Usuários precisam Ctrl+Shift+R para ver mudanças

### B. Service Worker Ineficiente
**Sintoma**: Não aproveita cache, sempre busca na rede
**Causa**: Network First para tudo + cache version muda sempre
**Impacto**: Performance ruim, não funciona offline

### C. Sem Detecção de Versão
**Sintoma**: Usuário não sabe que há nova versão
**Causa**: Sem mecanismo de notificação de atualização
**Impacto**: Usuários ficam em versões antigas

---

## ✅ Solução Proposta

### 1. Nginx: Cache Inteligente por Tipo
```nginx
# index.html: SEMPRE buscar nova versão
location = /index.html {
  add_header Cache-Control "no-cache, no-store, must-revalidate" always;
  add_header Pragma "no-cache" always;
  add_header Expires "0" always;
}

# Assets com hash: Cache LONGO (1 ano)
location ~* ^/assets/.*\.(js|css|woff2?|ttf|eot|svg|png|jpg|jpeg|gif|webp|ico)$ {
  add_header Cache-Control "public, max-age=31536000, immutable" always;
  expires 1y;
}

# Outros assets: Cache MÉDIO (1 dia)
location ~* \.(svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|eot)$ {
  add_header Cache-Control "public, max-age=86400" always;
  expires 1d;
}
```

### 2. Service Worker: Estratégia Híbrida
```javascript
// Versão FIXA (só muda em releases)
const APP_VERSION = '1.0.0';
const CACHE_NAME = `voceagenda-v${APP_VERSION}`;

// Cache First para assets imutáveis (com hash)
// Network First para HTML
// Stale-While-Revalidate para imagens
```

### 3. Detecção Automática de Versão
```typescript
// Em App.tsx ou main.tsx
useEffect(() => {
  const checkVersion = async () => {
    const hasUpdate = await CacheManager.checkForUpdates();
    if (hasUpdate) {
      // Mostrar toast: "Nova versão disponível! Clique para atualizar"
    }
  };
  checkVersion();
  setInterval(checkVersion, 5 * 60 * 1000); // A cada 5min
}, []);
```

### 4. Build Hash no index.html
```html
<!-- Adicionar meta tag com versão do build -->
<meta name="app-version" content="BUILD_HASH" />
```

---

## 📋 Plano de Implementação

### Fase 1: Nginx (Impacto Imediato)
1. Adicionar cache headers para assets com hash (1 ano)
2. Manter no-cache para index.html
3. Cache médio para imagens/fontes sem hash

### Fase 2: Service Worker (Melhor Performance)
1. Versão fixa baseada em package.json
2. Cache First para assets com hash
3. Network First para HTML/API
4. Stale-While-Revalidate para imagens

### Fase 3: Detecção de Versão (UX)
1. Meta tag com build hash no index.html
2. Hook no App.tsx para detectar nova versão
3. Toast com botão "Atualizar agora"
4. Auto-reload após 30s se usuário não interagir

### Fase 4: Otimizações Adicionais
1. Preload de chunks críticos
2. Prefetch de rotas comuns
3. Lazy load de componentes pesados
4. Code splitting mais agressivo

---

## 🚀 Benefícios Esperados

1. **Cache Eficiente**: Assets imutáveis cacheados por 1 ano
2. **Atualizações Rápidas**: index.html sempre fresco → detecta novos assets
3. **Sem Hard Refresh**: Usuário não precisa Ctrl+Shift+R
4. **Performance**: Menos requisições, carregamento mais rápido
5. **Offline**: Service Worker permite uso básico offline
6. **UX**: Notificação quando há nova versão

---

## 📊 Comparação

| Aspecto | Antes | Depois |
|---------|-------|--------|
| Assets JS/CSS | Cache heurístico (imprevisível) | Cache 1 ano (imutável) |
| index.html | no-cache ✅ | no-cache ✅ |
| Detecção de versão | ❌ Nenhuma | ✅ Automática |
| Hard refresh | ✅ Necessário | ❌ Desnecessário |
| Performance | Média | Alta |
| Offline | ❌ Não funciona | ✅ Funciona |

---

## 🔧 Comandos para Aplicar

```bash
# 1. Atualizar nginx
nano /www/server/panel/vhost/nginx/voceagenda.app.conf

# 2. Testar configuração
nginx -t

# 3. Recarregar nginx
nginx -s reload

# 4. Build com nova estratégia
cd /www/wwwroot/agenda_livre
npm run build

# 5. Reiniciar PM2
pm2 restart agenda_livre
```

---

**Próximo passo**: Implementar Fase 1 (Nginx) para resolver o problema imediato de cache.
