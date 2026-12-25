import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { PHONE_NUMBER_INTL, trackGAEvent } from '../data';
import { ARCHITECTURAL_EASE } from './MotionPrimitives';

export const Hero: React.FC<{ kind?: 'roof' | 'garden' }> = ({ kind }) => {
  const source = kind === 'roof' ? 'hero_roof' : kind === 'garden' ? 'hero_garden' : 'hero';
  const handleWhatsAppClick = () => {
    trackGAEvent('whatsapp_click', { source });
  };

  const titleLine =
    kind === 'roof'
      ? 'برجولات روف وأسطح'
      : kind === 'garden'
      ? 'برجولات حدائق وفلل'
      : 'الأمين للبرجولات';

  const subtitleText =
    kind === 'roof'
      ? 'نحوّل سطح فيلتك أو شقتك إلى جلسة روف فاخرة ومظللة طوال العام — أخشاب طبيعية معالجة وعزل متكامل ضد الشمس المباشرة والأمطار، مع معاينة ومقايسة واضحة قبل التنفيذ.'
      : kind === 'garden'
      ? 'تصميم وتنفيذ برجولات حدائق وفلل بأخشاب طبيعية معالجة ودهانات إيطالية عازلة — جلسة عائلية مريحة بتفصيل هندسي يناسب مساحة حديقتك مع معاينة ومقايسة واضحة.'
      : 'نحوّل الروف أو الحديقة إلى جلسة خارجية عملية تدوم سنوات — أخشاب طبيعية معالجة ضد الشمس والمطر ودهانات عازلة إيطالية مع معاينة ومقايسة واضحة قبل التنفيذ.';

  const whatsappMessage =
    kind === 'roof'
      ? 'مرحباً شركة الأمين للبرجولات، أود الاستفسار عن برجولات روف وأسطح وطلب معاينة مجانية.'
      : kind === 'garden'
      ? 'مرحباً شركة الأمين للبرجولات، أود الاستفسار عن برجولات حدائق وفلل وطلب معاينة مجانية.'
      : 'مرحباً شركة الأمين للبرجولات، أود الاستفسار عن تفاصيل وطلب معاينة مجانية.';

  const heroImage = kind === 'roof' ? '/roof-hero.webp' : '/hero-pergola.webp';
  const heroAlt =
    kind === 'roof'
      ? 'برجولة روف وأسطح خشبية فاخرة بإضاءة دافئة من تنفيذ الأمين للبرجولات'
      : kind === 'garden'
      ? 'برجولة حديقة وفيلا خشبية فاخرة من تنفيذ الأمين للبرجولات'
      : 'برجولات خشبية فاخرة للحدائق والروفات من تنفيذ الأمين للبرجولات';

  return (
    <section
      id="home"
      className="relative min-h-[600px] lg:min-h-[calc(100svh-5rem)] max-h-[900px] flex items-center overflow-hidden bg-[#0c2340] pt-24 pb-12 sm:pt-28 sm:pb-16"
    >
      {/* Architectural backdrop with subtle slow drift */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src={heroImage}
          alt={heroAlt}
          className="w-full h-full object-cover object-left sm:object-center hero-ken-burns"
          fetchPriority="high"
          decoding="sync"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#0c2340]/88 via-[#0c2340]/56 to-[#0c2340]/12" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c2340]/72 via-transparent to-[#0c2340]/25" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="max-w-3xl text-white text-right">
          {/* Architectural eyebrow (no generic AI sparkle pill) */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: ARCHITECTURAL_EASE }}
            className="inline-flex items-center gap-3 mb-4 sm:mb-5"
          >
            <span className="h-[2px] w-9 bg-[#f39c12] rounded-full" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold text-amber-300 tracking-wide">
              القاهرة · الجيزة · التجمع · الشيخ زايد · السواحل
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: ARCHITECTURAL_EASE }}
            className="text-3xl sm:text-5xl lg:text-[3.15rem] font-black mb-4 sm:mb-5 leading-[1.2] tracking-tight"
          >
            <span className="block">{titleLine}</span>
            <span className="block mt-1">
              <span className="text-[#f39c12] serif font-bold">دقة وأمانة</span>{' '}
              <span>في كل قطعة خشب</span>
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: ARCHITECTURAL_EASE }}
            className="text-sm sm:text-lg text-slate-200/95 mb-7 sm:mb-8 leading-relaxed max-w-xl"
          >
            {subtitleText}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.24, ease: ARCHITECTURAL_EASE }}
            className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-start"
          >
            <a
              href="#contact"
              onClick={() => trackGAEvent('quote_request_click', { source })}
              className="group bg-[#f39c12] hover:bg-[#e08b08] text-[#0c2340] px-7 py-3.5 rounded-xl text-sm sm:text-base font-extrabold transition-all text-center shadow-[0_10px_28px_rgba(243,156,18,0.28)] flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>اطلب عرض سعر ومعاينة</span>
              <ArrowLeft size={18} className="transition-transform duration-300 group-hover:-translate-x-1" />
            </a>

            <a
              href={`https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              className="bg-white/10 hover:bg-white text-white hover:text-[#0c2340] backdrop-blur-md border border-white/30 px-6 py-3.5 rounded-xl text-sm sm:text-base font-bold transition-all text-center flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <MessageCircle size={19} className="text-emerald-400 shrink-0" />
              <span>تواصل مباشر عبر واتساب</span>
            </a>
          </motion.div>

          {/* Compact architectural trust strip visible above the fold */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.34, ease: ARCHITECTURAL_EASE }}
            className="mt-8 sm:mt-10 pt-5 sm:pt-6 border-t border-white/15 grid grid-cols-3 gap-4 max-w-xl"
          >
            <div>
              <p className="text-base sm:text-xl font-black text-[#f39c12]">تفصيل حسب المقاس</p>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">تصميم هندسي لمساحتك</p>
            </div>
            <div className="border-r border-white/15 pr-4">
              <p className="text-base sm:text-xl font-black text-[#f39c12]">خامات أصلية</p>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">عزيزي وموسكي ودهان إيطالي</p>
            </div>
            <div className="border-r border-white/15 pr-4">
              <p className="text-base sm:text-xl font-black text-[#f39c12]">ضمان مكتوب</p>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">شروط واضحة ومتابعة صيانة</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
