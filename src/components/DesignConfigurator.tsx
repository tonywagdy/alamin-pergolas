import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Check, ArrowLeft, MessageCircle, Ruler, Sun, Lightbulb, Layers } from 'lucide-react';
import { PHONE_NUMBER_INTL, trackGAEvent } from '../data';
import { ARCHITECTURAL_EASE, SectionHeading } from './MotionPrimitives';

type SpaceId = 'roof' | 'garden' | 'decor';
type StyleId = 'modern' | 'classic' | 'shaded';

export interface DesignDraft {
  service: string;
  message: string;
}

const SPACES: {
  id: SpaceId;
  label: string;
  service: string;
  hint: string;
  image: string;
}[] = [
  {
    id: 'roof',
    label: 'روف أو سطح',
    service: 'برجولة روف وأسطح',
    hint: 'تحويل السطح إلى جلسة عائلية محمية ومريحة',
    image: '/input_file_1.webp'
  },
  {
    id: 'garden',
    label: 'حديقة فيلا',
    service: 'برجولة حديقة وفلل',
    hint: 'تصميم متناسق مع الزرع والمساحات المفتوحة',
    image: '/input_file_0.webp'
  },
  {
    id: 'decor',
    label: 'تجاليد وأسقف ديكورية',
    service: 'سقف ديكوري وتجاليد حوائط',
    hint: 'تكسيات خشبية أنيقة وإضاءة دافئة للحوائط والأسقف',
    image: '/input_file_7.webp'
  }
];

const STYLES: {
  id: StyleId;
  label: string;
  detail: string;
  imageBySpace: Record<SpaceId, string>;
}[] = [
  {
    id: 'modern',
    label: 'مودرن بشرائح وإضاءة',
    detail: 'خطوط هندسية عصرية مع إضاءة مخفية دافئة',
    imageBySpace: {
      roof: '/hero-pergola.webp',
      garden: '/input_file_3.webp',
      decor: '/input_file_11.webp'
    }
  },
  {
    id: 'classic',
    label: 'كلاسيك هرمي أو سداسي',
    detail: 'تفاصيل معمارية فخمة للحدائق والقصور',
    imageBySpace: {
      roof: '/input_file_5.webp',
      garden: '/input_file_13.webp',
      decor: '/input_file_20.webp'
    }
  },
  {
    id: 'shaded',
    label: 'تظليل كامل وحماية مطر',
    detail: 'عزل إضافي للشمس والأمطار للاستخدام طوال العام',
    imageBySpace: {
      roof: '/input_file_12.webp',
      garden: '/input_file_10.webp',
      decor: '/input_file_14.webp'
    }
  }
];

const EXTRAS = [
  { id: 'led', label: 'إضاءة ليد مخفية', icon: Lightbulb },
  { id: 'weather', label: 'عزل شمس ومطر', icon: Sun },
  { id: 'partition', label: 'بارتشن / ستائر جانبية', icon: Layers }
] as const;

interface DesignConfiguratorProps {
  initialSpace?: 'roof' | 'garden';
  onApplyToForm: (draft: DesignDraft) => void;
}

export const DesignConfigurator: React.FC<DesignConfiguratorProps> = ({
  initialSpace,
  onApplyToForm
}) => {
  const [space, setSpace] = useState<SpaceId>(initialSpace || 'roof');
  const [style, setStyle] = useState<StyleId>('modern');
  const [area, setArea] = useState<number>(24);
  const [extras, setExtras] = useState<string[]>(['led', 'weather']);

  const activeSpace = SPACES.find(s => s.id === space) || SPACES[0];
  const activeStyle = STYLES.find(s => s.id === style) || STYLES[0];
  const previewImage = activeStyle.imageBySpace[space] || activeSpace.image;
  const estDays = area <= 20 ? '1 – 2 يوم تركيب' : area <= 40 ? '2 – 3 أيام تركيب' : '3 – 4 أيام تركيب';

  const toggleExtra = (id: string) => {
    setExtras(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const selectedExtraLabels = EXTRAS.filter(e => extras.includes(e.id)).map(e => e.label);

  const summaryText =
    `المكان: ${activeSpace.label} | الطابع: ${activeStyle.label} | المساحة التقريبية: ${area} م²` +
    (selectedExtraLabels.length ? ` | إضافات: ${selectedExtraLabels.join(' + ')}` : '');

  const handleUseInForm = () => {
    trackGAEvent('quote_request_click', { source: 'design_configurator', service: activeSpace.service });
    onApplyToForm({
      service: activeSpace.service,
      message: summaryText
    });
    const el = document.getElementById('contact');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const waUrl = `https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent(
    `مرحباً شركة الأمين للبرجولات، جهّزت تصور لمشروعي من الموقع وأريد عرض سعر ومعاينة:\n${summaryText}`
  )}`;

  return (
    <section id="designer" className="py-20 sm:py-24 bg-[#0c2340] text-white arch-grid overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10 sm:mb-12">
          <SectionHeading
            eyebrow="تصوّر مشروعك في 15 ثانية"
            title="حدّد ملامح برجولتك واحصل على مقايسة دقيقة"
            subtitle="اختر مكان التنفيذ، الطابع المفضل، والمساحة التقريبية — ونجهّز لك تفاصيل طلبك تلقائياً دون الحاجة لكتابة أي تفاصيل من البداية."
            light
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Interactive Controls (Right side in RTL) */}
          <div className="lg:col-span-7 bg-white/[0.04] border border-white/12 rounded-2xl p-5 sm:p-7 space-y-6 flex flex-col justify-between">
            {/* Step 1: Space */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-amber-300">01 · مكان التنفيذ</span>
                <span className="text-[11px] text-slate-400">{activeSpace.hint}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {SPACES.map(item => {
                  const selected = space === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSpace(item.id)}
                      aria-pressed={selected}
                      className={`relative min-h-12 px-4 py-2.5 rounded-xl text-sm font-bold text-right transition-colors cursor-pointer border ${
                        selected
                          ? 'text-[#0c2340] border-[#f39c12]'
                          : 'bg-white/[0.03] text-slate-200 border-white/15 hover:border-white/35'
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="designerSpacePill"
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          className="absolute inset-0 bg-[#f39c12] rounded-[11px]"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Style */}
            <div>
              <span className="block text-xs font-bold text-amber-300 mb-3">02 · طابع التصميم المفضل</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {STYLES.map(item => {
                  const selected = style === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStyle(item.id)}
                      aria-pressed={selected}
                      className={`p-3.5 rounded-xl text-right transition-all cursor-pointer border ${
                        selected
                          ? 'bg-white/14 border-[#f39c12] shadow-md'
                          : 'bg-white/[0.03] border-white/12 hover:border-white/30'
                      }`}
                    >
                      <span className={`block text-xs sm:text-sm font-black mb-1 ${selected ? 'text-amber-300' : 'text-white'}`}>
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-slate-300 leading-snug">{item.detail}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Area Slider & Extras */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
              <div className="bg-white/[0.04] border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <label htmlFor="pergola-area-range" className="text-xs font-bold text-amber-300 inline-flex items-center gap-1.5">
                    <Ruler size={14} />
                    <span>03 · المساحة التقريبية</span>
                  </label>
                  <span className="text-lg font-black text-white font-mono">
                    {area} <span className="text-xs font-sans text-amber-300">م²</span>
                  </span>
                </div>
                <input
                  id="pergola-area-range"
                  type="range"
                  min={10}
                  max={60}
                  step={2}
                  value={area}
                  onChange={e => setArea(Number(e.target.value))}
                  className="w-full accent-[#f39c12] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-1.5 font-mono">
                  <span>10 م²</span>
                  <span>{estDays}</span>
                  <span>60 م²</span>
                </div>
              </div>

              <div className="bg-white/[0.04] border border-white/10 rounded-xl p-4">
                <span className="block text-xs font-bold text-amber-300 mb-2.5">إضافات مقترحة</span>
                <div className="space-y-2">
                  {EXTRAS.map(({ id, label, icon: Icon }) => {
                    const active = extras.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleExtra(id)}
                        aria-pressed={active}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer border ${
                          active
                            ? 'bg-amber-500/20 border-[#f39c12]/70 text-amber-200'
                            : 'bg-white/[0.02] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon size={14} className={active ? 'text-[#f39c12]' : 'text-slate-400'} />
                          <span>{label}</span>
                        </span>
                        <span className={`w-4 h-4 rounded flex items-center justify-center ${
                          active ? 'bg-[#f39c12] text-[#0c2340]' : 'border border-white/30'
                        }`}>
                          {active && <Check size={11} strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Live Animated Preview Card (Left side in RTL) */}
          <div className="lg:col-span-5 bg-white/[0.06] border border-white/15 rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
            <div className="relative aspect-[16/10] bg-[#08192e] overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.img
                  key={previewImage}
                  src={previewImage}
                  alt={`${activeSpace.label} - ${activeStyle.label}`}
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.45, ease: ARCHITECTURAL_EASE }}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c2340] via-[#0c2340]/20 to-transparent" />
              <div className="absolute top-3 right-3 bg-[#0c2340]/85 backdrop-blur-xs border border-white/15 text-amber-300 text-[11px] font-bold px-3 py-1 rounded-lg inline-flex items-center gap-1.5">
                <Sparkles size={12} />
                <span>نموذج مرجعي مطابق لاختيارك</span>
              </div>
              <div className="absolute bottom-3 right-4 left-4 flex items-end justify-between gap-2">
                <div>
                  <p className="text-xs text-amber-300 font-bold">{activeSpace.label}</p>
                  <h3 className="text-lg font-black text-white">{activeStyle.label}</h3>
                </div>
                <span className="bg-[#f39c12] text-[#0c2340] font-black text-xs px-2.5 py-1 rounded-lg whitespace-nowrap">
                  ~{area} م²
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-2 text-xs text-slate-300">
                <p className="text-slate-400 font-bold">ملخص المواصفات المختارة:</p>
                <p className="text-white font-semibold leading-relaxed bg-white/[0.04] border border-white/10 rounded-xl p-3">
                  {summaryText}
                </p>
                <p className="text-[11px] text-slate-400">
                  مدة التركيب المتوقعة بعد التصنيع: <strong className="text-amber-300">{estDays}</strong> · المعاينة ورفع المقاسات مجانية.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleUseInForm}
                  className="group w-full bg-[#f39c12] hover:bg-amber-400 text-[#0c2340] py-3.5 px-4 rounded-xl font-extrabold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <span>اعتمد المواصفات في نموذج المعاينة</span>
                  <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
                </button>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackGAEvent('whatsapp_click', { source: 'design_configurator', service: activeSpace.service })}
                  className="w-full bg-white/10 hover:bg-emerald-600 text-white py-3 px-4 rounded-xl font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 border border-white/15"
                >
                  <MessageCircle size={17} />
                  <span>أرسل هذا التصور مباشرة عبر واتساب</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
