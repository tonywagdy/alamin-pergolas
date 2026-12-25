import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { getConsent, setConsent } from '../utils/analytics';
import { ARCHITECTURAL_EASE } from './MotionPrimitives';

export function MeasurementConsent() {
  const [visible, setVisible] = useState(!getConsent());
  useEffect(() => {
    const open = () => setVisible(true);
    window.addEventListener('alamin-open-consent', open);
    return () => window.removeEventListener('alamin-open-consent', open);
  }, []);

  const choose = (value: 'granted' | 'denied') => {
    setConsent(value);
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.3, ease: ARCHITECTURAL_EASE }}
          aria-label="اختيارات ملفات القياس"
          className="fixed bottom-20 sm:bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm z-[60] bg-white/95 backdrop-blur-md border border-stone-200/90 rounded-2xl shadow-[0_14px_40px_rgba(12,35,64,0.16)] p-3.5 sm:p-4 text-[#0f2b4c]"
          dir="rtl"
        >
          <p className="text-xs leading-relaxed text-slate-600 mb-3">
            نستخدم ملفات قياس لتحسين الموقع ومعرفة أداء الإعلانات دون إرسال بياناتك الشخصية. يمكنك إيقاف القياس في أي وقت.{' '}
            <a className="underline font-bold text-[#0f2b4c] hover:text-[#c97a16]" href="/privacy.html">
              سياسة الخصوصية
            </a>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => choose('granted')}
              className="flex-1 rounded-xl bg-[#0f2b4c] hover:bg-[#143d6a] text-white px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              موافق
            </button>
            <button
              type="button"
              onClick={() => choose('denied')}
              className="flex-1 rounded-xl border border-stone-300 hover:border-[#0f2b4c] text-[#0f2b4c] px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              إيقاف القياس
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
