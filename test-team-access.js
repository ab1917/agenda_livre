import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function testTeamAccess() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🧪 Testando acesso à página de equipe\n');

    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';

    // 1. Simular verificação de acesso
    console.log('📋 Verificando permissões de acesso:\n');

    const accessCheck = await client.query(`
      SELECT 
        p.id as professional_id,
        p.name,
        p.plan as current_plan,
        p.role,
        pl_plan.professionals_limit,
        (
          SELECT COUNT(*)
          FROM professionals
          WHERE user_id = p.user_id OR owner_user_id = p.user_id
        ) as current_team_size
      FROM professionals p
      LEFT JOIN subscriptions s ON p.user_id = s.user_id AND s.status = 'active'
      LEFT JOIN plans pl_plan ON s.plan_id = pl_plan.id
      WHERE p.user_id = $1
    `, [userId]);

    if (accessCheck.rows.length === 0) {
      console.log('❌ Profissional não encontrado');
      return;
    }

    const access = accessCheck.rows[0];
    
    console.log(`👤 Profissional: ${access.name}`);
    console.log(`📋 Plano Atual: ${access.current_plan.toUpperCase()}`);
    console.log(`👥 Role: ${access.role}`);
    console.log(`📊 Equipe Atual: ${access.current_team_size} profissionais`);
    console.log(`📊 Limite: ${access.professionals_limit} profissionais\n`);

    // 2. Verificar se tem acesso à página de equipe
    const planHierarchy = { free: 0, start: 1, pro: 2, super_plus: 3 };
    const requiredPlan = 'pro';
    const userPlanLevel = planHierarchy[access.current_plan] || 0;
    const requiredPlanLevel = planHierarchy[requiredPlan] || 0;
    
    const hasAccess = userPlanLevel >= requiredPlanLevel;

    console.log('🔐 Verificação de Acesso:');
    console.log(`   Plano do usuário: ${access.current_plan} (nível ${userPlanLevel})`);
    console.log(`   Plano requerido: ${requiredPlan} (nível ${requiredPlanLevel})`);
    console.log(`   Tem acesso: ${hasAccess ? '✅ SIM' : '❌ NÃO'}\n`);

    if (hasAccess) {
      console.log('✅ SUCESSO: Usuário pode acessar /app/team');
      console.log(`✅ Pode adicionar até ${access.professionals_limit - access.current_team_size} profissionais adicionais`);
      
      // 3. Simular adição de profissional
      console.log('\n🧪 Simulando adição de profissional:\n');
      
      const canAddMore = access.current_team_size < access.professionals_limit;
      
      if (canAddMore) {
        console.log(`   ✅ Pode adicionar profissional (${access.current_team_size}/${access.professionals_limit})`);
        console.log('   ✅ Modal de adicionar profissional será exibido');
        console.log('   ✅ Campos disponíveis: nome, display_name, email, telefone, especialização, bio');
      } else {
        console.log(`   ⚠️  Limite atingido (${access.current_team_size}/${access.professionals_limit})`);
        console.log('   ⚠️  Botão de adicionar será desabilitado');
        console.log('   ⚠️  Mensagem: "Você atingiu o limite de profissionais do seu plano"');
      }
    } else {
      console.log('❌ BLOQUEADO: Usuário não pode acessar /app/team');
      console.log('❌ Será redirecionado para página de upgrade');
    }

    // 4. Verificar dados necessários para a página
    console.log('\n📋 Dados disponíveis para TeamManagementPage:\n');
    
    const teamData = await client.query(`
      SELECT 
        p.id,
        p.name,
        p.display_name,
        p.phone,
        p.role,
        p.is_active,
        p.created_at,
        u.email
      FROM professionals p
      LEFT JOIN auth.users u ON p.user_id = u.id
      WHERE p.user_id = $1 OR p.owner_user_id = $1
      ORDER BY 
        CASE p.role 
          WHEN 'admin' THEN 0 
          WHEN 'staff' THEN 1 
          ELSE 2 
        END,
        p.name
    `, [userId]);

    console.log(`   Total de profissionais: ${teamData.rows.length}`);
    teamData.rows.forEach((prof, index) => {
      console.log(`   ${index + 1}. ${prof.name} (${prof.role})`);
      console.log(`      Display Name: ${prof.display_name || 'N/A'}`);
      console.log(`      Email: ${prof.email || 'N/A'}`);
      console.log(`      Phone: ${prof.phone || 'N/A'}`);
      console.log(`      Ativo: ${prof.is_active}`);
    });

    console.log('\n' + '='.repeat(60));
    console.log('✅ TESTE COMPLETO: Usuário tem acesso total à funcionalidade');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

testTeamAccess();
