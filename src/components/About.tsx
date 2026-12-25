import React from 'react';
import { CheckCircle2, Award, Shield } from 'lucide-react';
import { PHONE_NUMBER_INTL, PHONE_NUMBER_LOCAL, trackGAEvent } from '../data';
import { Reveal, SectionHeading } from './MotionPrimitives';

const ADVANTAGES = [
  'أخشاب طبيعية درجة أولى معالجة حرارياً ضد التسوس وعوامل الجو',
  'دقة في المقاسات وتسليم في الموعد المتفق عليه في المقايسة',
  'تصنيع مباشر من ورشتنا بدون وسطاء أو مصاريف خفية',
  'ضمان حقيقي مكتوب في عرض السعر مع متابعة وصيانة بعد التسليم'
];

export const About: React.FC = () => {
  return (
    <section id="about" className="py-20 sm:py-24 bg-[#faf8f5] overflow-hidden border-b border-stone-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Visual Showcase */}
          <Reveal className="relative order-2 lg:order-1 mt-6 sm:mt-0">
            <div className="relative rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(12,35,64,0.14)] border border-stone-200">
              <img
                src="/input_file_13.webp"
                alt="فريق الأمين للبرجولات أثناء تصنيع وتركيب برجولة خشبية"
                className="w-full h-[380px] sm:h-[440px] object-cover"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c2340]/92 via-[#0c2340]/30 to-transparent" />

              <div className="absolute bottom-18 sm:bottom-6 right-5 left-5 sm:left-auto sm:max-w-md text-white z-10 text-right">
                <p className="text-lg font-extrabold mb-1">ورشة وفريق الأمين للبرجولات</p>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  صناعة مصرية بأيدٍ متخصصة تضع الدقة والأمانة قبل أي شيء
                </p>
              </div>
            </div>

            <div className="absolute -top-4 right-3 sm:-right-5 bg-white px-4 py-3 rounded-xl shadow-lg border border-stone-200/90 flex items-center gap-3 z-20">
              <div className="bg-[#0f2b4c] text-[#f39c12] p-2.5 rounded-lg">
                <Award size={20} />
              </div>
              <div>
                <p className="text-base font-black text-[#0f2b4c] leading-tight">تصميم وتنفيذ</p>
                <p className="text-[11px] text-slate-500 font-bold">برجولات حسب المقاس</p>
              </div>
            </div>

            <div className="absolute -bottom-4 left-3 sm:-left-5 bg-white px-4 py-3 rounded-xl shadow-lg border border-stone-200/90 flex items-center gap-2.5 z-20">
              <div className="bg-[#faf3e8] p-2 rounded-lg text-[#c97a16]">
                <Shield size={20} />
              </div>
              <div>
                <p className="text-sm sm:text-base font-black text-[#0f2b4c] leading-tight">ضمان حقيقي</p>
                <p className="text-[11px] text-slate-500 font-bold">متابعة وصيانة بعد التسليم</p>
              </div>
            </div>
          </Reveal>

          {/* Text Content & Values */}
          <Reveal delay={0.08} className="text-right order-1 lg:order-2">
            <SectionHeading
              eyebrow="عن شركة الأمين"
              title="الأمانة هي سر استمرارنا وسمعتنا في السوق"
              subtitle='في «الأمين للبرجولات» نتعامل مع كل مشروع كأنه في بيتنا الخاص؛ نختار أخشاب الموسكي والبيتش باين والعزيزي مع دهانات عازلة إيطالية تحمي خشبك لسنوات طويلة.'
            />

            <div className="mt-6 bg-white p-4 sm:p-5 rounded-xl border border-stone-200 mb-7 text-sm text-slate-700 leading-relaxed">
              تحصل على مقايسة واضحة توضّح الخامة والتصميم والتكلفة وموعد التنفيذ، وتُكتب مدة الضمان وشروط الصيانة بوضوح في عرض السعر قبل الاتفاق.
            </div>

            <ul className="space-y-3 mb-8">
              {ADVANTAGES.map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-[#0f2b4c] font-bold text-sm sm:text-base">
                  <span className="bg-[#faf3e8] text-[#c97a16] p-1 rounded-md mt-0.5 shrink-0">
                    <CheckCircle2 size={16} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-4 items-center">
              <a
                href={`tel:+${PHONE_NUMBER_INTL}`}
                onClick={() => trackGAEvent('phone_call_click', { source: 'about' })}
                className="bg-[#0f2b4c] hover:bg-[#c97a16] text-white px-7 py-3.5 rounded-xl font-bold text-sm sm:text-base transition-colors shadow-sm"
              >
                اتصل بنا: <span dir="ltr">{PHONE_NUMBER_LOCAL}</span>
              </a>
              <a
                href="#contact"
                onClick={() => trackGAEvent('quote_request_click', { source: 'about' })}
                className="text-[#0f2b4c] hover:text-[#c97a16] font-bold text-sm sm:text-base border-b-2 border-[#0f2b4c] hover:border-[#c97a16] pb-0.5 transition-colors"
              >
                احجز معاينة مجانية لمشروعك
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
