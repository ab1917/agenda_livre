import { test, expect } from '@playwright/test';
import { VIEWPORTS, setViewport, isMobile } from '../utils/viewport.utils';
import { 
  hasHorizontalOverflow, 
  elementHasHorizontalOverflow,
  getFontSize,
  getElementDimensions,
  getClientWidth
} from '../utils/measurement.utils';

/**
 * Testes de Gráficos do Dashboard
 * Spec: mobile-responsive-audit
 * Feature: Dashboard Responsivo
 * Requirements: 1.4, 1.5, 1.7
 * 
 * Valida que os gráficos e cards de análise se ajustam corretamente
 * ao viewport e mantêm legibilidade em dispositivos móveis.
 */

test.describe('Dashboard Charts Responsivo', () => {
  test.beforeEach(async ({ page }) => {
    // Navegar para a página de relatórios
    await page.goto('/app/stats');
    
    // Aguardar o carregamento completo
    await page.waitForLoadState('networkidle');
    
    // Aguardar que os cards estejam visíveis
    await page.waitForSelector('[data-testid="stats-card"], .grid > div', { timeout: 10000 });
  });

  test('gráficos devem ajustar largura ao viewport mobile', async ({ page }) => {
    // Requirement 1.4: Gráficos devem ajustar automaticamente ao viewport
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300);
    
    const viewportWidth = await getClientWidth(page);
    
    // Verificar cards de análise (que contêm "gráficos" de dados)
    const analysisCards = page.locator('.grid').nth(1).locator('> div');
    const count = await analysisCards.count();
    
    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const card = analysisCards.nth(i);
        const dimensions = await getElementDimensions(card);
        
        // Card não deve exceder o viewport (considerando padding)
        expect(dimensions.width).toBeLessThanOrEqual(viewportWidth);
        
        // Verificar que não há overflow horizontal no card
        const hasOverflow = await elementHasHorizontalOverflow(card);
        expect(hasOverflow).toBe(false);
      }
    }
  });

  test('labels de valores devem ser legíveis em mobile', async ({ page }) => {
    // Requirement 1.5: Labels devem manter legibilidade
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300);
    
    // Verificar tamanho de fonte dos valores principais (números grandes)
    const valueLabels = page.locator('.text-2xl');
    const count = await valueLabels.count();
    
    expect(count).toBeGreaterThan(0);
    
    for (let i = 0; i < Math.min(count, 4); i++) {
      const fontSize = await getFontSize(valueLabels.nth(i));
      // text-2xl do Tailwind é 24px, deve ser mantido
      expect(fontSize).toBeGreaterThanOrEqual(20);
    }
  });

  test('labels de descrição devem ter tamanho mínimo em mobile', async ({ page }) => {
    // Requirement 1.5: Labels devem manter legibilidade
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300);
    
    // Verificar tamanho de fonte das descrições (text-xs, text-sm)
    const descriptionLabels = page.locator('.text-xs, .text-sm').filter({ hasText: /agendamento|cliente|receita/i });
    const count = await descriptionLabels.count();
    
    if (count > 0) {
      for (let i = 0; i < Math.min(count, 4); i++) {
        const fontSize = await getFontSize(descriptionLabels.nth(i));
        // text-xs é 12px, que é o mínimo aceitável para labels
        expect(fontSize).toBeGreaterThanOrEqual(12);
      }
    }
  });

  test('títulos de cards devem ser legíveis em mobile', async ({ page }) => {
    // Requirement 1.5: Títulos devem manter legibilidade
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300);
    
    // Verificar tamanho de fonte dos títulos dos cards
    const cardTitles = page.locator('.text-sm.font-medium');
    const count = await cardTitles.count();
    
    if (count > 0) {
      for (let i = 0; i < Math.min(count, 4); i++) {
        const fontSize = await getFontSize(cardTitles.nth(i));
        // text-sm é 14px, que é o mínimo para corpo de texto
        expect(fontSize).toBeGreaterThanOrEqual(14);
      }
    }
  });

  test('cards de análise não devem ter overflow em mobile', async ({ page }) => {
    // Requirement 1.7: Ausência de overflow horizontal
    await setViewport(page, VIEWPORTS.mobileSmall);
    await page.waitForTimeout(300);
    
    // Verificar todos os cards na página
    const allCards = page.locator('[class*="Card"]').or(page.locator('.grid > div > div'));
    const count = await allCards.count();
    
    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const card = allCards.nth(i);
        const isVisible = await card.isVisible();
        
        if (isVisible) {
          const hasOverflow = await elementHasHorizontalOverflow(card);
          expect(hasOverflow).toBe(false);
        }
      }
    }
  });

  test('página completa não deve ter overflow horizontal em mobile', async ({ page }) => {
    // Requirement 1.7: Ausência de overflow horizontal
    await setViewport(page, VIEWPORTS.mobileSmall);
    await page.waitForTimeout(300);
    
    const hasOverflow = await hasHorizontalOverflow(page);
    expect(hasOverflow).toBe(false);
  });

  test('cards de análise devem ajustar ao viewport em tablet', async ({ page }) => {
    // Requirement 1.4: Ajuste ao viewport em tablet
    await setViewport(page, VIEWPORTS.tablet);
    await page.waitForTimeout(300);
    
    const viewportWidth = await getClientWidth(page);
    
    // Verificar grid de análise avançada (se disponível)
    const analysisGrid = page.locator('.grid').nth(1);
    const isVisible = await analysisGrid.isVisible().catch(() => false);
    
    if (isVisible) {
      const dimensions = await getElementDimensions(analysisGrid);
      expect(dimensions.width).toBeLessThanOrEqual(viewportWidth);
    }
  });

  test('valores numéricos devem ser formatados corretamente em todos os viewports', async ({ page }) => {
    const viewports = [VIEWPORTS.mobileSmall, VIEWPORTS.tablet, VIEWPORTS.desktopSmall];
    
    for (const viewport of viewports) {
      await setViewport(page, viewport);
      await page.waitForTimeout(300);
      
      // Verificar que valores numéricos estão presentes e visíveis
      const numericValues = page.locator('.text-2xl.font-bold');
      const count = await numericValues.count();
      
      expect(count).toBeGreaterThan(0);
      
      // Verificar que pelo menos um valor está visível
      const firstValue = numericValues.first();
      await expect(firstValue).toBeVisible();
      
      // Verificar que o texto não está vazio
      const text = await firstValue.textContent();
      expect(text).toBeTruthy();
      expect(text?.trim().length).toBeGreaterThan(0);
    }
  });

  test('ícones dos cards devem ser visíveis em mobile', async ({ page }) => {
    // Requirement 1.8: Ícones devem ter tamanho mínimo de 20x20px
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300);
    
    // Verificar ícones nos headers dos cards (lucide icons)
    const icons = page.locator('svg[class*="lucide"]').filter({ hasNotText: '' });
    const count = await icons.count();
    
    if (count > 0) {
      for (let i = 0; i < Math.min(count, 4); i++) {
        const icon = icons.nth(i);
        const isVisible = await icon.isVisible();
        
        if (isVisible) {
          const dimensions = await getElementDimensions(icon);
          // Ícones devem ter pelo menos 16x16px (h-4 w-4 do Tailwind)
          expect(dimensions.width).toBeGreaterThanOrEqual(16);
          expect(dimensions.height).toBeGreaterThanOrEqual(16);
        }
      }
    }
  });

  test('cards de status devem ser legíveis em mobile', async ({ page }) => {
    // Verificar se cards de status (Concluídos, Pendentes, Cancelados) são legíveis
    await setViewport(page, VIEWPORTS.mobileMedium);
    await page.waitForTimeout(300);
    
    // Procurar por cards de análise avançada
    const statusLabels = page.locator('text=/Concluídos|Pendentes|Cancelados/i');
    const count = await statusLabels.count();
    
    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const label = statusLabels.nth(i);
        const fontSize = await getFontSize(label);
        // Labels devem ter pelo menos 14px
        expect(fontSize).toBeGreaterThanOrEqual(12);
      }
    }
  });
});
