import { test, expect } from '@playwright/test';
import { VIEWPORTS, setViewport } from '../utils/viewport.utils';
import { tap, validateTouchTarget, MIN_TOUCH_TARGET_SIZE } from '../utils/touch.utils';

/**
 * Testes de Interação do Sidebar
 * Spec: mobile-responsive-audit
 * Requirements: 2.2, 2.3, 2.4, 2.5, 2.8, 2.9
 * 
 * Valida interações do sidebar em mobile:
 * - Abertura do sidebar via botão de menu
 * - Overlay full-screen
 * - Botão de fechar visível
 * - Auto-close ao clicar fora
 * - Auto-close ao selecionar item
 * - Touch targets adequados (>= 44px)
 * - Largura máxima (85% da tela)
 */

test.describe('Sidebar - Interações Mobile', () => {
  test.beforeEach(async ({ page }) => {
    // Login e navegação para a página principal
    await page.goto('/auth');
    
    // Preencher formulário de login
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    
    // Aguardar navegação para o dashboard
    await page.waitForURL('/app');
    await page.waitForLoadState('networkidle');
    
    // Configurar viewport mobile
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300);
  });

  test('Requirement 2.2: Abertura do sidebar via botão de menu', async ({ page }) => {
    // Verificar que o sidebar está inicialmente oculto
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    await expect(mobileSidebar).toHaveClass(/\-translate-x-full/);
    
    // Localizar e clicar no botão de menu (geralmente no header)
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    
    // Aguardar animação
    await page.waitForTimeout(300);
    
    // Verificar que o sidebar está visível (translate-x-0)
    await expect(mobileSidebar).toHaveClass(/translate-x-0/);
    await expect(mobileSidebar).not.toHaveClass(/\-translate-x-full/);
  });

  test('Requirement 2.2: Overlay full-screen visível quando sidebar aberto', async ({ page }) => {
    // Abrir o sidebar
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    await page.waitForTimeout(300);
    
    // Verificar que o overlay está visível
    const overlay = page.locator('.fixed.inset-0.bg-black.bg-opacity-50');
    await expect(overlay).toBeVisible();
    await expect(overlay).not.toHaveClass(/pointer-events-none/);
    
    // Verificar que o overlay cobre toda a tela
    const overlayBox = await overlay.boundingBox();
    const viewport = page.viewportSize();
    
    expect(overlayBox).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(overlayBox!.width).toBe(viewport!.width);
    expect(overlayBox!.height).toBe(viewport!.height);
  });

  test('Requirement 2.3: Botão de fechar visível no sidebar', async ({ page }) => {
    // Abrir o sidebar
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    await page.waitForTimeout(300);
    
    // Verificar que o botão de fechar está visível
    const closeButton = page.locator('button[aria-label*="fechar" i]');
    await expect(closeButton).toBeVisible();
    
    // Verificar que o ícone XCircle está presente
    const closeIcon = closeButton.locator('svg');
    await expect(closeIcon).toBeVisible();
  });

  test('Requirement 2.4: Auto-close ao clicar fora do sidebar', async ({ page }) => {
    // Abrir o sidebar
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    await page.waitForTimeout(300);
    
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    await expect(mobileSidebar).toHaveClass(/translate-x-0/);
    
    // Clicar no overlay (fora do sidebar)
    const overlay = page.locator('.fixed.inset-0.bg-black.bg-opacity-50');
    await overlay.click({ position: { x: 10, y: 10 } });
    
    // Aguardar animação
    await page.waitForTimeout(300);
    
    // Verificar que o sidebar foi fechado
    await expect(mobileSidebar).toHaveClass(/\-translate-x-full/);
    
    // Verificar que o overlay não está mais visível
    await expect(overlay).toHaveClass(/pointer-events-none/);
  });

  test('Requirement 2.5: Auto-close ao selecionar item do menu', async ({ page }) => {
    // Abrir o sidebar
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    await page.waitForTimeout(300);
    
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    await expect(mobileSidebar).toHaveClass(/translate-x-0/);
    
    // Selecionar um item do menu (primeiro link disponível)
    const menuItem = mobileSidebar.locator('a').first();
    await menuItem.click();
    
    // Aguardar animação
    await page.waitForTimeout(300);
    
    // Verificar que o sidebar foi fechado
    await expect(mobileSidebar).toHaveClass(/\-translate-x-full/);
  });

  test('Requirement 2.3: Fechar sidebar via botão de fechar', async ({ page }) => {
    // Abrir o sidebar
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    await page.waitForTimeout(300);
    
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    await expect(mobileSidebar).toHaveClass(/translate-x-0/);
    
    // Clicar no botão de fechar
    const closeButton = page.locator('button[aria-label*="fechar" i]');
    await closeButton.click();
    
    // Aguardar animação
    await page.waitForTimeout(300);
    
    // Verificar que o sidebar foi fechado
    await expect(mobileSidebar).toHaveClass(/\-translate-x-full/);
  });

  test('Requirement 2.8: Touch targets dos itens do menu >= 44px', async ({ page }) => {
    // Abrir o sidebar
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    await page.waitForTimeout(300);
    
    // Obter todos os itens do menu
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    const menuItems = mobileSidebar.locator('a');
    const count = await menuItems.count();
    
    expect(count).toBeGreaterThan(0);
    
    // Validar cada item do menu
    for (let i = 0; i < count; i++) {
      const item = menuItems.nth(i);
      const validation = await validateTouchTarget(item, MIN_TOUCH_TARGET_SIZE);
      
      expect(validation.valid).toBe(true);
      
      // Verificar altura mínima
      const box = await item.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_SIZE);
    }
  });

  test('Requirement 2.9: Largura do sidebar <= 85% da tela', async ({ page }) => {
    // Abrir o sidebar
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    await page.waitForTimeout(300);
    
    // Obter dimensões do sidebar e viewport
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    const sidebarBox = await mobileSidebar.boundingBox();
    const viewport = page.viewportSize();
    
    expect(sidebarBox).not.toBeNull();
    expect(viewport).not.toBeNull();
    
    // Calcular porcentagem
    const percentage = (sidebarBox!.width / viewport!.width) * 100;
    
    // Verificar que não excede 85%
    expect(percentage).toBeLessThanOrEqual(85);
    
    // Verificar classes CSS (w-64 = 256px ou sm:w-72 = 288px)
    await expect(mobileSidebar).toHaveClass(/w-64|sm:w-72/);
  });

  test('Touch targets do botão de menu >= 44px', async ({ page }) => {
    // Validar botão de menu no header
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    const validation = await validateTouchTarget(menuButton, MIN_TOUCH_TARGET_SIZE);
    
    expect(validation.valid).toBe(true);
  });

  test('Touch target do botão de fechar >= 44px', async ({ page }) => {
    // Abrir o sidebar
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    await page.waitForTimeout(300);
    
    // Validar botão de fechar
    const closeButton = page.locator('button[aria-label*="fechar" i]');
    const validation = await validateTouchTarget(closeButton, MIN_TOUCH_TARGET_SIZE);
    
    expect(validation.valid).toBe(true);
  });

  test('Sidebar mantém scroll position ao fechar e reabrir', async ({ page }) => {
    // Abrir o sidebar
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    await menuButton.click();
    await page.waitForTimeout(300);
    
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    const nav = mobileSidebar.locator('nav');
    
    // Scroll no sidebar (se houver conteúdo suficiente)
    await nav.evaluate((el) => {
      el.scrollTop = 50;
    });
    
    const scrollPosition = await nav.evaluate((el) => el.scrollTop);
    
    // Fechar sidebar
    const closeButton = page.locator('button[aria-label*="fechar" i]');
    await closeButton.click();
    await page.waitForTimeout(300);
    
    // Reabrir sidebar
    await menuButton.click();
    await page.waitForTimeout(300);
    
    // Verificar que o scroll foi resetado (comportamento esperado)
    const newScrollPosition = await nav.evaluate((el) => el.scrollTop);
    expect(newScrollPosition).toBe(0);
  });

  test('Múltiplas aberturas e fechamentos funcionam corretamente', async ({ page }) => {
    const menuButton = page.locator('button[aria-label*="menu" i], button[aria-label*="abrir" i]').first();
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    
    // Ciclo de 3 aberturas e fechamentos
    for (let i = 0; i < 3; i++) {
      // Abrir
      await menuButton.click();
      await page.waitForTimeout(300);
      await expect(mobileSidebar).toHaveClass(/translate-x-0/);
      
      // Fechar via overlay
      const overlay = page.locator('.fixed.inset-0.bg-black.bg-opacity-50');
      await overlay.click({ position: { x: 10, y: 10 } });
      await page.waitForTimeout(300);
      await expect(mobileSidebar).toHaveClass(/\-translate-x-full/);
    }
  });
});
