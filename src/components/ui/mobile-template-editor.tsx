import React, { useState } from 'react';
import { Eye, EyeOff, Copy, Smartphone, Monitor } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MobileTextarea, MobileButton, MobileFormGroup } from './mobile-form';

interface MobileTemplateEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  variables?: string[];
  previewData?: Record<string, string>;
  className?: string;
}

export const MobileTemplateEditor: React.FC<MobileTemplateEditorProps> = ({
  value,
  onChange,
  placeholder = "Digite o template da mensagem...",
  label = "Template da Mensagem",
  variables = [],
  previewData = {},
  className = ''
}) => {
  const [showPreview, setShowPreview] = useState(false);
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop'>('mobile');

  const insertVariable = (variable: string) => {
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newValue = value.substring(0, start) + `{${variable}}` + value.substring(end);
      onChange(newValue);
      
      // Restore cursor position
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + variable.length + 2, start + variable.length + 2);
      }, 0);
    }
  };

  const generatePreview = () => {
    let preview = value;
    Object.entries(previewData).forEach(([key, val]) => {
      const regex = new RegExp(`{${key}}`, 'g');
      preview = preview.replace(regex, val);
    });
    return preview;
  };

  const copyTemplate = () => {
    navigator.clipboard.writeText(value);
    // You could add a toast notification here
  };

  return (
    <div className={cn('space-y-4', className)}>
      <MobileFormGroup label={label}>
        <div className="space-y-3">
          {/* Template Editor */}
          <div className="relative">
            <MobileTextarea
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              rows={6}
              className="min-h-[150px]"
            />
            
            {/* Character count */}
            <div className="absolute bottom-2 right-2 text-xs text-gray-500 bg-white px-2 py-1 rounded">
              {value.length} caracteres
            </div>
          </div>

          {/* Variable Buttons - Mobile Optimized */}
          {variables.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-gray-500">Toque para inserir variáveis:</p>
              <div className="flex flex-wrap gap-2">
                {variables.map((variable) => (
                  <button
                    key={variable}
                    onClick={() => insertVariable(variable)}
                    className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200 transition-colors touch-target"
                  >
                    {`{${variable}}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2">
            <MobileButton
              variant="secondary"
              size="sm"
              onClick={() => setShowPreview(!showPreview)}
              className="flex-1"
            >
              {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{showPreview ? 'Ocultar' : 'Visualizar'} Preview</span>
            </MobileButton>
            
            <MobileButton
              variant="secondary"
              size="sm"
              onClick={copyTemplate}
              className="flex-1"
            >
              <Copy className="w-4 h-4" />
              <span>Copiar</span>
            </MobileButton>
          </div>
        </div>
      </MobileFormGroup>

      {/* Preview Modal/Section */}
      {showPreview && (
        <div className="mobile-card space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-gray-900">Preview da Mensagem</h4>
            
            {/* Preview Mode Toggle - Desktop only */}
            <div className="hidden sm:flex items-center space-x-2">
              <button
                onClick={() => setPreviewMode('mobile')}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  previewMode === 'mobile' 
                    ? 'bg-blue-100 text-blue-600' 
                    : 'text-gray-400 hover:text-gray-600'
                )}
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPreviewMode('desktop')}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  previewMode === 'desktop' 
                    ? 'bg-blue-100 text-blue-600' 
                    : 'text-gray-400 hover:text-gray-600'
                )}
              >
                <Monitor className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {/* Preview Content */}
          <div className={cn(
            'rounded-lg p-4 border-2 border-dashed border-gray-200 bg-gray-50',
            previewMode === 'mobile' ? 'max-w-sm mx-auto' : 'w-full'
          )}>
            <div className="bg-white rounded-lg p-3 shadow-sm">
              <div className="flex items-start space-x-2">
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xs font-bold">W</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="bg-gray-100 rounded-lg p-3">
                    <pre className="text-sm text-gray-900 whitespace-pre-wrap font-sans">
                      {generatePreview() || 'Digite uma mensagem para ver o preview...'}
                    </pre>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date().toLocaleTimeString('pt-BR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Preview Info */}
          <div className="text-xs text-gray-500 space-y-1">
            <p>• Preview mostra como a mensagem aparecerá no WhatsApp</p>
            <p>• Variáveis são substituídas pelos dados reais do agendamento</p>
            {previewMode === 'mobile' && (
              <p>• Visualização otimizada para dispositivos móveis</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileTemplateEditor;