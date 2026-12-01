import { describe, it, expect } from 'vitest'

// Function under test (extracted from DashboardNew component)
const getEventDescription = (eventType: string, eventData: any) => {
  const descriptions: { [key: string]: string } = {
    'REMINDER_SENT': 'Lembrete enviado via WhatsApp',
    'CONFIRMATION_SENT': 'Confirmação enviada via WhatsApp',
    'MESSAGE_SENT': 'Mensagem enviada via WhatsApp',
    'whatsapp_reminder_sent': 'Lembrete enviado via WhatsApp',
    'whatsapp_confirmation_sent': 'Confirmação enviada via WhatsApp',
    'whatsapp_message_sent': 'Mensagem enviada via WhatsApp',
    'appointment_confirmed': 'Agendamento confirmado',
    'appointment_cancelled': 'Agendamento cancelado',
    'appointment_rescheduled': 'Agendamento reagendado'
  }
  return descriptions[eventType] || eventType
}

describe('getEventDescription', () => {
  it('should return correct description for WhatsApp reminder events', () => {
    expect(getEventDescription('REMINDER_SENT', {})).toBe('Lembrete enviado via WhatsApp')
    expect(getEventDescription('whatsapp_reminder_sent', {})).toBe('Lembrete enviado via WhatsApp')
  })

  it('should return correct description for WhatsApp confirmation events', () => {
    expect(getEventDescription('CONFIRMATION_SENT', {})).toBe('Confirmação enviada via WhatsApp')
    expect(getEventDescription('whatsapp_confirmation_sent', {})).toBe('Confirmação enviada via WhatsApp')
  })

  it('should return correct description for WhatsApp message events', () => {
    expect(getEventDescription('MESSAGE_SENT', {})).toBe('Mensagem enviada via WhatsApp')
    expect(getEventDescription('whatsapp_message_sent', {})).toBe('Mensagem enviada via WhatsApp')
  })

  it('should return correct description for appointment events', () => {
    expect(getEventDescription('appointment_confirmed', {})).toBe('Agendamento confirmado')
    expect(getEventDescription('appointment_cancelled', {})).toBe('Agendamento cancelado')
    expect(getEventDescription('appointment_rescheduled', {})).toBe('Agendamento reagendado')
  })

  it('should return the original event type for unknown events', () => {
    expect(getEventDescription('unknown_event', {})).toBe('unknown_event')
    expect(getEventDescription('custom_event_type', {})).toBe('custom_event_type')
    expect(getEventDescription('', {})).toBe('')
  })

  it('should handle null or undefined event types', () => {
    expect(getEventDescription(null as any, {})).toBe(null)
    expect(getEventDescription(undefined as any, {})).toBe(undefined)
  })

  it('should ignore event data parameter', () => {
    const eventData = { client_name: 'Test', phone: '123456789' }
    expect(getEventDescription('REMINDER_SENT', eventData)).toBe('Lembrete enviado via WhatsApp')
    expect(getEventDescription('unknown_event', eventData)).toBe('unknown_event')
  })
})