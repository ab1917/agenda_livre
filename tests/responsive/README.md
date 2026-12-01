# Testes de Responsividade - VoceAgenda

Este diretório contém testes automatizados E2E para validar a responsividade da aplicação VoceAgenda em múltiplos dispositivos e tamanhos de tela.

## Spec

- **Feature**: mobile-responsive-audit
- **Framework**: Playwright
- **Linguagem**: TypeScript

## Estrutura de Diretórios

```
tests/responsive/
├── utils/                    # Utilitários reutilizáveis
│   ├── viewport.utils.ts     # Gerenciamento de viewports
│   ├── touch.utils.ts        # Validação de touch targets
│   └── measurement.utils.ts  # Medição de elementos e CSS
├── dashboard/                # Testes do Dashboard
├── sidebar/                  # Testes do Sidebar
├── header/                   # Testes do Header
├── forms/                    # Testes de Formulários
├── tables/                   # Testes de Tabelas
├── modals/                   # Testes de Modais
├── calendar/                 # Testes do Calendário
├── config/                   # Testes de Páginas de Configuração
├── media/                    # Testes de Imagens e Mídia
├── typography/               # Testes de Tipografia
├── spacing/                  # Testes de Espaçamento
├── performance/              # Testes de Performance
├── touch-accessibility/      # Testes de Acessibilidade Touch
├── orientation/              # Testes de Orientação
└── example.spec.ts           # Teste de exemplo
```

## Viewports Configurados

Os testes são executados automaticamente em múltiplos viewports:

### Mobile
- **mobile-small**: 320x568px (iPhone SE antigo)
- **mobile-medium**: 375x667px (iPhone padrão)
- **mobile-large**: 414x896px (iPhone Plus)
- **mobile-landscape**: 844x390px (iPhone em landscape)

### Tablet
- **tablet**: 768x1024px (iPad Mini portrait)
- **tablet-landscape**: 1024x768px (iPad Mini landscape)

### Desktop
- **desktop-small**: 1024x768px
- **desktop-large**: 1920x1080px (Full HD)

## Executando os Testes

### Todos os testes
```bash
npm run test:responsive
```

### Com interface visual
```bash
npm run test:responsive:ui
```

### Com navegador visível (headed mode)
```bash
npm run test:responsive:headed
```

### Modo debug
```bash
npm run test:responsive:debug
```

### Ver relatório HTML
```bash
npm run test:responsive:report
```

### Testes por dispositivo
```bash
# Apenas mobile
npm run test:responsive:mobile

# Apenas tablet
npm run test:responsive:tablet

# Apenas desktop
npm run test:responsive:desktop
```

### Testes por componente
```bash
# Dashboard
npm run test:responsive:dashboard

# Sidebar
npm run test:responsive:sidebar

# Header
npm run test:responsive:header
```

### Executar teste específico
```bash
npx playwright test tests/responsive/example.spec.ts
```

### Executar em um viewport específico
```bash
npx playwright test --project=mobile-small
```

## Escrevendo Testes

### Exemplo básico

```typescript
import { test, expect } from '@playwright/test';
import { getViewportSize, isMobile } from './utils/viewport.utils';
import { validateTouchTarget } from './utils/touch.utils';
import { hasHorizontalOverflow } from './utils/measurement.utils';

test.describe('Meu Componente', () => {
  test('deve ser responsivo em mobile', async ({ page }) => {
    await page.goto('/minha-pagina');
    
    const viewport = await getViewportSize(page);
    
    if (isMobile(viewport.width)) {
      // Validações específicas para mobile
      const button = page.locator('button.primary');
      const result = await validateTouchTarget(button);
      expect(result.valid).toBe(true);
    }
  });
  
  test('não deve ter scroll horizontal', async ({ page }) => {
    await page.goto('/minha-pagina');
    const hasOverflow = await hasHorizontalOverflow(page);
    expect(hasOverflow).toBe(false);
  });
});
```

### Usando utilitários

#### Viewport Utils
```typescript
import { 
  getViewportSize, 
  getBreakpointType,
  isMobile,
  isTablet,
  isDesktop,
  rotateScreen 
} from './utils/viewport.utils';

// Detectar tipo de dispositivo
const viewport = await getViewportSize(page);
const breakpoint = getBreakpointType(viewport.width);

// Verificações condicionais
if (isMobile(viewport.width)) {
  // Testes específicos para mobile
}

// Simular rotação
await rotateScreen(page);
```

#### Touch Utils
```typescript
import { 
  validateTouchTarget,
  validateTouchTargetSpacing,
  MIN_TOUCH_TARGET_SIZE 
} from './utils/touch.utils';

// Validar tamanho de touch target
const button = page.locator('button');
const result = await validateTouchTarget(button);
expect(result.valid).toBe(true);

// Validar espaçamento entre elementos
const button1 = page.locator('button').first();
const button2 = page.locator('button').nth(1);
const spacing = await validateTouchTargetSpacing(button1, button2);
expect(spacing.valid).toBe(true);
```

#### Measurement Utils
```typescript
import { 
  hasHorizontalOverflow,
  validateMinFontSize,
  validateMinPadding,
  getGridColumns 
} from './utils/measurement.utils';

// Verificar overflow
const hasOverflow = await hasHorizontalOverflow(page);
expect(hasOverflow).toBe(false);

// Validar tamanho de fonte
const text = page.locator('p');
const fontResult = await validateMinFontSize(text, 14);
expect(fontResult.valid).toBe(true);

// Validar padding
const container = page.locator('.container');
const paddingResult = await validateMinPadding(container, 16);
expect(paddingResult.valid).toBe(true);

// Contar colunas de grid
const grid = page.locator('.grid');
const columns = await getGridColumns(grid);
expect(columns).toBe(4);
```

## Requisitos Validados

Os testes validam os seguintes requisitos da spec:

- **Req 1**: Dashboard Responsivo (1.1-1.8)
- **Req 2**: Sidebar e Navegação (2.1-2.9)
- **Req 3**: Header Responsivo (3.1-3.8)
- **Req 4**: Formulários Responsivos (4.1-4.10)
- **Req 5**: Tabelas Responsivas (5.1-5.8)
- **Req 6**: Modais e Dialogs (6.1-6.8)
- **Req 7**: Calendário Responsivo (7.1-7.8)
- **Req 8**: Páginas de Configuração (8.1-8.8)
- **Req 9**: Imagens e Mídia (9.1-9.8)
- **Req 10**: Tipografia (10.1-10.8)
- **Req 11**: Espaçamento e Layout (11.1-11.8)
- **Req 12**: Performance (12.1-12.8)
- **Req 13**: Acessibilidade Touch (13.1-13.8)
- **Req 14**: Orientação e Rotação (14.1-14.8)
- **Req 15**: Testes e Validação (15.1-15.10)

## Padrões de Teste

### Touch Targets
- Tamanho mínimo: **44x44px**
- Espaçamento mínimo entre elementos: **8px**

### Tipografia
- Corpo de texto: **≥ 14px**
- Labels: **≥ 12px**
- Botões: **≥ 14px**
- Line-height: **≥ 1.5**

### Espaçamento
- Padding nas bordas: **≥ 16px**
- Espaçamento entre elementos interativos: **≥ 8px**
- Margin vertical de seções: **16-24px**
- Padding interno de cards: **12-16px**
- Gap de grids: **12-16px**

### Layout
- Sem scroll horizontal em nenhum viewport
- Grid responsivo: 1 coluna (mobile), 2 colunas (tablet), 4 colunas (desktop)
- Sidebar: oculto (mobile), colapsado (tablet), expandido (desktop)

## CI/CD

Os testes são executados automaticamente:
- Em cada Pull Request
- Antes de cada deploy para produção
- Diariamente em schedule automático

## Relatórios

Após a execução dos testes, relatórios são gerados em:
- **HTML**: `playwright-report/index.html`
- **JSON**: `test-results/results.json`

Para visualizar o relatório HTML:
```bash
npm run test:responsive:report
```

## Troubleshooting

### Testes falhando por timeout
Aumente o timeout no `playwright.config.ts`:
```typescript
timeout: 60 * 1000, // 60 segundos
```

### Servidor não inicia
Verifique se a porta 5173 está disponível:
```bash
lsof -i :5173
```

### Navegadores não instalados
Execute:
```bash
npx playwright install
```

## Contribuindo

Ao adicionar novos testes:
1. Use os utilitários existentes em `utils/`
2. Siga a estrutura de diretórios por componente
3. Adicione comentários explicando o que está sendo testado
4. Referencie os requisitos da spec
5. Execute os testes localmente antes de commitar

## Recursos

- [Documentação do Playwright](https://playwright.dev/)
- [Spec: mobile-responsive-audit](/root/.kiro/specs/mobile-responsive-audit/)
- [WCAG Touch Target Guidelines](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html)
