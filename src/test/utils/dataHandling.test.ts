import { describe, it, expect, vi } from 'vitest'

// Helper functions under test (extracted from DashboardNew component)
const parseEventData = (eventData: any) => {
  try {
    return typeof eventData === 'string' ? JSON.parse(eventData) : eventData || {}
  } catch (e) {
    console.warn('Failed to parse event_data:', eventData)
    return {}
  }
}

const parseMetadata = (metadata: any) => {
  try {
    return typeof metadata === 'string' ? JSON.parse(metadata) : metadata || {}
  } catch (e) {
    console.warn('Failed to parse metadata:', metadata)
    return {}
  }
}

const getClientName = (eventData: any) => {
  return eventData?.client_name || 'Cliente não identificado'
}

const getClientPhone = (eventData: any) => {
  return eventData?.phone ?
    eventData.phone.replace(/^55/, '+55 ').replace(/(\d{2})(\d{5})(\d{4})/, '$1 $2-$3') :
    'Telefone não disponível'
}

const getAppointmentDate = (metadata: any) => {
  return metadata.formatted_date || 'Data não disponível'
}

const getAppointmentTime = (metadata: any) => {
  return metadata.formatted_time ? metadata.formatted_time.substring(0, 5) : 'Horário não disponível'
}

const getServiceName = (eventData: any, metadata: any, appointments: any[] = []) => {
  // First try from event_data and metadata
  let serviceName = eventData.service_name || eventData.service || metadata.service_name

  // If not found and we have appointment_id, try to find from appointments
  if (!serviceName && eventData.appointment_id && appointments.length > 0) {
    const relatedAppointment = appointments.find(apt => apt.id === eventData.appointment_id)
    if (relatedAppointment) {
      serviceName = relatedAppointment.service_name
    }
  }

  return serviceName
}

const determineActivityType = (eventType: string) => {
  const isWhatsAppActivity = eventType?.includes('REMINDER') ||
    eventType?.includes('CONFIRMATION') ||
    eventType?.includes('MESSAGE') ||
    eventType?.includes('whatsapp')

  return isWhatsAppActivity ? 'whatsapp' : 'general'
}

const determineStatus = (log: any) => {
  return log.error_message ? 'error' :
    log.status === 'success' ? 'success' :
      log.status === 'failed' ? 'error' : 'success' // Default to success for completed activities
}

describe('Data Handling Functions', () => {
  describe('parseEventData', () => {
    it('should parse valid JSON string', () => {
      const jsonString = '{"client_name": "João Silva", "phone": "11999999999"}'
      const result = parseEventData(jsonString)
      
      expect(result).toEqual({
        client_name: 'João Silva',
        phone: '11999999999'
      })
    })

    it('should return object as-is when already parsed', () => {
      const obj = { client_name: 'Maria Santos', phone: '11888888888' }
      const result = parseEventData(obj)
      
      expect(result).toEqual(obj)
    })

    it('should return empty object for null/undefined', () => {
      expect(parseEventData(null)).toEqual({})
      expect(parseEventData(undefined)).toEqual({})
    })

    it('should handle invalid JSON gracefully', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      
      const result = parseEventData('invalid json')
      
      expect(result).toEqual({})
      expect(consoleSpy).toHaveBeenCalledWith('Failed to parse event_data:', 'invalid json')
      
      consoleSpy.mockRestore()
    })
  })

  describe('parseMetadata', () => {
    it('should parse valid JSON string', () => {
      const jsonString = '{"formatted_date": "15 de janeiro", "service_name": "Consulta"}'
      const result = parseMetadata(jsonString)
      
      expect(result).toEqual({
        formatted_date: '15 de janeiro',
        service_name: 'Consulta'
      })
    })

    it('should handle invalid JSON gracefully', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      
      const result = parseMetadata('invalid json')
      
      expect(result).toEqual({})
      expect(consoleSpy).toHaveBeenCalledWith('Failed to parse metadata:', 'invalid json')
      
      consoleSpy.mockRestore()
    })
  })

  describe('getClientName', () => {
    it('should return client name when available', () => {
      const eventData = { client_name: 'Pedro Costa' }
      expect(getClientName(eventData)).toBe('Pedro Costa')
    })

    it('should return default when client name is missing', () => {
      expect(getClientName({})).toBe('Cliente não identificado')
      expect(getClientName({ other_field: 'value' })).toBe('Cliente não identificado')
    })

    it('should handle null/undefined eventData', () => {
      expect(getClientName(null)).toBe('Cliente não identificado')
      expect(getClientName(undefined)).toBe('Cliente não identificado')
    })
  })

  describe('getClientPhone', () => {
    it('should format Brazilian phone number correctly', () => {
      const eventData = { phone: '5511999999999' }
      expect(getClientPhone(eventData)).toBe('+55 11 99999-9999')
    })

    it('should format phone number without country code', () => {
      const eventData = { phone: '11999999999' }
      expect(getClientPhone(eventData)).toBe('11 99999-9999')
    })

    it('should return default when phone is missing', () => {
      expect(getClientPhone({})).toBe('Telefone não disponível')
      expect(getClientPhone({ other_field: 'value' })).toBe('Telefone não disponível')
    })

    it('should handle empty phone number', () => {
      const eventData = { phone: '' }
      expect(getClientPhone(eventData)).toBe('Telefone não disponível')
    })
  })

  describe('getAppointmentDate', () => {
    it('should return formatted date when available', () => {
      const metadata = { formatted_date: '15 de janeiro de 2024' }
      expect(getAppointmentDate(metadata)).toBe('15 de janeiro de 2024')
    })

    it('should return default when date is missing', () => {
      expect(getAppointmentDate({})).toBe('Data não disponível')
      expect(getAppointmentDate({ other_field: 'value' })).toBe('Data não disponível')
    })
  })

  describe('getAppointmentTime', () => {
    it('should return formatted time when available', () => {
      const metadata = { formatted_time: '14:30:00' }
      expect(getAppointmentTime(metadata)).toBe('14:30')
    })

    it('should handle time without seconds', () => {
      const metadata = { formatted_time: '14:30' }
      expect(getAppointmentTime(metadata)).toBe('14:30')
    })

    it('should return default when time is missing', () => {
      expect(getAppointmentTime({})).toBe('Horário não disponível')
      expect(getAppointmentTime({ other_field: 'value' })).toBe('Horário não disponível')
    })
  })

  describe('getServiceName', () => {
    it('should return service name from eventData', () => {
      const eventData = { service_name: 'Consulta Médica' }
      const metadata = {}
      
      expect(getServiceName(eventData, metadata)).toBe('Consulta Médica')
    })

    it('should return service from eventData.service field', () => {
      const eventData = { service: 'Fisioterapia' }
      const metadata = {}
      
      expect(getServiceName(eventData, metadata)).toBe('Fisioterapia')
    })

    it('should return service name from metadata', () => {
      const eventData = {}
      const metadata = { service_name: 'Psicologia' }
      
      expect(getServiceName(eventData, metadata)).toBe('Psicologia')
    })

    it('should find service from appointments when appointment_id is provided', () => {
      const eventData = { appointment_id: 'apt-123' }
      const metadata = {}
      const appointments = [
        { id: 'apt-123', service_name: 'Cardiologia' },
        { id: 'apt-456', service_name: 'Dermatologia' }
      ]
      
      expect(getServiceName(eventData, metadata, appointments)).toBe('Cardiologia')
    })

    it('should return null when no service is found', () => {
      const eventData = {}
      const metadata = {}
      
      expect(getServiceName(eventData, metadata)).toBe(undefined)
    })

    it('should prioritize eventData over metadata', () => {
      const eventData = { service_name: 'Consulta A' }
      const metadata = { service_name: 'Consulta B' }
      
      expect(getServiceName(eventData, metadata)).toBe('Consulta A')
    })
  })

  describe('determineActivityType', () => {
    it('should identify WhatsApp activities correctly', () => {
      expect(determineActivityType('whatsapp_reminder_sent')).toBe('whatsapp')
      expect(determineActivityType('whatsapp_confirmation_sent')).toBe('whatsapp')
      expect(determineActivityType('whatsapp_message_sent')).toBe('whatsapp')
      expect(determineActivityType('REMINDER_SENT')).toBe('whatsapp')
      expect(determineActivityType('CONFIRMATION_SENT')).toBe('whatsapp')
      expect(determineActivityType('MESSAGE_SENT')).toBe('whatsapp')
    })

    it('should identify general activities correctly', () => {
      expect(determineActivityType('appointment_confirmed')).toBe('general')
      expect(determineActivityType('appointment_cancelled')).toBe('general')
      expect(determineActivityType('custom_event')).toBe('general')
    })

    it('should handle null/undefined event types', () => {
      expect(determineActivityType(null as any)).toBe('general')
      expect(determineActivityType(undefined as any)).toBe('general')
    })
  })

  describe('determineStatus', () => {
    it('should return error when error_message is present', () => {
      const log = { error_message: 'Connection failed', status: 'success' }
      expect(determineStatus(log)).toBe('error')
    })

    it('should return success when status is success', () => {
      const log = { status: 'success' }
      expect(determineStatus(log)).toBe('success')
    })

    it('should return error when status is failed', () => {
      const log = { status: 'failed' }
      expect(determineStatus(log)).toBe('error')
    })

    it('should default to success for other statuses', () => {
      const log = { status: 'completed' }
      expect(determineStatus(log)).toBe('success')
      
      const logWithoutStatus = {}
      expect(determineStatus(logWithoutStatus)).toBe('success')
    })
  })
})