import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, ChevronLeft, ChevronRight, Grid3X3, List, Clock, User, Phone, MapPin, X, Edit2, AlertTriangle } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths, startOfWeek, endOfWeek, isToday, addWeeks, subWeeks, addDays, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Appointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  client_name: string;
  client_phone: string;
  client_email?: string;
  status: string;
  notes?: string;
  service?: {
    name: string;
    duration?: number;
  };
  total_price?: number;
}

interface UnifiedCalendarProps {
  appointments: Appointment[];
  onAppointmentClick?: (appointment: Appointment) => void;
  onDateSelect?: (date: Date) => void;
  onStatusUpdate?: (appointmentId: string, status: string) => void;
  onReschedule?: (appointmentId: string, newDate: string, newTime: string) => void;
}

type ViewMode = 'month' | 'week' | 'day' | 'list';

const UnifiedCalendar: React.FC<UnifiedCalendarProps> = ({
  appointments,
  onAppointmentClick,
  onDateSelect,
  onStatusUpdate,
  onReschedule
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('month');

  // Modal de edição/cancelamento
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [editMode, setEditMode] = useState<'view' | 'cancel' | 'reschedule'>('view');

  // Sincroniza selectedDate com currentDate quando mudar para modo dia
  useEffect(() => {
    if (viewMode === 'day') {
      setSelectedDate(currentDate);
    }
  }, [viewMode, currentDate]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      case 'completed': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'confirmed': return 'Confirmado';
      case 'pending': return 'Pendente';
      case 'cancelled': return 'Cancelado';
      case 'completed': return 'Concluído';
      default: return status;
    }
  };

  const getAppointmentsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return appointments.filter(apt => apt.appointment_date === dateStr);
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    let newDate;
    if (viewMode === 'month') {
      newDate = direction === 'prev' ? subMonths(currentDate, 1) : addMonths(currentDate, 1);
    } else if (viewMode === 'week') {
      newDate = direction === 'prev' ? subWeeks(currentDate, 1) : addWeeks(currentDate, 1);
    } else if (viewMode === 'day') {
      newDate = direction === 'prev' ? subDays(currentDate, 1) : addDays(currentDate, 1);
      setSelectedDate(newDate); // Sincroniza selectedDate com currentDate no modo dia
    }
    setCurrentDate(newDate);
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    onDateSelect?.(date);
  };

  const openAppointmentModal = (apt: Appointment) => {
    setEditingAppointment(apt);
    setCancelReason('');
    setRescheduleDate(apt.appointment_date);
    setRescheduleTime(apt.appointment_time.slice(0, 5));
    setEditMode('view');
  };

  const closeModal = () => {
    setEditingAppointment(null);
    setEditMode('view');
  };

  const handleConfirmCancel = () => {
    if (!editingAppointment) return;
    onStatusUpdate?.(editingAppointment.id, 'cancelled');
    closeModal();
  };

  const handleConfirmReschedule = () => {
    if (!editingAppointment || !rescheduleDate || !rescheduleTime) return;
    if (onReschedule) {
      onReschedule(editingAppointment.id, rescheduleDate, rescheduleTime);
    } else {
      // fallback: update via status update not ideal, but signal caller
      onStatusUpdate?.(editingAppointment.id, 'rescheduled');
    }
    closeModal();
  };

  const handleMarkCompleted = (apt: Appointment) => {
    onStatusUpdate?.(apt.id, 'completed');
    closeModal();
  };

  const renderMonthView = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
    const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

    const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    return (
      <div className="h-full">
        {/* Header do calendário */}
        <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-t-lg overflow-hidden">
          {weekDays.map(day => (
            <div key={day} className="bg-gray-50 p-1 sm:p-2 lg:p-3 text-center text-xs sm:text-sm font-medium text-gray-700">
              {day}
            </div>
          ))}
        </div>
        
        {/* Grid do calendário */}
        <div className="grid grid-cols-7 gap-px bg-gray-200 flex-1">
          {days.map((day, index) => {
            const dayAppointments = getAppointmentsForDate(day);
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isSelected = isSameDay(day, selectedDate);
            const isDayToday = isToday(day);
            
            return (
              <div
                key={index}
                className={`bg-white p-1 sm:p-2 min-h-[80px] sm:min-h-[100px] lg:min-h-[120px] cursor-pointer hover:bg-gray-50 transition-colors ${
                  isSelected ? 'ring-2 ring-blue-500' : ''
                } ${
                  !isCurrentMonth ? 'text-gray-400 bg-gray-50' : ''
                }`}
                onClick={() => handleDateClick(day)}
              >
                <div className={`text-xs sm:text-sm font-medium mb-1 ${
                  isDayToday ? 'bg-blue-600 text-white rounded-full w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center text-xs sm:text-sm' : ''
                }`}>
                  {format(day, 'd')}
                </div>
                
                {/* Agendamentos do dia */}
                <div className="space-y-0.5 sm:space-y-1">
                  {dayAppointments.slice(0, window.innerWidth < 640 ? 2 : 3).map((apt, aptIndex) => (
                    <div
                      key={apt.id}
                      className={`text-[10px] sm:text-xs p-0.5 sm:p-1 rounded border cursor-pointer hover:shadow-sm transition-shadow ${
                        getStatusColor(apt.status)
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openAppointmentModal(apt);
                      }}
                    >
                      <div className="font-medium truncate">{apt.appointment_time}</div>
                      <div className="truncate">{apt.client_name}</div>
                    </div>
                  ))}
                  {dayAppointments.length > (window.innerWidth < 640 ? 2 : 3) && (
                    <div className="text-[10px] sm:text-xs text-gray-500 text-center">
                      +{dayAppointments.length - (window.innerWidth < 640 ? 2 : 3)} mais
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderListView = () => {
    const sortedAppointments = [...appointments]
      .sort((a, b) => {
        const dateCompare = a.appointment_date.localeCompare(b.appointment_date);
        if (dateCompare !== 0) return dateCompare;
        return a.appointment_time.localeCompare(b.appointment_time);
      });

    return (
      <div className="space-y-2 sm:space-y-4 max-h-[600px] overflow-y-auto">
        {sortedAppointments.map((appointment) => (
          <div
            key={appointment.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow cursor-pointer space-y-2 sm:space-y-0"
            onClick={() => openAppointmentModal(appointment)}
          >
            <div className="flex items-start sm:items-center space-x-3 sm:space-x-4 flex-1">
              <div className="text-center flex-shrink-0">
                <div className="text-xs sm:text-sm font-medium text-gray-900">
                  {format(new Date(appointment.appointment_date + 'T00:00:00'), 'dd/MM')}
                </div>
                <div className="text-[10px] sm:text-xs text-gray-500">
                  {format(new Date(appointment.appointment_date + 'T00:00:00'), 'EEE', { locale: ptBR })}
                </div>
              </div>
              
              <div className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm font-medium text-blue-600 flex-shrink-0">
                <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>{appointment.appointment_time}</span>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-1 sm:space-x-2 mb-1">
                  <User className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                  <span className="font-medium text-gray-900 text-sm sm:text-base truncate">{appointment.client_name}</span>
                </div>
                <div className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm text-gray-600">
                  <Phone className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                  <span className="truncate">{appointment.client_phone}</span>
                </div>
                {appointment.service && (
                  <div className="text-xs sm:text-sm text-blue-600 mt-1 truncate">
                    {appointment.service.name}
                  </div>
                )}
                {appointment.notes && (
                  <div className="text-[10px] sm:text-xs text-gray-500 mt-1 italic truncate">
                    {appointment.notes}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start space-x-2 sm:space-x-0 sm:space-y-2 flex-shrink-0">
              <Badge className={`${getStatusColor(appointment.status)} text-xs`}>
                {getStatusLabel(appointment.status)}
              </Badge>
              
              {appointment.status === 'pending' && onStatusUpdate && (
                <div className="flex space-x-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStatusUpdate(appointment.id, 'confirmed');
                    }}
                    className="text-xs px-2 h-7 sm:h-8"
                  >
                    Confirmar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStatusUpdate(appointment.id, 'cancelled');
                    }}
                    className="text-red-600 hover:text-red-700 text-xs px-2 h-7 sm:h-8"
                  >
                    Cancelar
                  </Button>
                </div>
              )}
              
              {appointment.status === 'confirmed' && onStatusUpdate && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStatusUpdate(appointment.id, 'completed');
                  }}
                  className="text-xs px-2 h-7 sm:h-8"
                >
                  Concluir
                </Button>
              )}
            </div>
          </div>
        ))}
        
        {sortedAppointments.length === 0 && (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Nenhum agendamento encontrado</p>
            <p className="text-gray-400 text-sm mt-2">Os agendamentos aparecerão aqui quando forem criados</p>
          </div>
        )}
      </div>
    );
  };

  const renderWeekView = () => {
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
    const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
    const weekDayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    return (
      <div className="h-full">
        {/* Header da semana */}
        <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-t-lg overflow-hidden">
          {weekDayNames.map((dayName, index) => {
            const day = weekDays[index];
            const isSelected = isSameDay(day, selectedDate);
            const isDayToday = isToday(day);
            
            return (
              <div 
                key={index} 
                className={`bg-gray-50 p-3 text-center cursor-pointer hover:bg-gray-100 transition-colors ${
                  isSelected ? 'bg-blue-50 border-b-2 border-blue-500' : ''
                }`}
                onClick={() => handleDateClick(day)}
              >
                <div className="text-sm font-medium text-gray-700">{dayName}</div>
                <div className={`text-lg font-bold mt-1 ${
                  isDayToday ? 'bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center mx-auto' : 'text-gray-900'
                }`}>
                  {format(day, 'd')}
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Grid da semana */}
        <div className="grid grid-cols-7 gap-px bg-gray-200 flex-1">
          {weekDays.map((day, index) => {
            const dayAppointments = getAppointmentsForDate(day)
              .sort((a, b) => a.appointment_time.localeCompare(b.appointment_time));
            const isSelected = isSameDay(day, selectedDate);
            
            return (
              <div
                key={index}
                className={`bg-white p-3 min-h-[400px] cursor-pointer hover:bg-gray-50 transition-colors ${
                  isSelected ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => handleDateClick(day)}
              >
                {/* Agendamentos do dia */}
                <div className="space-y-2">
                  {dayAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className={`text-xs p-2 rounded border cursor-pointer hover:shadow-sm transition-shadow ${
                        getStatusColor(apt.status)
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openAppointmentModal(apt);
                      }}
                    >
                      <div className="font-medium">{apt.appointment_time}</div>
                      <div className="truncate">{apt.client_name}</div>
                      {apt.service && (
                        <div className="truncate text-gray-600">{apt.service.name}</div>
                      )}
                    </div>
                  ))}
                  {dayAppointments.length === 0 && (
                    <div className="text-xs text-gray-400 text-center py-4">
                      Sem agendamentos
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDayView = () => {
    const dayAppointments = getAppointmentsForDate(selectedDate)
      .sort((a, b) => a.appointment_time.localeCompare(b.appointment_time));

    return (
      <div className="space-y-4">
        <div className="text-center mb-6">
          <h3 className="text-lg font-semibold text-gray-900">
            {format(selectedDate, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </h3>
          <p className="text-sm text-gray-600">
            {dayAppointments.length} agendamento(s) para este dia
          </p>
        </div>
        
        {dayAppointments.length > 0 ? (
          <div className="space-y-3">
            {dayAppointments.map((appointment) => (
              <div
                key={appointment.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => openAppointmentModal(appointment)}
              >
                <div className="flex items-center space-x-4">
                  <div className="text-lg font-medium text-blue-600 w-20">
                    {appointment.appointment_time}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{appointment.client_name}</p>
                    <p className="text-sm text-gray-600">{appointment.client_phone}</p>
                    {appointment.service && (
                      <p className="text-sm text-blue-600">{appointment.service.name}</p>
                    )}
                    {appointment.notes && (
                      <p className="text-xs text-gray-500 mt-1 italic">{appointment.notes}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className={getStatusColor(appointment.status)}>
                    {getStatusLabel(appointment.status)}
                  </Badge>
                  {appointment.status === 'pending' && onStatusUpdate && (
                    <div className="flex space-x-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStatusUpdate(appointment.id, 'confirmed');
                        }}
                      >
                        Confirmar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStatusUpdate(appointment.id, 'cancelled');
                        }}
                        className="text-red-600 hover:text-red-700"
                      >
                        Cancelar
                      </Button>
                    </div>
                  )}
                  {appointment.status === 'confirmed' && onStatusUpdate && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onStatusUpdate(appointment.id, 'completed');
                      }}
                    >
                      Concluir
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Nenhum agendamento para este dia</p>
            <p className="text-gray-400 text-sm mt-2">Selecione outro dia ou crie um novo agendamento</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
    <Card className="h-full">
      <CardHeader>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-3 sm:space-y-0">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-lg sm:text-xl">Agenda</span>
            </CardTitle>
          </div>
          
          {(viewMode === 'month' || viewMode === 'week' || viewMode === 'day') && (
            <div className="flex items-center space-x-1 sm:space-x-2 order-3 sm:order-2">
              <Button variant="outline" size="sm" onClick={() => navigateDate('prev')} className="h-8 w-8 sm:h-9 sm:w-9 p-0">
                <ChevronLeft className="w-3 h-3 sm:w-4 sm:h-4" />
              </Button>
              <span className="text-sm sm:text-base lg:text-lg font-medium min-w-[140px] sm:min-w-[180px] lg:min-w-[200px] text-center px-1">
                {viewMode === 'month' && format(currentDate, "MMMM 'de' yyyy", { locale: ptBR })}
                {viewMode === 'week' && `${format(startOfWeek(currentDate, { weekStartsOn: 0 }), "dd/MM", { locale: ptBR })} - ${format(endOfWeek(currentDate, { weekStartsOn: 0 }), "dd/MM/yyyy", { locale: ptBR })}`}
                {viewMode === 'day' && format(currentDate, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </span>
              <Button variant="outline" size="sm" onClick={() => navigateDate('next')} className="h-8 w-8 sm:h-9 sm:w-9 p-0">
                <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4" />
              </Button>
            </div>
          )}
          
          <div className="flex items-center space-x-1 order-2 sm:order-3 w-full sm:w-auto">
            <Button
              variant={viewMode === 'month' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('month')}
              className="flex-1 sm:flex-none text-xs sm:text-sm h-8 sm:h-9 px-2 sm:px-3"
            >
              <Grid3X3 className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
              <span className="hidden sm:inline">Mês</span>
            </Button>
            <Button
              variant={viewMode === 'week' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('week')}
              className="flex-1 sm:flex-none text-xs sm:text-sm h-8 sm:h-9 px-2 sm:px-3"
            >
              <Grid3X3 className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
              <span className="hidden sm:inline">Semana</span>
            </Button>
            <Button
              variant={viewMode === 'day' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('day')}
              className="flex-1 sm:flex-none text-xs sm:text-sm h-8 sm:h-9 px-2 sm:px-3"
            >
              <Calendar className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
              <span className="hidden sm:inline">Dia</span>
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
              className="flex-1 sm:flex-none text-xs sm:text-sm h-8 sm:h-9 px-2 sm:px-3"
            >
              <List className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
              <span className="hidden sm:inline">Lista</span>
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="h-full p-6">
        {viewMode === 'month' && renderMonthView()}
        {viewMode === 'week' && renderWeekView()}
        {viewMode === 'day' && renderDayView()}
        {viewMode === 'list' && renderListView()}
      </CardContent>
    </Card>

    {/* Modal de Edição/Cancelamento/Reagendamento */}
    {editingAppointment && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b">
            <h2 className="text-lg font-semibold text-gray-900">
              {editMode === 'cancel' ? 'Cancelar Agendamento' :
               editMode === 'reschedule' ? 'Reagendar' :
               'Detalhes do Agendamento'}
            </h2>
            <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            {/* Info do agendamento */}
            {editMode === 'view' && (
              <>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="font-medium">{editingAppointment.client_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span>{editingAppointment.client_phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span>{format(new Date(editingAppointment.appointment_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })} às {editingAppointment.appointment_time.slice(0, 5)}</span>
                  </div>
                  {editingAppointment.service && (
                    <div className="text-sm text-blue-600 font-medium">{editingAppointment.service.name}</div>
                  )}
                  <Badge className={getStatusColor(editingAppointment.status)}>
                    {getStatusLabel(editingAppointment.status)}
                  </Badge>
                </div>

                {/* Ações */}
                <div className="space-y-2">
                  {editingAppointment.status !== 'cancelled' && editingAppointment.status !== 'completed' && (
                    <>
                      <Button
                        className="w-full"
                        variant="outline"
                        onClick={() => setEditMode('reschedule')}
                      >
                        <Edit2 className="w-4 h-4 mr-2" />
                        Reagendar
                      </Button>
                      {editingAppointment.status === 'confirmed' && (
                        <Button
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                          onClick={() => handleMarkCompleted(editingAppointment)}
                        >
                          Marcar como Concluído
                        </Button>
                      )}
                      {editingAppointment.status === 'pending' && (
                        <Button
                          className="w-full bg-green-600 hover:bg-green-700 text-white"
                          onClick={() => { onStatusUpdate?.(editingAppointment.id, 'confirmed'); closeModal(); }}
                        >
                          Confirmar Agendamento
                        </Button>
                      )}
                      <Button
                        className="w-full"
                        variant="outline"
                        onClick={() => setEditMode('cancel')}
                      >
                        <AlertTriangle className="w-4 h-4 mr-2 text-red-500" />
                        <span className="text-red-600">Cancelar Agendamento</span>
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}

            {/* Cancelamento */}
            {editMode === 'cancel' && (
              <>
                <p className="text-sm text-gray-600">Informe o motivo do cancelamento (opcional):</p>
                <textarea
                  value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)}
                  placeholder="Ex: Cliente solicitou, emergência..."
                  rows={3}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
                />
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setEditMode('view')}>Voltar</Button>
                  <Button className="flex-1 bg-red-600 hover:bg-red-700 text-white" onClick={handleConfirmCancel}>
                    Confirmar Cancelamento
                  </Button>
                </div>
              </>
            )}

            {/* Reagendamento */}
            {editMode === 'reschedule' && (
              <>
                <p className="text-sm text-gray-600">Selecione a nova data e horário:</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-700 block mb-1">Nova Data *</label>
                    <input
                      type="date"
                      value={rescheduleDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={e => setRescheduleDate(e.target.value)}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-700 block mb-1">Novo Horário *</label>
                    <input
                      type="time"
                      value={rescheduleTime}
                      onChange={e => setRescheduleTime(e.target.value)}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setEditMode('view')}>Voltar</Button>
                  <Button
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={handleConfirmReschedule}
                    disabled={!rescheduleDate || !rescheduleTime}
                  >
                    Confirmar Reagendamento
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    )}
  </>
  );
};

export default UnifiedCalendar;