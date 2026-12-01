#!/usr/bin/env node

/**
 * Script para testar se o update de appointments funciona via API pública
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://dxurcwpunwrzispdckdh.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4dXJjd3B1bndyemlzcGRja2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5MDI2ODQsImV4cCI6MjA4MTQ3ODY4NH0.UmL_GFqbiLHJsvUOvhAuAYAAf8rYXx5TONcUJpeDvAw';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testUpdate() {
  console.log('🔄 Testando update de appointment via API pública...\n');

  // Buscar o último appointment criado
  const { data: appointments, error: fetchError } = await supabase
    .from('appointments')
    .select('id, client_name, status, payment_method, payment_status, confirmation_code')
    .order('created_at', { ascending: false })
    .limit(1);

  if (fetchError) {
    console.error('❌ Erro ao buscar appointment:', fetchError);
    return;
  }

  if (!appointments || appointments.length === 0) {
    console.log('❌ Nenhum appointment encontrado\n');
    return;
  }

  const apt = appointments[0];
  console.log('📋 Appointment encontrado:');
  console.log(`ID: ${apt.id}`);
  console.log(`Cliente: ${apt.client_name}`);
  console.log(`Status: ${apt.status}`);
  console.log(`Payment Method: ${apt.payment_method || 'NULL'}`);
  console.log(`Payment Status: ${apt.payment_status || 'NULL'}`);
  console.log(`Confirmation Code: ${apt.confirmation_code || 'NULL'}`);
  console.log('');

  // Tentar atualizar
  console.log('🔧 Tentando atualizar para payment_method=cash, status=confirmed...\n');
  
  const { data: updated, error: updateError } = await supabase
    .from('appointments')
    .update({ 
      payment_method: 'cash', 
      payment_status: 'pending', 
      status: 'confirmed' 
    })
    .eq('id', apt.id)
    .select();

  if (updateError) {
    console.error('❌ Erro ao atualizar:', updateError);
    console.log('\n⚠️  PROBLEMA: RLS pode estar bloqueando o update via API pública!');
    console.log('   Solução: Verificar políticas RLS na tabela appointments\n');
    return;
  }

  console.log('✅ Update executado com sucesso!');
  console.log('Dados atualizados:', updated);
  console.log('');
}

testUpdate();
