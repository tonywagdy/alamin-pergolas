import React from 'react';
import { motion } from 'motion/react';
import { MessageCircle, Phone, FileText } from 'lucide-react';
import { PHONE_NUMBER_INTL, trackGAEvent } from '../data';

export const WhatsAppButton: React.FC<{ kind?: 'roof' | 'garden' }> = ({ kind }) => {
  const whatsappMessage =
    kind === 'roof'
      ? 'مرحباً شركة الأمين للبرجولات، أود الاستفسار عن برجولات روف وأسطح وطلب معاينة مجانية.'
      : kind === 'garden'
      ? 'مرحباً شركة الأمين للبرجولات، أود الاستفسار عن برجولات حدائق وفلل وطلب معاينة مجانية.'
      : 'مرحباً شركة الأمين للبرجولات، أود الاستفسار عن تفاصيل وطلب معاينة مجانية.';

  const whatsappHref = `https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <>
      {/* Desktop floating WhatsApp pill */}
      <motion.a
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.6, duration: 0.4 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackGAEvent('whatsapp_click', { source: 'floating_button' })}
        aria-label="تواصل مع شركة الأمين للبرجولات عبر واتساب"
        className="hidden sm:flex fixed bottom-6 right-6 z-50 bg-[#1f9d55] hover:bg-[#198748] text-white h-14 px-5 rounded-full shadow-[0_10px_28px_rgba(25,135,72,0.35)] items-center gap-2.5 transition-colors group"
      >
        <MessageCircle size={24} className="shrink-0" />
        <span className="text-sm font-bold whitespace-nowrap">واتساب مباشر</span>
      </motion.a>

      {/* Mobile sticky conversion bar (Call + WhatsApp + Quote) */}
      <div
        dir="rtl"
        aria-label="أزرار التواصل السريع"
        className="sm:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-stone-200/90 shadow-[0_-6px_24px_rgba(12,35,64,0.12)] px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-3 gap-2">
          <a
            href={`tel:+${PHONE_NUMBER_INTL}`}
            onClick={() => trackGAEvent('phone_call_click', { source: 'mobile_sticky_bar' })}
            className="min-h-11 rounded-xl bg-[#0f2b4c] active:bg-[#143d6a] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs"
          >
            <Phone size={15} />
            <span>اتصال</span>
          </a>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackGAEvent('whatsapp_click', { source: 'mobile_sticky_bar' })}
            className="min-h-11 rounded-xl bg-[#1f9d55] active:bg-[#198748] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs"
          >
            <MessageCircle size={16} />
            <span>واتساب</span>
          </a>

          <a
            href="#contact"
            onClick={() => trackGAEvent('quote_request_click', { source: 'mobile_sticky_bar' })}
            className="min-h-11 rounded-xl bg-[#f39c12] active:bg-[#e08b08] text-[#0c2340] font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-xs"
          >
            <FileText size={15} />
            <span>عرض سعر</span>
          </a>
        </div>
      </div>
    </>
  );
};
