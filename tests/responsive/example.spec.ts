import { test, expect } from '@playwright/test';
import { getViewportSize, getBreakpointType } from './utils/viewport.utils';
import { hasHorizontalOverflow } from './utils/measurement.utils';

/**
 * Teste de exemplo para validar a configuração do Playwright
 * Spec: mobile-responsive-audit
 */

test.describe('Configuração de Testes Responsivos', () => {
  test('deve carregar a aplicação em diferentes viewports', async ({ page }) => {
    // Navega para a página inicial
    await page.goto('/');
    
    // Aguarda o carregamento
    await page.waitForLoadState('networkidle');
    
    // Verifica que a página carregou
    await expect(page).toHaveTitle(/VoceAgenda|Agenda Livre/i);
  });

  test('deve detectar o tipo de breakpoint corretamente', async ({ page }) => {
    await page.goto('/');
    
    const viewport = await getViewportSize(page);
    const breakpoint = getBreakpointType(viewport.width);
    
    console.log(`Viewport: ${viewport.width}x${viewport.height}`);
    console.log(`Breakpoint: ${breakpoint}`);
    
    // Valida que o breakpoint foi detectado
    expect(['mobile', 'tablet', 'desktop']).toContain(breakpoint);
  });

  test('não deve ter scroll horizontal', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const hasOverflow = await hasHorizontalOverflow(page);
    
    expect(hasOverflow).toBe(false);
  });
});
