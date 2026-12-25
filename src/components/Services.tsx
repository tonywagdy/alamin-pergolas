import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { PHONE_NUMBER_INTL, trackGAEvent } from '../data';
import { ARCHITECTURAL_EASE, SectionHeading } from './MotionPrimitives';

const SERVICES_DATA = [
  {
    id: 1,
    num: '01',
    title: 'برجولات حدائق وفلل',
    description: 'تصاميم هرمية وسداسية ومودرن بأخشاب طبيعية معالجة توفر ظلاً مريحاً ومظهراً معمارياً متناسقاً مع الحديقة.',
    image: '/input_file_0.webp',
    note: 'الأكثر طلباً'
  },
  {
    id: 2,
    num: '02',
    title: 'برجولات روف وأسطح',
    description: 'تحويل السطح إلى جلسة عائلية دافئة مع سقف شرائح وعوازل مخصصة لتحمّل الشمس المباشرة والأمطار.',
    image: '/input_file_1.webp',
    note: 'استغلال أمثل للمساحة'
  },
  {
    id: 3,
    num: '03',
    title: 'أسقف وتجاليد ديكورية',
    description: 'تجاليد حوائط وأسقف خشبية داخلية وخارجية بتفاصيل دقيقة وإضاءة مخفية تضيف دفئاً وفخامة للمكان.',
    image: '/input_file_7.webp',
    note: 'تشطيب معماري دقيق'
  },
  {
    id: 4,
    num: '04',
    title: 'صيانة وتجديد وعزل',
    description: 'صنفرة وتجديد وإعادة دهان البرجولات القائمة بزيوت إيطالية عازلة لحماية الخشب وإطالة عمره لسنوات.',
    image: '/input_file_3.webp',
    note: 'متابعة وصيانة دورية'
  }
];

export const Services: React.FC = () => {
  return (
    <section id="services" className="py-20 sm:py-24 bg-white border-b border-stone-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-14">
          <SectionHeading
            eyebrow="تخصصنا في الأعمال الخشبية"
            title="حلول متكاملة من التصنيع حتى التركيب"
            subtitle="ننفّذ كل مشروع مباشرة من ورشتنا بالمقاس والخامة المناسبة لاستخدامك ومكانك، بدون وسطاء."
          />
          <a
            href="#contact"
            onClick={() => trackGAEvent('quote_request_click', { source: 'services_header' })}
            className="text-sm font-bold text-[#0f2b4c] hover:text-[#c97a16] border-b-2 border-[#0f2b4c] hover:border-[#c97a16] pb-1 inline-flex items-center gap-1.5 self-start md:self-end whitespace-nowrap transition-colors"
          >
            <span>احجز معاينة ومقايسة مجانية</span>
            <ArrowLeft size={16} />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {SERVICES_DATA.map((service, idx) => (
            <motion.article
              key={service.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: idx * 0.08, ease: ARCHITECTURAL_EASE }}
              whileHover={{ y: -5 }}
              className="group bg-[#faf8f5] border border-stone-200/90 hover:border-[#d98a22]/60 rounded-2xl overflow-hidden shadow-xs hover:shadow-[0_18px_40px_rgba(12,35,64,0.09)] transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden bg-stone-200">
                  <img
                    src={service.image}
                    alt={service.title}
                    width={400}
                    height={250}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c2340]/70 via-transparent to-transparent" />
                  <span className="absolute top-3 right-3 bg-[#0c2340]/85 backdrop-blur-xs text-amber-300 font-mono text-xs font-bold px-2.5 py-1 rounded-lg">
                    {service.num}
                  </span>
                  <span className="absolute bottom-3 right-3 text-[11px] font-bold text-white/95">
                    {service.note}
                  </span>
                </div>

                <div className="p-5 sm:p-6">
                  <h3 className="text-lg font-black text-[#0f2b4c] group-hover:text-[#c97a16] transition-colors mb-2.5">
                    {service.title}
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </div>

              <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-stone-200/80">
                <a
                  href={`https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent(`مرحباً شركة الأمين للبرجولات، أريد الاستفسار عن خدمة: ${service.title}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackGAEvent('whatsapp_click', { source: 'services_card', service: service.title })}
                  aria-label={`استفسر عن خدمة ${service.title} عبر واتساب`}
                  className="text-xs sm:text-sm font-bold text-[#0f2b4c] group-hover:text-[#c97a16] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>استفسر عن الخدمة</span>
                  <ArrowLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-1" />
                </a>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};
