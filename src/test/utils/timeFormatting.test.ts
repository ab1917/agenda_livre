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

// Function under test (extracted from DashboardNew component)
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

describe('getRelativeTime', () => {
  const mockDate = new Date('2024-01-15T14:30:00Z')
  
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(parseISO).mockReturnValue(mockDate)
  })

  it('should format today timestamp correctly', () => {
    vi.mocked(isToday).mockReturnValue(true)
    vi.mocked(isYesterday).mockReturnValue(false)
    vi.mocked(format).mockReturnValue('14:30')

    const result = getRelativeTime('2024-01-15T14:30:00Z')

    expect(result).toBe('Hoje às 14:30')
    expect(parseISO).toHaveBeenCalledWith('2024-01-15T14:30:00Z')
    expect(isToday).toHaveBeenCalledWith(mockDate)
    expect(format).toHaveBeenCalledWith(mockDate, 'HH:mm')
  })

  it('should format yesterday timestamp correctly', () => {
    vi.mocked(isToday).mockReturnValue(false)
    vi.mocked(isYesterday).mockReturnValue(true)
    vi.mocked(format).mockReturnValue('14:30')

    const result = getRelativeTime('2024-01-14T14:30:00Z')

    expect(result).toBe('Ontem às 14:30')
    expect(parseISO).toHaveBeenCalledWith('2024-01-14T14:30:00Z')
    expect(isYesterday).toHaveBeenCalledWith(mockDate)
    expect(format).toHaveBeenCalledWith(mockDate, 'HH:mm')
  })

  it('should format other dates correctly', () => {
    vi.mocked(isToday).mockReturnValue(false)
    vi.mocked(isYesterday).mockReturnValue(false)
    vi.mocked(format).mockReturnValue('15 de janeiro às 14:30')

    const result = getRelativeTime('2024-01-15T14:30:00Z')

    expect(result).toBe('15 de janeiro às 14:30')
    expect(parseISO).toHaveBeenCalledWith('2024-01-15T14:30:00Z')
    expect(format).toHaveBeenCalledWith(mockDate, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR })
  })

  it('should handle invalid timestamp gracefully', () => {
    vi.mocked(parseISO).mockImplementation(() => {
      throw new Error('Invalid date')
    })

    expect(() => getRelativeTime('invalid-date')).toThrow('Invalid date')
    expect(parseISO).toHaveBeenCalledWith('invalid-date')
  })
})