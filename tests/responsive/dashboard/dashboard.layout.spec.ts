import { test, expect } from '@playwright/test';
import { VIEWPORTS, setViewport, getBreakpointType } from '../utils/viewport.utils';
import { getGridColumns, validateGridColumns, hasHorizontalOverflow } from '../utils/measurement.utils';

/**
 * Testes de Layout do Dashboard
 * Spec: mobile-responsive-audit
 * Feature: Dashboard Responsivo
 * Requirements: 1.1, 1.2, 1.3, 1.7
 * 
 * Valida que o grid de cards de estatísticas se adapta corretamente
 * aos diferentes viewports:
 * - Mobile (< 640px): 1 coluna
 * - Tablet (640-1023px): 2 colunas
 * - Desktop (>= 1024px): 4 colunas
 */

test.describe('Dashboard Layout Responsivo', () => {
  test.beforeEach(async ({ page }) => {
    // Navegar para a página de relatórios (dashboard)
    await page.goto('/app/stats');
    
    // Aguardar o carregamento completo
    await page.waitForLoadState('networkidle');
    
    // Aguardar que os cards estejam visíveis
    await page.waitForSelector('[data-testid="stats-card"], .grid > div', { timeout: 10000 });
  });

  test('deve exibir cards em coluna única no mobile (375px)', async ({ page }) => {
    // Requirement 1.1: Mobile deve exibir coluna única
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300); // Aguardar ajuste do layout
    
    const breakpoint = getBreakpointType(VIEWPORTS.mobileMedium.width);
    expect(breakpoint).toBe('mobile');
    
    // Localizar o grid de cards
    const grid = page.locator('.grid').first();
    await expect(grid).toBeVisible();
    
    // Verificar número de colunas
    const columns = await getGridColumns(grid);
    expect(columns).toBe(1);
  });

  test('deve exibir cards em 2 colunas no tablet (768px)', async ({ page }) => {
    // Requirement 1.2: Tablet deve exibir 2 colunas
    await setViewport(page, VIEWPORTS.tablet);
    await page.waitForTimeout(300);
    
    const breakpoint = getBreakpointType(VIEWPORTS.tablet.width);
    expect(breakpoint).toBe('tablet');
    
    const grid = page.locator('.grid').first();
    await expect(grid).toBeVisible();
    
    const columns = await getGridColumns(grid);
    expect(columns).toBe(2);
  });

  test('deve exibir cards em 4 colunas no desktop (1024px)', async ({ page }) => {
    // Requirement 1.3: Desktop deve exibir 4 colunas
    await setViewport(page, VIEWPORTS.desktopSmall);
    await page.waitForTimeout(300);
    
    const breakpoint = getBreakpointType(VIEWPORTS.desktopSmall.width);
    expect(breakpoint).toBe('desktop');
    
    const grid = page.locator('.grid').first();
    await expect(grid).toBeVisible();
    
    const columns = await getGridColumns(grid);
    expect(columns).toBe(4);
  });

  test('deve exibir cards em 4 colunas no desktop large (1920px)', async ({ page }) => {
    // Requirement 1.3: Desktop large também deve exibir 4 colunas
    await setViewport(page, VIEWPORTS.desktopLarge);
    await page.waitForTimeout(300);
    
    const grid = page.locator('.grid').first();
    await expect(grid).toBeVisible();
    
    const result = await validateGridColumns(grid, 4);
    expect(result.valid).toBe(true);
  });

  test('não deve apresentar scroll horizontal em mobile', async ({ page }) => {
    // Requirement 1.7: Ausência de scroll horizontal
    await setViewport(page, VIEWPORTS.mobileSmall);
    await page.waitForTimeout(300);
    
    const hasOverflow = await hasHorizontalOverflow(page);
    expect(hasOverflow).toBe(false);
  });

  test('não deve apresentar scroll horizontal em tablet', async ({ page }) => {
    // Requirement 1.7: Ausência de scroll horizontal
    await setViewport(page, VIEWPORTS.tablet);
    await page.waitForTimeout(300);
    
    const hasOverflow = await hasHorizontalOverflow(page);
    expect(hasOverflow).toBe(false);
  });

  test('não deve apresentar scroll horizontal em desktop', async ({ page }) => {
    // Requirement 1.7: Ausência de scroll horizontal
    await setViewport(page, VIEWPORTS.desktopSmall);
    await page.waitForTimeout(300);
    
    const hasOverflow = await hasHorizontalOverflow(page);
    expect(hasOverflow).toBe(false);
  });

  test('cards devem estar visíveis e acessíveis em todos os viewports', async ({ page }) => {
    const viewports = [
      VIEWPORTS.mobileSmall,
      VIEWPORTS.mobileMedium,
      VIEWPORTS.tablet,
      VIEWPORTS.desktopSmall,
    ];

    for (const viewport of viewports) {
      await setViewport(page, viewport);
      await page.waitForTimeout(300);
      
      // Verificar que pelo menos 4 cards estão visíveis (métricas básicas)
      const cards = page.locator('.grid > div').first().locator('> *');
      const count = await cards.count();
      expect(count).toBeGreaterThanOrEqual(4);
      
      // Verificar que todos os cards são visíveis
      for (let i = 0; i < Math.min(count, 4); i++) {
        await expect(cards.nth(i)).toBeVisible();
      }
    }
  });
});
