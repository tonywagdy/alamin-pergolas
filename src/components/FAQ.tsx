import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { FAQ_ITEMS, PHONE_NUMBER_INTL, trackGAEvent } from '../data';
import { ARCHITECTURAL_EASE, Reveal, SectionHeading } from './MotionPrimitives';

export const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleAccordion = (idx: number) => {
    setOpenIndex(prev => (prev === idx ? null : idx));
  };

  return (
    <section id="faq" className="py-20 sm:py-24 bg-white overflow-hidden border-b border-stone-200/70">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <SectionHeading
            eyebrow="الأسئلة الشائعة"
            title="إجابات واضحة قبل اتخاذ القرار"
            subtitle="أهم الأسئلة التي يطرحها عملاؤنا حول الخامات والأسعار والتركيب والضمان."
            align="center"
          />
        </div>

        <div className="space-y-3 text-right">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className={`rounded-2xl border transition-colors overflow-hidden ${
                  isOpen
                    ? 'bg-[#faf8f5] border-[#d98a22]/50 shadow-xs'
                    : 'bg-white border-stone-200/90 hover:border-stone-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleAccordion(index)}
                  className="w-full p-5 sm:p-6 text-right flex justify-between items-center gap-4 cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <h3 className="text-sm sm:text-base md:text-lg font-bold text-[#0f2b4c] flex-1 leading-snug">
                    {item.question}
                  </h3>
                  <span
                    className={`p-2 rounded-lg transition-transform duration-300 shrink-0 ${
                      isOpen ? 'rotate-180 bg-[#f39c12]/15 text-[#c97a16]' : 'bg-stone-100 text-[#0f2b4c]'
                    }`}
                  >
                    <ChevronDown size={18} />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: ARCHITECTURAL_EASE }}
                      className="overflow-hidden border-t border-stone-200/80"
                    >
                      <div className="p-5 sm:p-6 text-slate-600 text-sm sm:text-base leading-relaxed">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <Reveal className="mt-10 p-6 sm:p-7 bg-[#faf8f5] rounded-2xl border border-stone-200 text-right flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-black text-[#0f2b4c] text-base sm:text-lg">عندك استفسار آخر غير موجود هنا؟</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">فريقنا جاهز للرد المباشر وتقديم المشورة الفنية لمساحتك.</p>
          </div>
          <a
            href={`https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent('مرحباً شركة الأمين، لدي استفسار بخصوص البرجولات والأعمال الخشبية.')}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackGAEvent('whatsapp_click', { source: 'faq_cta' })}
            className="bg-[#0f2b4c] hover:bg-[#c97a16] text-white px-6 py-3 rounded-xl font-bold text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <span>اسألنا على واتساب</span>
            <MessageCircle size={17} />
          </a>
        </Reveal>
      </div>
    </section>
  );
};
