import React, { Fragment } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  className = '',
}) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-xs sm:max-w-sm',
    md: 'max-w-sm sm:max-w-md',
    lg: 'max-w-md sm:max-w-lg',
    xl: 'max-w-lg sm:max-w-xl',
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto ios-modal-keyboard-fix">
      <div className="flex min-h-screen items-end justify-center px-2 sm:px-4 pt-2 sm:pt-4 pb-16 sm:pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div 
          className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" 
          onClick={onClose}
          aria-hidden="true"
        ></div>

        {/* This element is to trick the browser into centering the modal contents. */}
        <span className="hidden sm:inline-block sm:h-screen sm:align-middle" aria-hidden="true">&#8203;</span>
        
        <div 
          className={`inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:align-middle ${sizeClasses[size]} w-full mx-2 sm:mx-0 ios-form-card ${className}`}
        >
          {/* Modal header */}
          <div className="bg-white px-3 sm:px-4 py-2.5 sm:py-3 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-medium text-gray-900 truncate pr-2">{title}</h3>
            <button
              type="button"
              className="text-gray-400 hover:text-gray-500 focus:outline-none flex-shrink-0 p-1"
              onClick={onClose}
            >
              <span className="sr-only">Fechar</span>
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </div>
          
          {/* Modal content */}
          <div className="bg-white px-3 sm:px-4 py-3 sm:py-4">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

interface ModalFooterProps {
  children: React.ReactNode;
  className?: string;
}

export const ModalFooter: React.FC<ModalFooterProps> = ({ children, className = '' }) => {
  return (
    <div className={`bg-gray-50 px-3 sm:px-4 lg:px-6 py-2.5 sm:py-3 flex flex-col-reverse gap-2 sm:flex-row-reverse sm:gap-3 ${className}`}>
      {children}
    </div>
  );
};
