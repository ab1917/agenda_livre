import { test, expect } from '@playwright/test';
import { VIEWPORTS, setViewport, getBreakpointType } from '../utils/viewport.utils';

/**
 * Testes de Visibilidade do Sidebar
 * Spec: mobile-responsive-audit
 * Requirements: 2.1, 2.6, 2.7
 * 
 * Valida que o sidebar tem visibilidade apropriada em diferentes viewports:
 * - Mobile (< 768px): Oculto por padrão
 * - Tablet (768-1023px): Colapsado por padrão
 * - Desktop (>= 1024px): Expandido por padrão
 */

test.describe('Sidebar - Visibilidade por Viewport', () => {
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
  });

  test('Requirement 2.1: Sidebar oculto por padrão em mobile', async ({ page }) => {
    // Configurar viewport mobile
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300); // Aguardar transição CSS
    
    // Verificar que o sidebar desktop está oculto
    const desktopSidebar = page.locator('.md\\:flex.md\\:flex-col.md\\:w-60');
    await expect(desktopSidebar).toBeHidden();
    
    // Verificar que o sidebar mobile está fora da tela (translate-x-full)
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    await expect(mobileSidebar).toHaveClass(/\-translate-x-full/);
    
    // Verificar que o overlay não está visível
    const overlay = page.locator('.fixed.inset-0.bg-black.bg-opacity-50');
    await expect(overlay).toHaveClass(/pointer-events-none/);
  });

  test('Requirement 2.6: Sidebar colapsado em tablet', async ({ page }) => {
    // Configurar viewport tablet
    await setViewport(page, VIEWPORTS.tablet);
    await page.waitForTimeout(300);
    
    // Verificar que o sidebar desktop está visível
    const desktopSidebar = page.locator('.md\\:flex.md\\:flex-col.md\\:w-60');
    await expect(desktopSidebar).toBeVisible();
    
    // Verificar que o sidebar mobile não está visível
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50.md\\:hidden');
    await expect(mobileSidebar).toBeHidden();
    
    // Verificar largura do sidebar (colapsado = 240px = w-60)
    const sidebarBox = await desktopSidebar.boundingBox();
    expect(sidebarBox).not.toBeNull();
    expect(sidebarBox!.width).toBe(240); // w-60 = 240px
  });

  test('Requirement 2.7: Sidebar expandido em desktop', async ({ page }) => {
    // Configurar viewport desktop
    await setViewport(page, VIEWPORTS.desktopSmall);
    await page.waitForTimeout(300);
    
    // Verificar que o sidebar desktop está visível
    const desktopSidebar = page.locator('.md\\:flex.md\\:flex-col');
    await expect(desktopSidebar).toBeVisible();
    
    // Verificar que o sidebar mobile não está visível
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50.md\\:hidden');
    await expect(mobileSidebar).toBeHidden();
    
    // Verificar largura do sidebar (expandido = 256px = lg:w-64)
    const sidebarBox = await desktopSidebar.boundingBox();
    expect(sidebarBox).not.toBeNull();
    expect(sidebarBox!.width).toBe(256); // lg:w-64 = 256px
  });

  test('Sidebar visibilidade em múltiplos viewports', async ({ page }) => {
    const viewports = [
      { config: VIEWPORTS.mobileSmall, name: 'Mobile Small', expectedHidden: true },
      { config: VIEWPORTS.mobileMedium, name: 'Mobile Medium', expectedHidden: true },
      { config: VIEWPORTS.mobileLarge, name: 'Mobile Large', expectedHidden: true },
      { config: VIEWPORTS.tablet, name: 'Tablet', expectedHidden: false },
      { config: VIEWPORTS.desktopSmall, name: 'Desktop Small', expectedHidden: false },
      { config: VIEWPORTS.desktopLarge, name: 'Desktop Large', expectedHidden: false },
    ];

    for (const viewport of viewports) {
      await setViewport(page, viewport.config);
      await page.waitForTimeout(300);
      
      const breakpoint = getBreakpointType(viewport.config.width);
      const desktopSidebar = page.locator('.md\\:flex.md\\:flex-col');
      
      if (breakpoint === 'mobile') {
        // Em mobile, sidebar desktop deve estar oculto
        await expect(desktopSidebar).toBeHidden();
        
        // Sidebar mobile deve estar fora da tela
        const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
        await expect(mobileSidebar).toHaveClass(/\-translate-x-full/);
      } else {
        // Em tablet e desktop, sidebar desktop deve estar visível
        await expect(desktopSidebar).toBeVisible();
      }
    }
  });

  test('Transição suave ao redimensionar viewport', async ({ page }) => {
    // Começar em desktop
    await setViewport(page, VIEWPORTS.desktopLarge);
    await page.waitForTimeout(300);
    
    const desktopSidebar = page.locator('.md\\:flex.md\\:flex-col');
    await expect(desktopSidebar).toBeVisible();
    
    // Redimensionar para mobile
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300);
    
    await expect(desktopSidebar).toBeHidden();
    
    // Verificar que o sidebar mobile está presente mas oculto
    const mobileSidebar = page.locator('.fixed.inset-y-0.left-0.z-50');
    await expect(mobileSidebar).toBeAttached();
    await expect(mobileSidebar).toHaveClass(/\-translate-x-full/);
    
    // Voltar para desktop
    await setViewport(page, VIEWPORTS.desktopLarge);
    await page.waitForTimeout(300);
    
    await expect(desktopSidebar).toBeVisible();
  });
});
