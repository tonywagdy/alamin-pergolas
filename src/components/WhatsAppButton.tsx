import React from 'react';
import { motion } from 'motion/react';
import { MessageCircle } from 'lucide-react';
import { PHONE_NUMBER_INTL, trackGAEvent } from '../data';

export const WhatsAppButton: React.FC = () => {
  const handleClick = () => {
    trackGAEvent('whatsapp_click', { source: 'floating_button' });
  };

  return (
    <motion.a
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.6, duration: 0.4 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.96 }}
      href={`https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent('مرحباً شركة الأمين للبرجولات، أود الاستفسار عن تفاصيل وطلب معاينة مجانية.')}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      aria-label="تواصل مع شركة الأمين للبرجولات عبر واتساب"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 bg-[#1f9d55] hover:bg-[#198748] text-white h-14 px-4 sm:px-5 rounded-full shadow-[0_10px_28px_rgba(25,135,72,0.35)] flex items-center gap-2.5 transition-colors group"
    >
      <MessageCircle size={24} className="shrink-0" />
      <span className="hidden sm:inline text-sm font-bold whitespace-nowrap">واتساب مباشر</span>
      <span className="sr-only sm:hidden">تواصل عبر الواتساب</span>
    </motion.a>
  );
};
