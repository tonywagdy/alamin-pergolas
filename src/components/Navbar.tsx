import React, { useState, useEffect } from 'react';
import { motion, useScroll, useSpring, AnimatePresence } from 'motion/react';
import { Menu, X, Phone } from 'lucide-react';
import { LOGO_URL, PHONE_NUMBER_INTL, PHONE_NUMBER_LOCAL, trackGAEvent } from '../data';
import { ARCHITECTURAL_EASE } from './MotionPrimitives';

const NAV_LINKS = [
  { href: '/#home', label: 'الرئيسية' },
  { href: '/#services', label: 'خدماتنا' },
  { href: '#gallery', label: 'أعمالنا' },
  { href: '#steps', label: 'خطوات العمل' },
  { href: '#before-after', label: 'قبل وبعد' },
  { href: '#about', label: 'من نحن' },
  { href: '#faq', label: 'الأسئلة' }
] as const;

export const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const progressScale = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handlePhoneClick = () => {
    trackGAEvent('phone_call_click', { source: 'navbar' });
  };

  return (
    <nav
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-lg shadow-[0_6px_28px_rgba(12,35,64,0.08)] border-b border-stone-200/80'
          : 'bg-white/90 backdrop-blur-md border-b border-stone-200/50'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-18 lg:h-20 items-center gap-3">
          <a href="/" className="min-w-0 flex items-center gap-2.5 sm:gap-3 shrink-0 group">
            <img
              src={LOGO_URL}
              alt="شعار شركة الأمين للبرجولات"
              width={52}
              height={52}
              className="h-10 sm:h-12 w-auto rounded-lg shrink-0 transition-transform duration-300 group-hover:scale-[1.03]"
              referrerPolicy="no-referrer"
            />
            <div className="flex flex-col">
              <span className="text-base sm:text-lg lg:text-xl font-black text-[#0f2b4c] tracking-tight leading-tight whitespace-nowrap">
                الأمين للبرجولات
              </span>
              <span className="text-[11px] text-slate-500 font-medium hidden sm:block whitespace-nowrap">
                تصميم وتنفيذ البرجولات والأعمال الخشبية
              </span>
            </div>
          </a>

          {/* Desktop navigation active from lg (1024px+) with strict single-line links */}
          <div className="hidden lg:flex items-center gap-4 xl:gap-6">
            <div className="flex items-center gap-3.5 xl:gap-5">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="relative py-1 text-[#0f2b4c] hover:text-[#c97a16] font-bold text-[13px] xl:text-sm whitespace-nowrap transition-colors after:content-[''] after:absolute after:bottom-0 after:right-0 after:w-0 after:h-[2px] after:bg-[#d98a22] hover:after:w-full after:transition-all after:duration-300"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="h-6 w-px bg-stone-200 shrink-0" />

            <div className="flex items-center gap-2.5 shrink-0">
              <a
                href="#contact"
                onClick={() => trackGAEvent('quote_request_click', { source: 'navbar' })}
                className="text-[#0f2b4c] hover:text-[#c97a16] border border-stone-300 hover:border-[#d98a22] px-3.5 py-2 rounded-xl font-bold text-xs xl:text-sm whitespace-nowrap transition-colors"
              >
                عرض سعر
              </a>
              <a
                href={`tel:+${PHONE_NUMBER_INTL}`}
                onClick={handlePhoneClick}
                className="bg-[#0f2b4c] text-white px-4 py-2 rounded-xl font-bold hover:bg-[#c97a16] transition-all shadow-xs hover:shadow-md flex items-center gap-2 text-xs xl:text-sm whitespace-nowrap cursor-pointer"
                aria-label="اتصل بنا هاتفياً"
              >
                <Phone size={15} />
                <span dir="ltr">{PHONE_NUMBER_LOCAL}</span>
              </a>
            </div>
          </div>

          {/* Mobile actions */}
          <div className="lg:hidden flex shrink-0 items-center gap-2">
            <a
              href={`tel:+${PHONE_NUMBER_INTL}`}
              onClick={handlePhoneClick}
              className="min-h-11 min-w-11 flex items-center justify-center p-2.5 bg-[#faf3e8] text-[#0f2b4c] rounded-xl hover:bg-[#d98a22] hover:text-white transition-all border border-amber-200/80"
              aria-label="اتصل بشركة الأمين"
            >
              <Phone size={18} />
            </a>
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="min-h-11 min-w-11 flex items-center justify-center text-[#0f2b4c] p-2 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
              aria-label={isOpen ? 'إغلاق القائمة' : 'فتح القائمة الرئيسية'}
            >
              {isOpen ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>
      </div>

      {/* Subtle architectural reading progress line */}
      <motion.div
        style={{ scaleX: progressScale, transformOrigin: '100% 50%' }}
        className="h-[2px] w-full bg-gradient-to-l from-[#d98a22] via-[#f39c12] to-[#0f2b4c]"
        aria-hidden="true"
      />

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: ARCHITECTURAL_EASE }}
            className="lg:hidden bg-white border-t border-stone-200 overflow-hidden shadow-xl"
          >
            <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain px-4 pt-2 pb-6 space-y-1 text-right">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className="block py-3 px-2 text-base font-bold text-[#0f2b4c] hover:text-[#c97a16] border-b border-stone-100"
                >
                  {item.label}
                </a>
              ))}
              <a
                href="#contact"
                onClick={() => {
                  trackGAEvent('quote_request_click', { source: 'navbar_mobile' });
                  setIsOpen(false);
                }}
                className="block py-3 px-2 text-base font-bold text-[#c97a16] border-b border-stone-100"
              >
                طلب معاينة وعرض سعر
              </a>

              <div className="pt-3">
                <a
                  href={`tel:+${PHONE_NUMBER_INTL}`}
                  onClick={() => {
                    handlePhoneClick();
                    setIsOpen(false);
                  }}
                  className="w-full bg-[#0f2b4c] text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2"
                >
                  <Phone size={18} />
                  <span>اتصل بنا: {PHONE_NUMBER_LOCAL}</span>
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};
