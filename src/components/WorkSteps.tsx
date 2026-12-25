import React from 'react';
import { motion } from 'motion/react';
import { Ruler, Palette, Hammer, Award, ArrowLeft } from 'lucide-react';
import { WORK_STEPS, PHONE_NUMBER_INTL, trackGAEvent } from '../data';
import { ARCHITECTURAL_EASE, SectionHeading } from './MotionPrimitives';

const getIcon = (name: string) => {
  switch (name) {
    case 'Ruler': return <Ruler className="w-6 h-6" />;
    case 'Palette': return <Palette className="w-6 h-6" />;
    case 'Hammer': return <Hammer className="w-6 h-6" />;
    case 'Award': return <Award className="w-6 h-6" />;
    default: return <Hammer className="w-6 h-6" />;
  }
};

export const WorkSteps: React.FC = () => {
  return (
    <section id="steps" className="py-20 sm:py-24 bg-[#faf8f5] overflow-hidden border-b border-stone-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-14">
          <SectionHeading
            eyebrow="منهجية التنفيذ"
            title="من المعاينة وحتى التسليم في 4 خطوات واضحة"
            subtitle="نظام عمل هندسي منظم يضمن التزاماً بالمواعيد وشفافية كاملة في المقاسات والخامات."
            align="center"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          {WORK_STEPS.map((step, idx) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.52, delay: idx * 0.08, ease: ARCHITECTURAL_EASE }}
              className="bg-white p-6 sm:p-7 rounded-2xl border border-stone-200/90 shadow-xs hover:shadow-[0_14px_34px_rgba(12,35,64,0.08)] hover:border-[#d98a22]/50 transition-all text-right flex flex-col justify-between group"
            >
              <div>
                <div className="flex justify-between items-center mb-5">
                  <span className="font-mono text-2xl font-black text-[#0f2b4c] group-hover:text-[#c97a16] transition-colors">
                    0{step.step}
                  </span>
                  <div className="text-[#c97a16] p-2.5 bg-[#faf3e8] rounded-xl border border-amber-200/60">
                    {getIcon(step.iconName)}
                  </div>
                </div>

                <h3 className="text-lg font-black text-[#0f2b4c] mb-2.5">{step.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-6">
                  {step.description}
                </p>
              </div>

              <div className="h-1 bg-stone-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: `${(step.step / WORK_STEPS.length) * 100}%` }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.7, delay: 0.15 + idx * 0.08, ease: ARCHITECTURAL_EASE }}
                  className="h-full bg-[#d98a22] rounded-full"
                />
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <a
            href={`https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent('مرحباً شركة الأمين، أرغب في حجز موعد للمعاينة المجانية ورفع المقاسات.')}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackGAEvent('whatsapp_click', { source: 'work_steps_cta' })}
            className="group inline-flex items-center gap-2 bg-[#0f2b4c] hover:bg-[#c97a16] text-white px-8 py-3.5 rounded-xl font-bold text-sm sm:text-base transition-colors shadow-sm"
          >
            <span>احجز معاينتك المجانية الآن</span>
            <ArrowLeft size={17} className="transition-transform group-hover:-translate-x-1" />
          </a>
        </div>
      </div>
    </section>
  );
};
