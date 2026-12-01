import React, { useState } from 'react';
import { X, Calendar, Clock, User, FileText } from 'lucide-react';
import { useAppointments } from '@/hooks/useAppointments';
import { useProfessional } from '@/hooks/useProfessional';
import { useToast } from '@/hooks/use-toast';

interface NewAppointmentFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const NewAppointmentForm: React.FC<NewAppointmentFormProps> = ({ isOpen, onClose, onSuccess }) => {
  const { professional } = useProfessional();
  const { createAppointment } = useAppointments();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    date: '',
    time: '',
    service: '',
    notes: ''
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!professional?.id) {
      toast({
        title: "Erro",
        description: "Profissional não encontrado",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      const appointmentData = {
        professional_id: professional.id,
        client_name: formData.clientName,
        client_email: formData.clientEmail,
        client_phone: formData.clientPhone,
        appointment_date: formData.date,
        appointment_time: formData.time,
        service: formData.service,
        notes: formData.notes,
        status: 'confirmed'
      };

      await createAppointment(appointmentData);
      
      toast({
        title: "Sucesso!",
        description: "Agendamento criado com sucesso",
        variant: "default"
      });
      
      // Reset form
      setFormData({
        clientName: '',
        clientEmail: '',
        clientPhone: '',
        date: '',
        time: '',
        service: '',
        notes: ''
      });
      
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar agendamento. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm sm:max-w-md lg:max-w-lg mx-2 sm:mx-4 max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900">Novo Agendamento</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3 sm:space-y-4">
          {/* Cliente */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
              <User className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1" />
              Nome do Cliente *
            </label>
            <input
              type="text"
              name="clientName"
              value={formData.clientName}
              onChange={handleInputChange}
              required
              className="w-full px-2 sm:px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-xs sm:text-sm h-9 sm:h-10"
              placeholder="Digite o nome do cliente"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              name="clientEmail"
              value={formData.clientEmail}
              onChange={handleInputChange}
              className="w-full px-2 sm:px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-xs sm:text-sm h-9 sm:h-10"
              placeholder="email@exemplo.com"
            />
          </div>

          {/* Telefone */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
              Telefone *
            </label>
            <input
              type="tel"
              name="clientPhone"
              value={formData.clientPhone}
              onChange={handleInputChange}
              required
              className="w-full px-2 sm:px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-xs sm:text-sm h-9 sm:h-10"
              placeholder="(11) 99999-9999"
            />
          </div>

          {/* Data e Horário em grid responsivo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {/* Data */}
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                <Calendar className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1" />
                Data *
              </label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                required
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-2 sm:px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-xs sm:text-sm h-9 sm:h-10"
              />
            </div>

            {/* Horário */}
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                <Clock className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1" />
                Horário *
              </label>
              <input
                type="time"
                name="time"
                value={formData.time}
                onChange={handleInputChange}
                required
                className="w-full px-2 sm:px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-xs sm:text-sm h-9 sm:h-10"
              />
            </div>
          </div>

          {/* Serviço */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
              Serviço *
            </label>
            <input
              type="text"
              name="service"
              value={formData.service}
              onChange={handleInputChange}
              required
              className="w-full px-2 sm:px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-xs sm:text-sm h-9 sm:h-10"
              placeholder="Digite o serviço"
            />
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
              <FileText className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1" />
              Observações
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              rows={3}
              className="w-full px-2 sm:px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-xs sm:text-sm min-h-[60px] sm:min-h-[72px] resize-none"
              placeholder="Observações adicionais (opcional)"
            />
          </div>

          {/* Botões */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-3 sm:pt-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:flex-1 px-3 sm:px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors text-xs sm:text-sm h-9 sm:h-10"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:flex-1 px-3 sm:px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs sm:text-sm h-9 sm:h-10 font-medium"
            >
              {isSubmitting ? 'Criando...' : 'Criar Agendamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewAppointmentForm;