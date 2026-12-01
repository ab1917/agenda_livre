#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function testFrontendUnification() {
  console.log('🧪 Testando unificação do frontend do dashboard...');
  
  try {
    // 1. Verificar se os arquivos existem
    console.log('\n📋 1. Verificando arquivos criados...');
    
    const filesToCheck = [
      'src/hooks/useUnifiedDashboard.ts',
      'src/services/UnifiedDashboardService.ts',
      'src/components/DashboardStatsCard.tsx',
      'src/components/BillingCycleSummary.tsx',
      'src/components/PlanLimitsCard.tsx'
    ];
    
    let allFilesExist = true;
    
    for (const file of filesToCheck) {
      if (fs.existsSync(file)) {
        console.log(`✅ ${file}: EXISTE`);
      } else {
        console.log(`❌ ${file}: NÃO ENCONTRADO`);
        allFilesExist = false;
      }
    }
    
    // 2. Verificar se os componentes foram migrados
    console.log('\n📋 2. Verificando migração dos componentes...');
    
    const componentsToCheck = [
      'src/components/DashboardStatsCard.tsx',
      'src/components/BillingCycleSummary.tsx',
      'src/components/PlanLimitsCard.tsx'
    ];
    
    let migratedComponents = 0;
    
    for (const component of componentsToCheck) {
      if (fs.existsSync(component)) {
        const content = fs.readFileSync(component, 'utf8');
        
        if (content.includes('useUnifiedDashboard')) {
          console.log(`✅ ${component}: MIGRADO para hook unificado`);
          migratedComponents++;
          
          // Verificar se não usa hooks antigos
          const oldHooks = [
            'useEnhancedDashboardMetrics',
            'useUserMetrics',
            'useSubscription',
            'useAuth'
          ];
          
          let usesOldHooks = false;
          for (const oldHook of oldHooks) {
            if (content.includes(oldHook)) {
              console.log(`  ⚠️ Ainda usa hook antigo: ${oldHook}`);
              usesOldHooks = true;
            }
          }
          
          if (!usesOldHooks) {
            console.log(`  ✅ Não usa hooks antigos`);
          }
        } else {
          console.log(`⚠️ ${component}: NÃO MIGRADO (ainda usa hooks antigos)`);
        }
      } else {
        console.log(`❌ ${component}: ARQUIVO NÃO ENCONTRADO`);
      }
    }
    
    // 3. Verificar imports e exports
    console.log('\n📋 3. Verificando imports e exports...');
    
    // Verificar hook unificado
    if (fs.existsSync('src/hooks/useUnifiedDashboard.ts')) {
      const hookContent = fs.readFileSync('src/hooks/useUnifiedDashboard.ts', 'utf8');
      
      if (hookContent.includes('export') && hookContent.includes('useUnifiedDashboard')) {
        console.log('✅ useUnifiedDashboard: Export correto');
      } else {
        console.log('⚠️ useUnifiedDashboard: Problema no export');
      }
      
      if (hookContent.includes('UnifiedDashboardService')) {
        console.log('✅ useUnifiedDashboard: Importa serviço corretamente');
      } else {
        console.log('⚠️ useUnifiedDashboard: Não importa o serviço');
      }
    }
    
    // Verificar serviço unificado
    if (fs.existsSync('src/services/UnifiedDashboardService.ts')) {
      const serviceContent = fs.readFileSync('src/services/UnifiedDashboardService.ts', 'utf8');
      
      if (serviceContent.includes('export') && serviceContent.includes('UnifiedDashboardService')) {
        console.log('✅ UnifiedDashboardService: Export correto');
      } else {
        console.log('⚠️ UnifiedDashboardService: Problema no export');
      }
      
      if (serviceContent.includes('supabase')) {
        console.log('✅ UnifiedDashboardService: Usa Supabase');
      } else {
        console.log('⚠️ UnifiedDashboardService: Não usa Supabase');
      }
    }
    
    // 4. Verificar se pode compilar TypeScript
    console.log('\n📋 4. Verificando compilação TypeScript...');
    
    try {
      const { execSync } = require('child_process');
      
      // Verificar se tsc está disponível
      try {
        execSync('npx tsc --version', { stdio: 'pipe' });
        console.log('✅ TypeScript disponível');
        
        // Tentar compilar apenas os arquivos modificados
        try {
          execSync('npx tsc --noEmit --skipLibCheck src/hooks/useUnifiedDashboard.ts', { stdio: 'pipe' });
          console.log('✅ useUnifiedDashboard.ts: Compila sem erros');
        } catch (err) {
          console.log('⚠️ useUnifiedDashboard.ts: Erros de compilação');
          console.log('   ', err.message.split('\n')[0]);
        }
        
        try {
          execSync('npx tsc --noEmit --skipLibCheck src/services/UnifiedDashboardService.ts', { stdio: 'pipe' });
          console.log('✅ UnifiedDashboardService.ts: Compila sem erros');
        } catch (err) {
          console.log('⚠️ UnifiedDashboardService.ts: Erros de compilação');
          console.log('   ', err.message.split('\n')[0]);
        }
        
      } catch (err) {
        console.log('⚠️ TypeScript não disponível ou erro na verificação');
      }
      
    } catch (err) {
      console.log('⚠️ Não foi possível verificar compilação TypeScript');
    }
    
    // 5. Verificar estrutura de dados
    console.log('\n📋 5. Verificando estrutura de dados...');
    
    if (fs.existsSync('src/hooks/useUnifiedDashboard.ts')) {
      const hookContent = fs.readFileSync('src/hooks/useUnifiedDashboard.ts', 'utf8');
      
      const expectedMethods = [
        'getAppointmentMetrics',
        'getWhatsAppMetrics',
        'getClientMetrics',
        'getServiceMetrics',
        'getBillingCycle',
        'isNearLimit',
        'isOverLimit',
        'getUsageColor',
        'formatDate',
        'formatCurrency'
      ];
      
      let methodsFound = 0;
      for (const method of expectedMethods) {
        if (hookContent.includes(method)) {
          methodsFound++;
        }
      }
      
      console.log(`✅ Métodos utilitários: ${methodsFound}/${expectedMethods.length} encontrados`);
      
      if (methodsFound === expectedMethods.length) {
        console.log('✅ Todas as funções utilitárias implementadas');
      } else {
        console.log('⚠️ Algumas funções utilitárias podem estar faltando');
      }
    }
    
    // 6. Resumo final
    console.log('\n📊 RESUMO DA UNIFICAÇÃO FRONTEND:');
    console.log('=====================================');
    console.log(`✅ Arquivos criados: ${allFilesExist ? 'TODOS' : 'ALGUNS FALTANDO'}`);
    console.log(`✅ Componentes migrados: ${migratedComponents}/${componentsToCheck.length}`);
    
    const completionPercentage = (
      (allFilesExist ? 30 : 0) +
      (migratedComponents / componentsToCheck.length) * 70
    );
    
    console.log(`\n🎯 PROGRESSO FRONTEND: ${completionPercentage.toFixed(0)}%`);
    
    if (completionPercentage >= 90) {
      console.log('🎉 FRONTEND UNIFICADO COM SUCESSO!');
      console.log('\n📋 Próximos passos:');
      console.log('1. Executar SQL no Supabase (create_increment_usage_function.sql)');
      console.log('2. Testar dashboard na aplicação');
      console.log('3. Verificar se todos os dados aparecem corretamente');
      console.log('4. Monitorar performance e consistência');
    } else {
      console.log('⚠️ UNIFICAÇÃO FRONTEND INCOMPLETA');
      console.log('\n📋 Ações necessárias:');
      if (!allFilesExist) {
        console.log('• Criar arquivos faltantes');
      }
      if (migratedComponents < componentsToCheck.length) {
        console.log('• Migrar componentes restantes');
      }
    }
    
    // 7. Instruções para teste manual
    console.log('\n🧪 TESTE MANUAL:');
    console.log('================');
    console.log('1. Execute: npm run dev');
    console.log('2. Acesse o dashboard');
    console.log('3. Verifique se os cards carregam');
    console.log('4. Observe o console para erros');
    console.log('5. Confirme se os dados são consistentes entre cards');
    
    console.log('\n✨ Teste de frontend concluído!');
    
  } catch (error) {
    console.error('❌ Erro no teste de frontend:', error);
  }
}

testFrontendUnification();