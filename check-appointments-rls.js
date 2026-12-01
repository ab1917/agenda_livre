#!/usr/bin/env node

import pg from 'pg';
const { Client } = pg;

const DIRECT_URL = 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres';

async function checkRLS() {
  const client = new Client({ connectionString: DIRECT_URL });
  
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    // Verificar se RLS está habilitado
    const { rows: rlsStatus } = await client.query(`
      SELECT 
        schemaname,
        tablename,
        rowsecurity
      FROM pg_tables
      WHERE tablename = 'appointments'
    `);

    console.log('📋 Status RLS da tabela appointments:');
    console.log(rlsStatus[0]);
    console.log('');

    // Listar todas as políticas RLS
    const { rows: policies } = await client.query(`
      SELECT 
        policyname,
        cmd,
        qual,
        with_check,
        roles
      FROM pg_policies
      WHERE tablename = 'appointments'
      ORDER BY policyname
    `);

    console.log('🔒 Políticas RLS ativas:\n');
    policies.forEach((policy, idx) => {
      console.log(`${idx + 1}. ${policy.policyname}`);
      console.log(`   Comando: ${policy.cmd}`);
      console.log(`   Roles: ${policy.roles}`);
      console.log(`   Condição (qual): ${policy.qual || 'NULL'}`);
      console.log(`   Check: ${policy.with_check || 'NULL'}`);
      console.log('');
    });

    // Verificar se existe política para UPDATE público
    const updatePolicies = policies.filter(p => p.cmd === 'UPDATE' && p.roles.includes('anon'));
    
    if (updatePolicies.length === 0) {
      console.log('⚠️  PROBLEMA ENCONTRADO: Não há política RLS permitindo UPDATE para role "anon"!');
      console.log('   Isso explica por que o update não está funcionando.\n');
    } else {
      console.log('✅ Existe política de UPDATE para role "anon":\n');
      updatePolicies.forEach(p => {
        console.log(`   - ${p.policyname}`);
        console.log(`     Condição: ${p.qual || 'NULL'}`);
      });
      console.log('');
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

checkRLS();
