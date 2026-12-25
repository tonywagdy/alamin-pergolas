import React from 'react';
import { motion } from 'motion/react';

export const ARCHITECTURAL_EASE = [0.22, 1, 0.36, 1] as const;

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export const Reveal: React.FC<RevealProps> = ({
  children,
  className = '',
  delay = 0,
  y = 20
}) => (
  <motion.div
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.6, delay, ease: ARCHITECTURAL_EASE }}
    className={className}
  >
    {children}
  </motion.div>
);

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: 'right' | 'center';
  light?: boolean;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  subtitle,
  align = 'right',
  light = false
}) => {
  const centered = align === 'center';
  return (
    <Reveal className={centered ? 'text-center max-w-2xl mx-auto' : 'text-right max-w-2xl'}>
      <div className={`inline-flex items-center gap-3 mb-3 ${centered ? 'justify-center' : ''}`}>
        <span className="h-[2px] w-8 bg-[#d98a22] rounded-full" aria-hidden="true" />
        <span className={`text-xs sm:text-sm font-bold tracking-wider ${
          light ? 'text-amber-300' : 'text-[#b56d12]'
        }`}>
          {eyebrow}
        </span>
      </div>
      <h2 className={`text-2xl sm:text-4xl md:text-[2.6rem] font-black leading-[1.22] tracking-tight ${
        light ? 'text-white' : 'text-[#0f2b4c]'
      }`}>
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-3.5 text-sm sm:text-base md:text-lg leading-relaxed ${
          light ? 'text-slate-300' : 'text-slate-600'
        }`}>
          {subtitle}
        </p>
      )}
    </Reveal>
  );
};
