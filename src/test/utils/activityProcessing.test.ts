import { describe, it, expect, vi, beforeEach } from 'vitest'
import { parseISO, format, isToday, isYesterday } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// Mock date-fns functions
vi.mock('date-fns', async () => {
  const actual = await vi.importActual('date-fns')
  return {
    ...actual,
    isToday: vi.fn(),
    isYesterday: vi.fn(),
    parseISO: vi.fn(),
    format: vi.fn()
  }
})

interface ProcessedActivity {
  id: string;
  description: string;
  status: 'success' | 'error' | 'info';
  relativeTime: string;
  errorMessage?: string;
  clientName?: string;
  clientPhone?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  service?: string;
  confirmationCode?: string;
  metadata?: any;
  type: 'whatsapp' | 'general';
}

// Functions under test (extracted from DashboardNew component)
const getRelativeTime = (timestamp: string) => {
  const date = parseISO(timestamp)
  if (isToday(date)) {
    return `Hoje às ${format(date, 'HH:mm')}`
  } else if (isYesterday(date)) {
    return `Ontem às ${format(date, 'HH:mm')}`
  } else {
    return format(date, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR })
  }
}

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

const processRecentActivities = (logs: any[], appointments: any[] = []): ProcessedActivity[] => {
  return logs.map(log => {
    // Parse event_data and metadata if they are strings
    let eventData = {}
    let metadata = {}

    try {
      eventData = typeof log.event_data === 'string' ? JSON.parse(log.event_data) : log.event_data || {}
    } catch (e) {
      console.warn('Failed to parse event_data:', log.event_data)
    }

    try {
      metadata = typeof log.metadata === 'string' ? JSON.parse(log.metadata) : log.metadata || {}
    } catch (e) {
      console.warn('Failed to parse metadata:', log.metadata)
    }

    const isWhatsAppActivity = log.event_type?.includes('REMINDER') ||
      log.event_type?.includes('CONFIRMATION') ||
      log.event_type?.includes('MESSAGE') ||
      log.event_type?.includes('whatsapp')

    // Fix status logic - only show error if there's actually an error
    const status = log.error_message ? 'error' :
      log.status === 'success' ? 'success' :
        log.status === 'failed' ? 'error' : 'success' // Default to success for completed activities

    // Extract client info from event_data
    const clientName = eventData.client_name || 'Cliente não identificado'
    const clientPhone = eventData.phone ?
      eventData.phone.replace(/^55/, '+55 ').replace(/(\d{2})(\d{5})(\d{4})/, '$1 $2-$3') :
      'Telefone não disponível'

    // Extract appointment date and time
    let appointmentDate = 'Data não disponível'
    let appointmentTime = 'Horário não disponível'

    if (metadata.formatted_date) {
      appointmentDate = metadata.formatted_date
    }

    if (metadata.formatted_time) {
      // Format time to show only HH:MM instead of HH:MM:SS
      appointmentTime = metadata.formatted_time.substring(0, 5)
    }

    // Try to find service name from different sources
    let serviceName = null

    // First try from event_data and metadata
    serviceName = eventData.service_name || eventData.service || metadata.service_name

    // If not found and we have appointment_id, try to find from appointments
    if (!serviceName && eventData.appointment_id && appointments.length > 0) {
      const relatedAppointment = appointments.find(apt => apt.id === eventData.appointment_id)
      if (relatedAppointment) {
        serviceName = relatedAppointment.service_name
      }
    }

    return {
      id: log.id,
      description: getEventDescription(log.event_type, eventData),
      status,
      relativeTime: getRelativeTime(log.created_at),
      errorMessage: log.error_message,
      clientName,
      clientPhone,
      appointmentDate,
      appointmentTime,
      service: serviceName,
      confirmationCode: eventData.confirmation_code,
      metadata: { ...eventData, ...metadata },
      type: isWhatsAppActivity ? 'whatsapp' : 'general'
    }
  })
}

describe('processRecentActivities', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(parseISO).mockReturnValue(new Date('2024-01-15T14:30:00Z'))
    vi.mocked(isToday).mockReturnValue(true)
    vi.mocked(format).mockReturnValue('14:30')
  })

  it('should process WhatsApp activities correctly', () => {
    const mockLogs = [
      {
        id: '1',
        event_type: 'whatsapp_reminder_sent',
        status: 'success',
        created_at: '2024-01-15T14:30:00Z',
        event_data: {
          client_name: 'João Silva',
          phone: '5511999999999',
          confirmation_code: 'ABC123'
        },
        metadata: {
          formatted_date: '15 de janeiro de 2024',
          formatted_time: '14:30:00',
          service_name: 'Consulta Médica'
        }
      }
    ]

    const result = processRecentActivities(mockLogs)

    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      id: '1',
      description: 'Lembrete enviado via WhatsApp',
      status: 'success',
      relativeTime: 'Hoje às 14:30',
      errorMessage: undefined,
      clientName: 'João Silva',
      clientPhone: '+55 11 99999-9999',
      appointmentDate: '15 de janeiro de 2024',
      appointmentTime: '14:30',
      service: 'Consulta Médica',
      confirmationCode: 'ABC123',
      metadata: {
        client_name: 'João Silva',
        phone: '5511999999999',
        confirmation_code: 'ABC123',
        formatted_date: '15 de janeiro de 2024',
        formatted_time: '14:30:00',
        service_name: 'Consulta Médica'
      },
      type: 'whatsapp'
    })
  })

  it('should process general activities correctly', () => {
    const mockLogs = [
      {
        id: '2',
        event_type: 'appointment_confirmed',
        status: 'success',
        created_at: '2024-01-15T14:30:00Z',
        event_data: {
          client_name: 'Maria Santos'
        },
        metadata: {}
      }
    ]

    const result = processRecentActivities(mockLogs)

    expect(result).toHaveLength(1)
    expect(result[0].type).toBe('general')
    expect(result[0].description).toBe('Agendamento confirmado')
    expect(result[0].clientName).toBe('Maria Santos')
  })

  it('should handle error activities correctly', () => {
    const mockLogs = [
      {
        id: '3',
        event_type: 'whatsapp_message_sent',
        status: 'failed',
        created_at: '2024-01-15T14:30:00Z',
        error_message: 'Falha ao enviar mensagem',
        event_data: {},
        metadata: {}
      }
    ]

    const result = processRecentActivities(mockLogs)

    expect(result).toHaveLength(1)
    expect(result[0].status).toBe('error')
    expect(result[0].errorMessage).toBe('Falha ao enviar mensagem')
  })

  it('should handle missing data with default values', () => {
    const mockLogs = [
      {
        id: '4',
        event_type: 'whatsapp_reminder_sent',
        status: 'success',
        created_at: '2024-01-15T14:30:00Z',
        event_data: {},
        metadata: {}
      }
    ]

    const result = processRecentActivities(mockLogs)

    expect(result).toHaveLength(1)
    expect(result[0].clientName).toBe('Cliente não identificado')
    expect(result[0].clientPhone).toBe('Telefone não disponível')
    expect(result[0].appointmentDate).toBe('Data não disponível')
    expect(result[0].appointmentTime).toBe('Horário não disponível')
    expect(result[0].service).toBe(undefined)
  })

  it('should parse JSON strings in event_data and metadata', () => {
    const mockLogs = [
      {
        id: '5',
        event_type: 'whatsapp_reminder_sent',
        status: 'success',
        created_at: '2024-01-15T14:30:00Z',
        event_data: '{"client_name": "Pedro Costa"}',
        metadata: '{"service_name": "Fisioterapia"}'
      }
    ]

    const result = processRecentActivities(mockLogs)

    expect(result).toHaveLength(1)
    expect(result[0].clientName).toBe('Pedro Costa')
    expect(result[0].service).toBe('Fisioterapia')
  })

  it('should handle invalid JSON gracefully', () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    
    const mockLogs = [
      {
        id: '6',
        event_type: 'whatsapp_reminder_sent',
        status: 'success',
        created_at: '2024-01-15T14:30:00Z',
        event_data: 'invalid json',
        metadata: 'invalid json'
      }
    ]

    const result = processRecentActivities(mockLogs)

    expect(result).toHaveLength(1)
    expect(result[0].clientName).toBe('Cliente não identificado')
    expect(consoleSpy).toHaveBeenCalledWith('Failed to parse event_data:', 'invalid json')
    expect(consoleSpy).toHaveBeenCalledWith('Failed to parse metadata:', 'invalid json')
    
    consoleSpy.mockRestore()
  })

  it('should find service from appointments when appointment_id is provided', () => {
    const mockLogs = [
      {
        id: '7',
        event_type: 'whatsapp_reminder_sent',
        status: 'success',
        created_at: '2024-01-15T14:30:00Z',
        event_data: {
          appointment_id: 'apt-123'
        },
        metadata: {}
      }
    ]

    const mockAppointments = [
      {
        id: 'apt-123',
        service_name: 'Consulta Cardiológica'
      }
    ]

    const result = processRecentActivities(mockLogs, mockAppointments)

    expect(result).toHaveLength(1)
    expect(result[0].service).toBe('Consulta Cardiológica')
  })

  it('should format phone numbers correctly', () => {
    const mockLogs = [
      {
        id: '8',
        event_type: 'whatsapp_reminder_sent',
        status: 'success',
        created_at: '2024-01-15T14:30:00Z',
        event_data: {
          phone: '5511987654321'
        },
        metadata: {}
      }
    ]

    const result = processRecentActivities(mockLogs)

    expect(result).toHaveLength(1)
    expect(result[0].clientPhone).toBe('+55 11 98765-4321')
  })
})