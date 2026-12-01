# 🚀 Guia Rápido: Sistema de Cache Otimizado

## ✅ O Que Foi Feito

Implementamos um sistema de cache inteligente que **elimina a necessidade de hard refresh** (Ctrl+Shift+R) após deploys.

---

## 🎯 Como Funciona

### Para Você (Desenvolvedor)

**Antes de cada deploy**:
```bash
cd /www/wwwroot/agenda_livre
npm run build
pm2 restart agenda_livre
```

**Pronto!** Não precisa fazer mais nada. O sistema cuida do resto.

---

### Para os Usuários

**Primeira visita**:
- Baixa todos os assets (normal)
- Assets ficam cacheados por 1 ano

**Próximas visitas**:
- Carregamento instantâneo (assets do cache)
- Apenas `index.html` é buscado na rede (pequeno, rápido)

**Quando há atualização**:
- Após 5 minutos, aparece notificação: "Nova versão disponível"
- Usuário clica "Atualizar"
- Página recarrega automaticamente com nova versão

---

## 🧪 Como Testar

### 1. Verificar Cache Headers

```bash
# Assets devem ter cache de 1 ano
curl -I https://voceagenda.app/assets/index-DWpfmfxl.js | grep cache
# Resultado: cache-control: public, max-age=31536000, immutable ✅

# index.html deve ter no-cache
curl -I https://voceagenda.app/index.html | grep cache
# Resultado: cache-control: no-cache, no-store, must-revalidate ✅

# Service Worker deve ter no-cache
curl -I https://voceagenda.app/sw.js | grep cache
# Resultado: cache-control: no-cache, no-store, must-revalidate ✅
```

### 2. Testar no Navegador

1. Abrir https://voceagenda.app
2. Abrir DevTools (F12) → Network tab
3. Recarregar (F5)
4. Verificar coluna "Size":
   - Assets: `(disk cache)` ou `(memory cache)` ✅
   - index.html: tamanho real (ex: 7.5 KB) ✅

### 3. Testar Atualização

1. Fazer um deploy:
   ```bash
   npm run build
   pm2 restart agenda_livre
   ```

2. Abrir o site em outra aba (já aberta antes do deploy)

3. Aguardar 5 minutos (ou forçar no console):
   ```javascript
   // No console do navegador
   CacheManager.checkForUpdates().then(hasUpdate => {
     console.log('Tem atualização?', hasUpdate);
   });
   ```

4. Deve aparecer toast: "Nova versão disponível"

5. Clicar "Atualizar" → página recarrega

---

## 🔧 Troubleshooting

### Problema: Usuário ainda vê versão antiga

**Solução 1**: Limpar cache manualmente (uma vez)
```javascript
// No console do navegador
await CacheManager.clearAllCache();
location.reload();
```

**Solução 2**: Hard refresh (última vez)
- Windows/Linux: `Ctrl + Shift + R`
- Mac: `Cmd + Shift + R`

Após isso, o sistema de cache automático deve funcionar.

---

### Problema: Toast não aparece

**Verificar**:
1. Service Worker está registrado?
   ```javascript
   // No console
   navigator.serviceWorker.getRegistration().then(reg => {
     console.log('SW registrado:', !!reg);
   });
   ```

2. Há atualização disponível?
   ```javascript
   // No console
   CacheManager.checkForUpdates().then(hasUpdate => {
     console.log('Tem atualização?', hasUpdate);
   });
   ```

---

### Problema: Assets não cacheiam

**Verificar headers**:
```bash
curl -I https://voceagenda.app/assets/[nome-do-asset].js | grep cache
```

Deve retornar: `cache-control: public, max-age=31536000, immutable`

Se não retornar, verificar nginx:
```bash
nginx -t
nginx -s reload
```

---

## 📚 Arquivos Importantes

- **Nginx**: `/www/server/panel/vhost/nginx/voceagenda.app.conf`
- **Service Worker**: `public/sw.js`
- **Cache Manager**: `src/utils/cacheManager.ts`
- **Hook de Versão**: `src/hooks/useVersionCheck.ts`
- **App**: `src/App.tsx`

---

## 🎉 Benefícios

1. ✅ Sem hard refresh necessário
2. ✅ Carregamento instantâneo (assets cacheados)
3. ✅ Atualizações automáticas
4. ✅ Notificação ao usuário
5. ✅ Funciona offline
6. ✅ Menor uso de banda

---

**Implementado em**: 18/03/2026  
**Build**: #72  
**Status**: ✅ Funcionando
