import React from 'react';
import { motion } from 'motion/react';
import { Check, ArrowLeft } from 'lucide-react';
import { PHONE_NUMBER_INTL, trackGAEvent } from '../data';
import { ARCHITECTURAL_EASE, SectionHeading } from './MotionPrimitives';

const WOOD_OPTIONS = [
  {
    id: 'azizi',
    badge: 'الأعلى تحملاً',
    title: 'خشب عزيزي (Pitch Pine)',
    idealFor: 'الفلل، السواحل، والروف المعرّض للشمس المباشرة',
    summary: 'خشب طبيعي كثيف ومليء بالراتنج الطبيعي، يتحمّل الرطوبة العالية وتقلبات الحرارة لسنوات طويلة مع عروق خشبية فاخرة.',
    specs: [
      'مقاومة ممتازة للرطوبة والملوحة في المدن الساحلية',
      'ثبات إنشائي عالٍ وقوة تحمّل للأوزان والمساحات الواسعة',
      'مظهر طبيعي غني يبرز مع الدهانات الإيطالية الشفافة'
    ],
    featured: true
  },
  {
    id: 'moski',
    badge: 'الأكثر توازناً',
    title: 'خشب موسكي سويدي معالج',
    idealFor: 'حدائق المنازل والروف السكني بالقاهرة والجيزة',
    summary: 'خيار عملي واقتصادي من الأخشاب الطبيعية المعالجة حرارياً مع طبقات عزل إيطالية تحمي من الشمس والمطر والتسوس.',
    specs: [
      'قيمة ممتازة مقابل التكلفة للمساحات المتوسطة والكبيرة',
      'مرونة عالية في التشكيل والتفصيل بمختلف الألوان',
      'معالجة كاملة ضد التسوس والعوامل الجوية قبل التركيب'
    ],
    featured: false
  },
  {
    id: 'hybrid',
    badge: 'للأسطح المفتوحة',
    title: 'هيكل حديد مع تكسيات خشب',
    idealFor: 'المساحات الكبيرة والأسطح المرتفعة المعرّضة للرياح',
    summary: 'يجمع بين متانة الهيكل المعدني المعزول ضد الصدأ ودفء التكسيات والشرائح الخشبية الطبيعية لشكل عصري متكامل.',
    specs: [
      'أعلى ثبات إنشائي في الروفات المرتفعة والمفتوحة',
      'إمكانية دمج إضاءة مخفية وستائر خارجية وتغطية بوليكربونيت',
      'صيانة دورية أقل مع الحفاظ على المظهر الخشبي الفاخر'
    ],
    featured: false
  }
] as const;

export const WoodComparison: React.FC = () => {
  return (
    <section id="wood-guide" className="py-20 sm:py-24 bg-[#0c2340] text-white arch-grid overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-14">
          <SectionHeading
            eyebrow="دليل اختيار الخامة المناسبة"
            title="كيف تختار الخشب الأنسب لمكانك؟"
            subtitle="نحضر معنا عينات الأخشاب والدهانات في المعاينة المجانية لمساعدتك على مقارنة المتانة والشكل والتكلفة بوضوح."
            light
          />
          <a
            href={`https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent('مرحباً شركة الأمين، أريد استشارة سريعة لاختيار نوع الخشب الأنسب لمساحتي.')}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackGAEvent('whatsapp_click', { source: 'wood_guide' })}
            className="text-amber-300 hover:text-amber-200 font-bold text-sm border-b border-amber-300/60 pb-1 inline-flex items-center gap-1.5 self-start md:self-end whitespace-nowrap transition-colors"
          >
            <span>اسأل المهندس عن الخامة الأنسب</span>
            <ArrowLeft size={16} />
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {WOOD_OPTIONS.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: idx * 0.09, ease: ARCHITECTURAL_EASE }}
              className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-colors ${
                item.featured
                  ? 'bg-white/10 border-2 border-[#f39c12]/70 shadow-[0_20px_48px_rgba(0,0,0,0.28)]'
                  : 'bg-white/[0.04] border border-white/12 hover:border-white/25'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className={`text-xs font-bold px-3 py-1 rounded-lg ${
                    item.featured
                      ? 'bg-[#f39c12] text-[#0c2340]'
                      : 'bg-white/10 text-amber-300'
                  }`}>
                    {item.badge}
                  </span>
                  <span className="font-mono text-xs text-slate-400">0{idx + 1}</span>
                </div>

                <h3 className="text-xl font-black text-white mb-2">{item.title}</h3>
                <p className="text-xs font-bold text-amber-300/90 mb-3">الأنسب لـ: {item.idealFor}</p>
                <p className="text-sm text-slate-300 leading-relaxed mb-5">{item.summary}</p>

                <ul className="space-y-2.5 border-t border-white/10 pt-5 mb-6">
                  {item.specs.map((spec) => (
                    <li key={spec} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
                      <span className="mt-0.5 bg-[#f39c12]/20 text-[#f39c12] p-0.5 rounded-md shrink-0">
                        <Check size={14} />
                      </span>
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="#contact"
                onClick={() => trackGAEvent('quote_request_click', { source: `wood_${item.id}` })}
                className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold text-center transition-colors ${
                  item.featured
                    ? 'bg-[#f39c12] hover:bg-amber-400 text-[#0c2340]'
                    : 'bg-white/10 hover:bg-white text-white hover:text-[#0c2340]'
                }`}
              >
                اطلب مقايسة بهذا الخيار
              </a>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};
