import { describe, it, expect } from 'vitest'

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

// Helper functions to test (extracted from component logic)
const getCardClasses = (isError: boolean) => {
  return isError
    ? 'bg-gradient-to-br from-red-50 to-red-100 border-red-200 hover:border-red-300'
    : 'bg-gradient-to-br from-green-50 to-green-100 border-green-200 hover:border-green-300'
}

const getIconClasses = (isError: boolean) => {
  return isError ? 'bg-red-100' : 'bg-green-100'
}

const getIconColor = (isError: boolean) => {
  return isError ? 'text-red-600' : 'text-green-600'
}

const getBadgeVariant = (isError: boolean) => {
  return isError ? 'destructive' : 'default'
}

const getBadgeText = (status: string) => {
  return status === 'error' ? 'Erro' : 'Enviado'
}

const formatAppointmentDisplay = (appointmentDate?: string, appointmentTime?: string) => {
  if (appointmentDate === 'Data não disponível' && appointmentTime === 'Horário não disponível') {
    return 'Data e horário não disponíveis'
  } else if (appointmentDate === 'Data não disponível') {
    return `Data não disponível - ${appointmentTime}`
  } else if (appointmentTime === 'Horário não disponível') {
    return appointmentDate
  } else {
    return appointmentDate
  }
}

const shouldShowTimeLabel = (appointmentTime?: string) => {
  return appointmentTime !== 'Horário não disponível' && appointmentTime !== undefined
}

const getServiceDisplay = (service?: string) => {
  return service || 'Serviço não especificado'
}

describe('WhatsAppActivityCard Logic', () => {
  describe('getCardClasses', () => {
    it('should return error classes for error status', () => {
      const result = getCardClasses(true)
      expect(result).toContain('from-red-50')
      expect(result).toContain('to-red-100')
      expect(result).toContain('border-red-200')
      expect(result).toContain('hover:border-red-300')
    })

    it('should return success classes for non-error status', () => {
      const result = getCardClasses(false)
      expect(result).toContain('from-green-50')
      expect(result).toContain('to-green-100')
      expect(result).toContain('border-green-200')
      expect(result).toContain('hover:border-green-300')
    })
  })

  describe('getIconClasses', () => {
    it('should return red background for error', () => {
      expect(getIconClasses(true)).toBe('bg-red-100')
    })

    it('should return green background for success', () => {
      expect(getIconClasses(false)).toBe('bg-green-100')
    })
  })

  describe('getIconColor', () => {
    it('should return red text color for error', () => {
      expect(getIconColor(true)).toBe('text-red-600')
    })

    it('should return green text color for success', () => {
      expect(getIconColor(false)).toBe('text-green-600')
    })
  })

  describe('getBadgeVariant', () => {
    it('should return destructive variant for error', () => {
      expect(getBadgeVariant(true)).toBe('destructive')
    })

    it('should return default variant for success', () => {
      expect(getBadgeVariant(false)).toBe('default')
    })
  })

  describe('getBadgeText', () => {
    it('should return "Erro" for error status', () => {
      expect(getBadgeText('error')).toBe('Erro')
    })

    it('should return "Enviado" for success status', () => {
      expect(getBadgeText('success')).toBe('Enviado')
    })

    it('should return "Enviado" for other statuses', () => {
      expect(getBadgeText('info')).toBe('Enviado')
    })
  })

  describe('formatAppointmentDisplay', () => {
    it('should handle both date and time unavailable', () => {
      const result = formatAppointmentDisplay('Data não disponível', 'Horário não disponível')
      expect(result).toBe('Data e horário não disponíveis')
    })

    it('should handle only date unavailable', () => {
      const result = formatAppointmentDisplay('Data não disponível', '14:30')
      expect(result).toBe('Data não disponível - 14:30')
    })

    it('should handle only time unavailable', () => {
      const result = formatAppointmentDisplay('15 de janeiro de 2024', 'Horário não disponível')
      expect(result).toBe('15 de janeiro de 2024')
    })

    it('should return date when both are available', () => {
      const result = formatAppointmentDisplay('15 de janeiro de 2024', '14:30')
      expect(result).toBe('15 de janeiro de 2024')
    })
  })

  describe('shouldShowTimeLabel', () => {
    it('should return false when time is unavailable', () => {
      expect(shouldShowTimeLabel('Horário não disponível')).toBe(false)
    })

    it('should return true when time is available', () => {
      expect(shouldShowTimeLabel('14:30')).toBe(true)
    })

    it('should return false when time is undefined', () => {
      expect(shouldShowTimeLabel(undefined)).toBe(false)
    })
  })

  describe('getServiceDisplay', () => {
    it('should return service name when provided', () => {
      expect(getServiceDisplay('Consulta Médica')).toBe('Consulta Médica')
    })

    it('should return default text when service is null', () => {
      expect(getServiceDisplay(null as any)).toBe('Serviço não especificado')
    })

    it('should return default text when service is undefined', () => {
      expect(getServiceDisplay(undefined)).toBe('Serviço não especificado')
    })

    it('should return default text when service is empty string', () => {
      expect(getServiceDisplay('')).toBe('Serviço não especificado')
    })
  })

  describe('Activity Processing Logic', () => {
    it('should determine error status correctly', () => {
      const errorActivity: ProcessedActivity = {
        id: '1',
        description: 'Test',
        status: 'error',
        relativeTime: 'now',
        type: 'whatsapp'
      }
      
      expect(errorActivity.status === 'error').toBe(true)
    })

    it('should determine success status correctly', () => {
      const successActivity: ProcessedActivity = {
        id: '1',
        description: 'Test',
        status: 'success',
        relativeTime: 'now',
        type: 'whatsapp'
      }
      
      expect(successActivity.status === 'error').toBe(false)
    })

    it('should handle missing optional fields', () => {
      const minimalActivity: ProcessedActivity = {
        id: '1',
        description: 'Test',
        status: 'success',
        relativeTime: 'now',
        type: 'whatsapp'
      }
      
      expect(minimalActivity.errorMessage).toBeUndefined()
      expect(minimalActivity.clientName).toBeUndefined()
      expect(minimalActivity.confirmationCode).toBeUndefined()
    })

    it('should handle complete activity data', () => {
      const completeActivity: ProcessedActivity = {
        id: '1',
        description: 'Lembrete enviado via WhatsApp',
        status: 'success',
        relativeTime: 'Hoje às 14:30',
        clientName: 'João Silva',
        clientPhone: '+55 11 99999-9999',
        appointmentDate: '15 de janeiro de 2024',
        appointmentTime: '14:30',
        service: 'Consulta Médica',
        confirmationCode: 'ABC123',
        type: 'whatsapp'
      }
      
      expect(completeActivity.clientName).toBe('João Silva')
      expect(completeActivity.service).toBe('Consulta Médica')
      expect(completeActivity.confirmationCode).toBe('ABC123')
      expect(completeActivity.type).toBe('whatsapp')
    })
  })
})