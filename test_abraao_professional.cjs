const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

async function testWorkflowWithAbraao() {
  try {
    const professionalId = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd'; // Abraão Silva
    
    console.log('🔍 Searching for appointment for Abraão Silva...');
    
    // First, try to find an existing appointment
    let { data: appointments, error: appointmentError } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', professionalId)
      .eq('status', 'confirmed')
      .not('client_phone', 'is', null)
      .limit(1);
    
    if (appointmentError) {
      console.error('❌ Error fetching appointments:', appointmentError);
      return;
    }
    
    let appointmentId;
    
    if (appointments && appointments.length > 0) {
      appointmentId = appointments[0].id;
      console.log('✅ Found existing appointment:', appointmentId);
    } else {
      console.log('📅 Creating test appointment for tomorrow...');
      
      // Create appointment for tomorrow at 2 PM
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(14, 0, 0, 0);
      
      const { data: newAppointment, error: createError } = await supabase
        .from('appointments')
        .insert({
          professional_id: professionalId,
          client_name: 'Test Client Abraão',
          client_phone: '5579996117137',
          appointment_date: tomorrow.toISOString(),
          status: 'confirmed',
          reminder_sent: false
        })
        .select()
        .single();
      
      if (createError) {
        console.error('❌ Error creating appointment:', createError);
        return;
      }
      
      appointmentId = newAppointment.id;
      console.log('✅ Created test appointment:', appointmentId);
    }
    
    // Check WhatsApp connection
    console.log('📱 Checking WhatsApp connection...');
    const { data: connections, error: connectionError } = await supabase
      .from('whatsapp_connections')
      .select('*')
      .eq('professional_id', professionalId)
      .eq('status', 'connected');
    
    if (connectionError) {
      console.error('❌ Error fetching WhatsApp connections:', connectionError);
      return;
    }
    
    if (!connections || connections.length === 0) {
      console.log('❌ No WhatsApp connection found for Abraão Silva');
      return;
    }
    
    console.log('✅ WhatsApp connection found:', connections[0].instance_name);
    
    // Send webhook request
    console.log('🚀 Sending webhook request...');
    const webhookUrl = 'http://localhost:5678/webhook/whatsapp-reminder';
    const payload = {
      appointment_id: appointmentId,
      professional_id: professionalId
    };
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    const responseText = await response.text();
    console.log('📡 Webhook response:', response.status, responseText);
    
    if (response.ok) {
      console.log('⏳ Waiting 15 seconds for workflow to complete...');
      await new Promise(resolve => setTimeout(resolve, 15000));
      
      // Check if reminder was sent
      const { data: updatedAppointment, error: checkError } = await supabase
        .from('appointments')
        .select('reminder_sent')
        .eq('id', appointmentId)
        .single();
      
      if (checkError) {
        console.error('❌ Error checking reminder status:', checkError);
        return;
      }
      
      console.log('📋 Reminder sent status:', updatedAppointment.reminder_sent);
      
      if (updatedAppointment.reminder_sent) {
        console.log('🎉 SUCCESS: Workflow completed successfully!');
      } else {
        console.log('⚠️  Workflow started but reminder not marked as sent');
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testWorkflowWithAbraao();