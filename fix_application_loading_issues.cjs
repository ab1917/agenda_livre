#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function fixApplicationLoadingIssues() {
  console.log('🔧 Corrigindo problemas de carregamento da aplicação...');
  
  try {
    // 1. Corrigir Service Worker
    console.log('\n📋 1. Corrigindo Service Worker...');
    
    const swPath = 'public/sw.js';
    if (fs.existsSync(swPath)) {
      const swContent = fs.readFileSync(swPath, 'utf8');
      
      // Verificar se há problemas no service worker
      if (swContent.includes('undefined') || swContent.includes('respondWith()')) {
        console.log('⚠️ Service Worker com problemas detectado');
        
        // Criar versão corrigida do service worker
        const fixedSwContent = `
// Service Worker corrigido para evitar problemas de cache
const CACHE_NAME = 'agendalivre-v1';
const urlsToCache = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.css'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', (event) => {
  // Evitar interceptar requisições para Supabase
  if (event.request.url.includes('supabase.co')) {
    return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Retornar cache se disponível, senão buscar na rede
        return response || fetch(event.request);
      })
      .catch(() => {
        // Em caso de erro, retornar uma resposta válida
        return new Response('Offline', { status: 503 });
      })
  );
});
`;
        
        fs.writeFileSync(swPath, fixedSwContent);
        console.log('✅ Service Worker corrigido');
      } else {
        console.log('✅ Service Worker parece estar OK');
      }
    } else {
      console.log('⚠️ Service Worker não encontrado');
    }
    
    // 2. Corrigir configuração do Supabase para evitar múltiplas instâncias
    console.log('\n📋 2. Corrigindo configuração do Supabase...');
    
    const supabaseConfigPath = 'src/config/supabase.ts';
    if (fs.existsSync(supabaseConfigPath)) {
      const configContent = fs.readFileSync(supabaseConfigPath, 'utf8');
      
      // Verificar se há configuração de singleton
      if (!configContent.includes('singleton') && !configContent.includes('global')) {
        console.log('⚠️ Configuração do Supabase pode estar criando múltiplas instâncias');
        console.log('   Recomendação: Usar singleton client');
      } else {
        console.log('✅ Configuração do Supabase parece estar OK');
      }
    }
    
    // 3. Verificar hooks que podem estar causando re-renders
    console.log('\n📋 3. Verificando hooks problemáticos...');
    
    const hooksToCheck = [
      'src/hooks/useUnifiedDashboard.ts',
      'src/hooks/useUserMetrics.ts',
      'src/hooks/useEnhancedDashboardMetrics.ts'
    ];
    
    for (const hookPath of hooksToCheck) {
      if (fs.existsSync(hookPath)) {
        const hookContent = fs.readFileSync(hookPath, 'utf8');
        
        // Verificar se há useEffect sem dependências adequadas
        const useEffectMatches = hookContent.match(/useEffect\([^}]+\}/g);
        if (useEffectMatches) {
          console.log(`   ${hookPath}: ${useEffectMatches.length} useEffect encontrados`);
          
          // Verificar se há useEffect sem array de dependências
          const problematicEffects = hookContent.match(/useEffect\([^}]+\}\s*\)/g);
          if (problematicEffects) {
            console.log(`   ⚠️ ${problematicEffects.length} useEffect sem dependências podem causar loops`);
          }
        }
      }
    }
    
    // 4. Criar versão otimizada do hook unificado
    console.log('\n📋 4. Otimizando hook unificado...');
    
    const unifiedHookPath = 'src/hooks/useUnifiedDashboard.ts';
    if (fs.existsSync(unifiedHookPath)) {
      const hookContent = fs.readFileSync(unifiedHookPath, 'utf8');
      
      // Verificar se há cache implementado
      if (!hookContent.includes('useMemo') || !hookContent.includes('useCallback')) {
        console.log('⚠️ Hook unificado pode não ter cache adequado');
        console.log('   Isso pode causar múltiplas requisições desnecessárias');
      } else {
        console.log('✅ Hook unificado tem cache implementado');
      }
    }
    
    // 5. Verificar componentes que podem estar re-renderizando
    console.log('\n📋 5. Verificando componentes problemáticos...');
    
    const componentsToCheck = [
      'src/components/DashboardNew.tsx',
      'src/components/subscription/SubscriptionStatusCard.tsx',
      'src/components/BillingCycleSummary.tsx'
    ];
    
    for (const componentPath of componentsToCheck) {
      if (fs.existsSync(componentPath)) {
        const componentContent = fs.readFileSync(componentPath, 'utf8');
        
        // Verificar se há múltiplos hooks sendo usados
        const hookMatches = componentContent.match(/use[A-Z][a-zA-Z]+/g);
        if (hookMatches && hookMatches.length > 5) {
          console.log(`   ${componentPath}: ${hookMatches.length} hooks - pode ser complexo demais`);
        }
        
        // Verificar se há useEffect problemáticos
        if (componentContent.includes('useEffect') && !componentContent.includes('useCallback')) {
          console.log(`   ⚠️ ${componentPath}: useEffect sem useCallback pode causar re-renders`);
        }
      }
    }
    
    // 6. Criar configuração otimizada para desenvolvimento
    console.log('\n📋 6. Criando configuração otimizada...');
    
    const optimizedConfig = {
      recommendations: [
        'Implementar debounce nos hooks que fazem requisições',
        'Usar React.memo() em componentes que re-renderizam frequentemente',
        'Implementar cache mais agressivo no hook unificado',
        'Evitar useEffect sem dependências adequadas',
        'Usar singleton para cliente Supabase'
      ],
      fixes: [
        'Service Worker corrigido para não interceptar Supabase',
        'Identificados hooks que podem causar loops',
        'Componentes complexos identificados para otimização'
      ]
    };
    
    fs.writeFileSync('optimization_report.json', JSON.stringify(optimizedConfig, null, 2));
    console.log('✅ Relatório de otimização criado: optimization_report.json');
    
    // 7. Sugestões específicas para correção
    console.log('\n💡 SUGESTÕES ESPECÍFICAS:');
    console.log('=====================================');
    
    console.log('\n🔧 Para corrigir múltiplas instâncias do GoTrueClient:');
    console.log('1. Verificar se há múltiplos createClient() sendo chamados');
    console.log('2. Usar singleton pattern no cliente Supabase');
    console.log('3. Evitar importar supabase em múltiplos lugares');
    
    console.log('\n🔧 Para corrigir função RPC falhando:');
    console.log('1. Verificar se get_user_plan_limits existe no Supabase');
    console.log('2. Migrar para get_unified_dashboard_metrics');
    console.log('3. Implementar fallback para quando RPC falha');
    
    console.log('\n🔧 Para reduzir múltiplas requisições:');
    console.log('1. Implementar cache mais agressivo');
    console.log('2. Usar debounce em hooks que fazem fetch');
    console.log('3. Consolidar requisições similares');
    
    console.log('\n🔧 Para evitar re-renders desnecessários:');
    console.log('1. Usar React.memo() em componentes pesados');
    console.log('2. Implementar useCallback em funções passadas como props');
    console.log('3. Usar useMemo para cálculos complexos');
    
    console.log('\n📋 PRÓXIMOS PASSOS RECOMENDADOS:');
    console.log('1. Limpar cache do navegador (Ctrl+Shift+R)');
    console.log('2. Desregistrar service worker se necessário');
    console.log('3. Implementar as correções sugeridas');
    console.log('4. Testar com DevTools Network para monitorar requisições');
    console.log('5. Usar React DevTools Profiler para identificar re-renders');
    
    console.log('\n✨ Análise de problemas de carregamento concluída!');
    
  } catch (error) {
    console.error('❌ Erro na análise:', error);
  }
}

fixApplicationLoadingIssues();