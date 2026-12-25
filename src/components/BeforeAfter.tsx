import React, { useState, useRef, useCallback } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import currentItem from '../before-after-static.json';
import { Reveal, SectionHeading } from './MotionPrimitives';

export const BeforeAfter: React.FC = () => {
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width) return;
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updatePosition(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updatePosition(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Pointer capture may have already been released
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
    if (e.key === 'Home') setSliderPosition(0);
    else if (e.key === 'End') setSliderPosition(100);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      setSliderPosition((prev) => Math.min(100, prev + 5));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      setSliderPosition((prev) => Math.max(0, prev - 5));
    }
  };

  return (
    <section id="before-after" className="py-20 sm:py-24 bg-white overflow-hidden border-b border-stone-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <SectionHeading
            eyebrow="مقارنة واقعية"
            title="قبل وبعد تنفيذ المشروع"
            subtitle="اسحب المقبض في المنتصف يميناً ويساراً لمقارنة المكان قبل العمل وبعد اكتمال التركيب والتشطيب النهائي."
            align="center"
          />
        </div>

        <Reveal className="max-w-4xl mx-auto">
          <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            role="slider"
            aria-valuenow={Math.round(sliderPosition)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="سلايدر مقارنة الصور قبل وبعد"
            className={`relative w-full rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(12,35,64,0.14)] select-none border border-stone-200 bg-[#0c2340] cursor-ew-resize touch-none focus:outline-none focus:ring-4 focus:ring-[#f39c12]/35 ${
              (currentItem as any).aspectRatio === '4/3' ? 'aspect-[4/3] max-w-3xl mx-auto' :
              (currentItem as any).aspectRatio === '16/10' ? 'aspect-[16/10] max-w-4xl mx-auto' :
              (currentItem as any).aspectRatio === '3/4' ? 'aspect-[3/4] max-w-md mx-auto' :
              'aspect-[4/3] sm:aspect-[16/10] max-w-4xl mx-auto'
            }`}
          >
            {((currentItem as any).fitMode !== 'cover') && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <img
                  src={currentItem.afterImage}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover blur-2xl scale-125 opacity-30 brightness-75"
                />
              </div>
            )}

            {/* Clean architectural badges with comfortable spacing on mobile */}
            <div className="absolute bottom-3 left-3 sm:top-4 sm:bottom-auto sm:left-4 z-20 bg-[#c97a16]/95 backdrop-blur-xs text-white font-bold px-3.5 py-1.5 rounded-lg text-xs sm:text-sm shadow-md border border-white/15 pointer-events-none">
              بعد التركيب
            </div>

            <div className="absolute bottom-3 right-3 sm:top-4 sm:bottom-auto sm:right-4 z-20 bg-[#0c2340]/90 backdrop-blur-xs text-white font-bold px-3.5 py-1.5 rounded-lg text-xs sm:text-sm shadow-md border border-white/15 pointer-events-none">
              قبل العمل
            </div>

            {/* After Image */}
            <img
              src={currentItem.afterImage}
              alt={`${currentItem.title} - بعد التركيب`}
              className={`absolute inset-0 w-full h-full pointer-events-none ${
                (currentItem as any).fitMode === 'cover' ? 'object-cover' : 'object-contain'
              }`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />

            {/* Before Image clipped */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}
            >
              {((currentItem as any).fitMode !== 'cover') && (
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                  <img
                    src={currentItem.beforeImage}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover blur-2xl scale-125 opacity-30 brightness-75"
                  />
                </div>
              )}
              <img
                src={currentItem.beforeImage}
                alt={`${currentItem.title} - قبل التركيب`}
                className={`absolute inset-0 w-full h-full pointer-events-none ${
                  (currentItem as any).fitMode === 'cover' ? 'object-cover' : 'object-contain'
                }`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Dividing Line & Tactile Center Handle */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.65)] z-30 pointer-events-none -translate-x-1/2"
              style={{ left: `${sliderPosition}%` }}
            >
              <div
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-[#f39c12] text-[#0c2340] flex flex-col items-center justify-center shadow-xl border-2 border-white transition-transform duration-200 ${
                  isDragging ? 'scale-110' : 'hover:scale-105'
                }`}
              >
                <ArrowLeftRight size={18} />
                <span className="text-[9px] font-black leading-none mt-0.5">اسحب</span>
              </div>
            </div>
          </div>

          <p className="mt-3.5 text-center text-xs text-slate-500 font-medium">
            اسحب المقبض يميناً ويساراً أو استخدم أسهم لوحة المفاتيح للمقارنة.
          </p>
        </Reveal>
      </div>
    </section>
  );
};
