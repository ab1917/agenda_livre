# Correções de Layout para iOS Safari

## Problema Identificado

Problemas comuns em aplicações web acessadas pelo Safari no iOS, especialmente ao usar:
- `position: fixed`
- Modais
- Inputs dentro de elementos com `overflow`

O iOS tende a **reservar o espaço para o teclado virtual** assim que um `input` ou `textarea` ganha foco ou está dentro de um modal, mesmo que o teclado ainda não tenha aparecido.

## ✅ Soluções Implementáveis

### 1. **Evitar usar `100vh` diretamente no iOS**

O `100vh` no iOS **não leva em conta** a barra de endereço ou o teclado corretamente.

**Workaround CSS:**
```css
:root {
  --vh: 100%;
}

@media screen and (max-width: 768px) {
  :root {
    --vh: 100vh;
  }
}

/* Em vez de usar 100vh diretamente: */
.height-full {
  height: calc(var(--vh, 1vh) * 100);
}
```

**JavaScript para ajuste dinâmico:**
```javascript
function setViewportHeight() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
}

window.addEventListener('resize', setViewportHeight);
window.addEventListener('orientationchange', setViewportHeight);
setViewportHeight();
```

### 2. **Evitar `position: fixed` dentro de modais no iOS**

Se você estiver usando `position: fixed` dentro do modal (`div` que contém o form), o iOS pode quebrar o layout.

**Solução:**
```css
/* Em vez de position: fixed */
position: absolute;
```

Ou use bibliotecas como `react-modal`, que já contornam essas limitações do iOS.

### 3. **Verificar uso de `overflow: hidden` ou `scroll`**

Evite usar `overflow: hidden` no `body` ou `html` enquanto o modal está aberto. Isso pode forçar o iOS a "reposicionar" a tela incorretamente.

### 4. **Desativar zoom e scroll automático nos campos de input (Safari)**

Em inputs, especialmente `textareas`, defina `font-size` mínimo de `16px` para evitar zoom automático no iOS:

```css
input, textarea {
  font-size: 16px;
}
```

### 💡 Solução alternativa temporária

Se nada funcionar, force o scroll para o topo ao abrir o modal:

```javascript
setTimeout(() => {
  window.scrollTo(0, 0);
}, 50);
```

## Implementação Recomendada

### Para a aplicação Agenda Livre:

1. **Adicionar o CSS de viewport height** no arquivo principal de estilos
2. **Implementar o JavaScript de ajuste** no componente principal da aplicação
3. **Revisar modais existentes** para garantir que não usam `position: fixed` problemático
4. **Verificar font-size dos inputs** para evitar zoom automático
5. **Testar em dispositivos iOS reais** após implementação

## Arquivos que podem precisar de ajustes:

- `src/index.css` ou arquivo principal de estilos
- `src/App.tsx` ou componente principal
- Componentes de modal existentes
- Componentes de formulário

## Status

📋 **DOCUMENTADO** - Aguardando implementação quando necessário

---

**Observação:** Essas correções devem ser implementadas quando problemas de layout no iOS Safari forem reportados pelos usuários.