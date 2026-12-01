import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface FaqItemProps {
  question: string;
  answer: string;
}

const FaqItem: React.FC<FaqItemProps> = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="mb-3">
      <button
        className={`flex justify-between items-center w-full text-left p-4 rounded-xl border transition-all ${
          isOpen
            ? 'bg-slate-800 border-green-500/30'
            : 'bg-slate-800/50 border-slate-700/50 hover:border-slate-600 hover:bg-slate-800'
        }`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <h3 className="text-base font-medium text-white pr-4">{question}</h3>
        <span className="ml-2 flex-shrink-0">
          {isOpen
            ? <ChevronUp className="h-5 w-5 text-green-400" />
            : <ChevronDown className="h-5 w-5 text-slate-400" />}
        </span>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-3 bg-slate-800/30 border border-t-0 border-slate-700/50 rounded-b-xl">
              <p className="text-slate-400 text-sm leading-relaxed">{answer}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FaqItem;
