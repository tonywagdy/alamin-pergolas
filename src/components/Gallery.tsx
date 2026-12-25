import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Layers, Maximize2, ArrowLeft, MessageCircle, X, ChevronRight, ChevronLeft } from 'lucide-react';
import { PROJECTS, PHONE_NUMBER_INTL, trackGAEvent } from '../data';
import { Project } from '../types';
import {
  getLocalGallery,
  saveLocalGallery,
  getLocalOrder,
  saveLocalOrder,
  getLocalDeletedStaticIds,
  saveLocalDeletedStaticIds
} from '../utils/galleryStorage';
import { resolveProjectsImages } from '../utils/gallerySync';
import { ARCHITECTURAL_EASE, SectionHeading } from './MotionPrimitives';

const CATEGORIES = [
  'الكل',
  'برجولات حدائق',
  'برجولات روف',
  'أسقف ديكورية',
  'أعمال خشبية',
  'ديكورات خشبية'
];

export const Gallery: React.FC<{ initialCategory?: string }> = ({ initialCategory = 'الكل' }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(9);
  const [firestoreProjects, setFirestoreProjects] = useState<Project[]>(() => getLocalGallery());
  const [deletedStaticIds, setDeletedStaticIds] = useState<number[]>(() => getLocalDeletedStaticIds());
  const [customOrderIds, setCustomOrderIds] = useState<string[]>(() => getLocalOrder());
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);

  // Unified initial reveal: repeat visitors with cached gallery render immediately (0ms);
  // first-time visitors see architectural skeletons briefly until Firestore + order + deletions arrive together (max 1.6s fallback).
  const [isGalleryReady, setIsGalleryReady] = useState<boolean>(() => getLocalGallery().length > 0);

  useEffect(() => {
    let isMounted = true;
    const unsubscribers: (() => void)[] = [];
    let settledGallery = false;
    let settledOrder = false;
    let settledDeleted = false;

    const tryMarkReady = () => {
      if (isMounted && settledGallery && settledOrder && settledDeleted) {
        setIsGalleryReady(true);
      }
    };

    // Safety ceiling: never stall visitors offline or on slow networks
    const fallbackTimer = window.setTimeout(() => {
      if (isMounted) setIsGalleryReady(true);
    }, 1600);

    const notice = (error: unknown) => {
      console.warn('[Public Gallery] Cloud update unavailable; keeping existing photos:', error);
      if (isMounted) setIsGalleryReady(true);
    };

    const loadGalleryData = async () => {
      try {
        const [{ db }, { collection, query, limit, onSnapshot, doc }] = await Promise.all([
          import('../firebase'),
          import('firebase/firestore')
        ]);
        if (!isMounted) return;
        let imageRevision = 0;

        unsubscribers.push(
          onSnapshot(query(collection(db, 'gallery'), limit(200)), { includeMetadataChanges: true }, snapshot => {
            const revision = ++imageRevision;
            const items: Project[] = snapshot.docs.map(docSnap => {
              const data = docSnap.data();
              return {
                ...data,
                id: docSnap.id,
                isFirestore: true,
                syncStatus: 'synced',
                order: typeof data.order === 'number' ? data.order : undefined
              } as Project;
            });
            if (snapshot.metadata.fromCache && items.length === 0) return;
            void resolveProjectsImages(items).then(resolved => {
              if (!isMounted || revision !== imageRevision) return;
              setFirestoreProjects(resolved);
              saveLocalGallery([
                ...resolved,
                ...getLocalGallery().filter(local => local.syncStatus !== 'synced' && !resolved.some(row => row.id === local.id))
              ]);
              settledGallery = true;
              tryMarkReady();
            }).catch(notice);
          }, notice)
        );

        unsubscribers.push(
          onSnapshot(collection(db, 'deleted_static_images'), { includeMetadataChanges: true }, snapshot => {
            if (!isMounted || snapshot.metadata.fromCache) return;
            const ids = snapshot.docs.map(docSnap => Number(docSnap.id));
            setDeletedStaticIds(ids);
            saveLocalDeletedStaticIds(ids);
            settledDeleted = true;
            tryMarkReady();
          }, notice)
        );

        unsubscribers.push(
          onSnapshot(doc(db, 'gallery_order', 'main'), { includeMetadataChanges: true }, snapshot => {
            if (!isMounted || snapshot.metadata.fromCache) return;
            const ids = snapshot.exists() && Array.isArray(snapshot.data().orderIds)
              ? snapshot.data().orderIds
              : [];
            setCustomOrderIds(ids);
            saveLocalOrder(ids);
            settledOrder = true;
            tryMarkReady();
          }, notice)
        );
      } catch (error) {
        notice(error);
      }
    };

    void loadGalleryData();
    return () => {
      isMounted = false;
      window.clearTimeout(fallbackTimer);
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, []);

  const allProjects: Project[] = React.useMemo(() => {
    const rawList: Project[] = [
      ...firestoreProjects.map((p, idx) => ({
        ...p,
        isFirestore: true,
        order: typeof p.order === 'number' ? p.order : idx
      })),
      ...PROJECTS.filter(p => !deletedStaticIds.includes(Number(p.id))).map((p, idx) => ({
        ...p,
        isFirestore: false,
        order: typeof p.order === 'number' ? p.order : 100 + idx
      }))
    ];

    if (customOrderIds.length > 0) {
      const orderMap = new Map<string, number>(customOrderIds.map((id, index) => [String(id), index]));
      return rawList.sort((a, b) => {
        const idA = String(a.id);
        const idB = String(b.id);
        const posA = Number(orderMap.has(idA) ? orderMap.get(idA) : (typeof a.order === 'number' ? a.order : 0));
        const posB = Number(orderMap.has(idB) ? orderMap.get(idB) : (typeof b.order === 'number' ? b.order : 0));
        return posA - posB;
      });
    }

    return rawList.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
  }, [firestoreProjects, deletedStaticIds, customOrderIds]);

  const filteredProjects = selectedCategory === 'الكل'
    ? allProjects
    : allProjects.filter(p => p.category === selectedCategory);

  const handlePrev = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (lightboxIndex === null) return;
    setSlideDir(-1);
    setLightboxIndex(prev => (prev === null || prev === 0 ? filteredProjects.length - 1 : prev - 1));
  }, [lightboxIndex, filteredProjects.length]);

  const handleNext = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (lightboxIndex === null) return;
    setSlideDir(1);
    setLightboxIndex(prev => (prev === null || prev === filteredProjects.length - 1 ? 0 : prev + 1));
  }, [lightboxIndex, filteredProjects.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') handlePrev();
      if (e.key === 'ArrowLeft') handleNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, handlePrev, handleNext]);

  const lightboxOpen = lightboxIndex !== null;
  useEffect(() => {
    if (!lightboxOpen) return;
    const previousFocus = document.activeElement as HTMLElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const controls = (Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href]') || []) as HTMLElement[])
        .filter(el => el.getClientRects().length > 0);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', trap);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', trap);
      previousFocus?.focus();
    };
  }, [lightboxOpen]);

  const activeProject = lightboxIndex !== null ? filteredProjects[lightboxIndex] : null;

  return (
    <section ref={sectionRef} id="gallery" className="py-20 sm:py-24 bg-[#faf8f5] arch-grid-light overflow-hidden border-b border-stone-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
          <SectionHeading
            eyebrow="معرض الأعمال المنفّذة"
            title="من أعمالنا الحقيقية على أرض الواقع"
            subtitle="نماذج حقيقية من مشاريعنا المنفّذة في القاهرة والجيزة والمدن الجديدة والسواحل."
          />
          <a
            href={`https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent('مرحباً شركة الأمين، أريد الاستفسار عن تفاصيل وطلب تصميم مخصص.')}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackGAEvent('whatsapp_click', { source: 'gallery_header' })}
            className="text-[#0f2b4c] font-bold border-b-2 border-[#0f2b4c] pb-1 hover:text-[#c97a16] hover:border-[#c97a16] transition-colors inline-flex items-center gap-1.5 group text-sm sm:text-base whitespace-nowrap"
          >
            <span>طلب تصميم مخصص لمساحتك</span>
            <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
          </a>
        </div>

        {/* Wrapping, touch-friendly (>=44px) Category Filter Pills with animated spring indicator */}
        <div className="flex flex-wrap justify-start md:justify-center gap-2 mb-10">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedCategory(cat);
                  setVisibleCount(9);
                  setLightboxIndex(null);
                }}
                className={`relative min-h-11 px-4 sm:px-5 py-2 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer border ${
                  active
                    ? 'text-white border-[#0f2b4c]'
                    : 'bg-white text-slate-600 border-stone-200/90 hover:text-[#0f2b4c] hover:border-stone-300'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeGalleryCategory"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 bg-[#0f2b4c] rounded-[11px] -z-0"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        {/* Projects Grid or Unified Loading Skeleton */}
        {!isGalleryReady ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-label="جاري تحميل معرض الأعمال">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl aspect-[4/3] shimmer-card border border-stone-200/70" />
            ))}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: ARCHITECTURAL_EASE }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 min-h-[350px]"
            >
              {filteredProjects.slice(0, visibleCount).map((project, index) => (
                <motion.div
                  key={String(project.id)}
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{
                    duration: 0.45,
                    delay: Math.min((index % 3) * 0.07, 0.21),
                    ease: ARCHITECTURAL_EASE
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`عرض صورة ${project.title}`}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setLightboxIndex(index);
                    }
                  }}
                  onClick={() => setLightboxIndex(index)}
                  className="group relative overflow-hidden rounded-2xl aspect-[4/3] shadow-xs hover:shadow-[0_24px_48px_rgba(12,35,64,0.2)] transition-[transform,box-shadow,border-color] duration-500 bg-stone-200 cursor-pointer border border-stone-200/80 hover:border-[#d98a22]/70 hover:-translate-y-1.5 will-change-transform"
                >
                  <img
                    src={project.thumbnailUrl || project.image}
                    srcSet={
                      project.image === '/input_file_1.webp'
                        ? '/input_file_1-720.webp 720w, /input_file_1.webp 940w'
                        : project.image === '/input_file_2.webp'
                        ? '/input_file_2-720.webp 720w, /input_file_2-960.webp 960w, /input_file_2.webp 1280w'
                        : undefined
                    }
                    sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                    alt={project.title}
                    width={400}
                    height={300}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />

                  {/* Subtle architectural dual corner frame on hover */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3.5 right-3.5 w-6 h-6 border-t-2 border-r-2 border-amber-300/0 group-hover:border-amber-300/90 rounded-tr-md transition-all duration-300 translate-x-1 -translate-y-1 group-hover:translate-x-0 group-hover:translate-y-0"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3.5 left-3.5 w-6 h-6 border-t-2 border-l-2 border-amber-300/0 group-hover:border-amber-300/90 rounded-tl-md transition-all duration-300 -translate-x-1 -translate-y-1 group-hover:translate-x-0 group-hover:translate-y-0"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c2340]/92 via-[#0c2340]/25 to-transparent flex flex-col justify-end p-5 text-white text-right transition-opacity duration-300">
                    <span className="text-[11px] font-bold text-amber-300 tracking-wide mb-1 inline-flex items-center gap-1.5 translate-y-1 group-hover:translate-y-0 transition-transform duration-300">
                      <Layers size={12} />
                      {project.category}
                    </span>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-base sm:text-lg font-bold leading-snug line-clamp-1">{project.title}</h3>
                      <span className="bg-white/15 group-hover:bg-[#f39c12] text-white group-hover:text-[#0c2340] backdrop-blur-xs p-2 rounded-lg transition-all duration-300 group-hover:scale-110 shrink-0">
                        <Maximize2 size={15} />
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}

              {filteredProjects.length === 0 && (
                <div className="col-span-full py-16 text-center">
                  <div className="max-w-md mx-auto p-8 rounded-2xl bg-white border border-stone-200">
                    <p className="text-lg font-bold text-[#0f2b4c] mb-2">لا توجد صور حالياً في هذا القسم</p>
                    <p className="text-slate-500 mb-6 text-sm">ننفذ جميع التصاميم المخصصة حسب طلبك بالمقاسات المناسبة لمكانك.</p>
                    <a
                      href={`https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent('مرحباً شركة الأمين، أود تصميم نموذج مخصص.')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-[#f39c12] text-[#0c2340] px-6 py-2.5 rounded-xl font-bold text-sm inline-flex items-center gap-2 shadow-xs"
                    >
                      <span>طلب تصميمك الخاص</span>
                      <MessageCircle size={16} />
                    </a>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {isGalleryReady && filteredProjects.length > visibleCount && (
          <div className="text-center mt-10">
            <button
              type="button"
              onClick={() => setVisibleCount(count => count + 9)}
              className="bg-[#0f2b4c] hover:bg-[#c97a16] text-white rounded-xl px-8 py-3.5 font-bold text-sm transition-colors shadow-xs cursor-pointer"
            >
              عرض المزيد من الأعمال ({filteredProjects.length - visibleCount} عمل متبقي)
            </button>
          </div>
        )}
      </div>

      {/* Animated Lightbox Modal */}
      <AnimatePresence>
        {activeProject && (
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-label="عارض صور الأعمال"
            className="fixed inset-0 bg-[#0c2340]/95 backdrop-blur-md z-50 flex flex-col justify-center items-center p-4 sm:p-6"
            onClick={() => setLightboxIndex(null)}
          >
            <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-[51]">
              <div className="text-white/85 font-bold bg-white/10 px-4 py-1.5 rounded-xl text-xs sm:text-sm">
                عمل {lightboxIndex! + 1} من {filteredProjects.length}
              </div>

              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="bg-white/10 hover:bg-[#f39c12] text-white p-2.5 rounded-xl transition-colors cursor-pointer"
                aria-label="إغلاق العارض"
              >
                <X size={22} />
              </button>
            </div>

            <div
              className="relative max-w-5xl w-full h-[60vh] sm:h-[68vh] flex justify-center items-center select-none"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={handlePrev}
                className="absolute right-1 sm:-right-14 bg-white/15 hover:bg-[#f39c12] text-white p-3 rounded-xl transition-colors shadow-xl z-10 hidden sm:flex items-center justify-center cursor-pointer"
                aria-label="الصورة السابقة"
              >
                <ChevronRight size={26} />
              </button>

              <AnimatePresence mode="wait">
                <motion.div
                  key={String(activeProject.id)}
                  initial={{ opacity: 0, x: slideDir * -24, scale: 0.97 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: slideDir * 24, scale: 0.97 }}
                  transition={{ duration: 0.24, ease: ARCHITECTURAL_EASE }}
                  className="relative rounded-2xl overflow-hidden max-h-full max-w-full shadow-2xl border border-white/15 flex items-center justify-center bg-black/30"
                >
                  <img
                    src={activeProject.image}
                    alt={activeProject.title}
                    className="max-h-[55vh] sm:max-h-[65vh] w-auto h-auto object-contain rounded-xl"
                    referrerPolicy="no-referrer"
                  />
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={handleNext}
                className="absolute left-1 sm:-left-14 bg-white/15 hover:bg-[#f39c12] text-white p-3 rounded-xl transition-colors shadow-xl z-10 hidden sm:flex items-center justify-center cursor-pointer"
                aria-label="الصورة التالية"
              >
                <ChevronLeft size={26} />
              </button>
            </div>

            <div
              className="mt-4 text-center max-w-lg w-full text-white bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/15 shadow-xl z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-xs font-bold text-amber-300 bg-amber-400/15 px-3 py-1 rounded-lg mb-2 inline-block">
                {activeProject.category}
              </span>
              <h3 className="text-lg sm:text-xl font-bold mb-3 text-white">{activeProject.title}</h3>

              <div className="flex justify-center">
                <a
                  href={`https://wa.me/${PHONE_NUMBER_INTL}?text=${encodeURIComponent(`مرحباً شركة الأمين للبرجولات، أريد الاستفسار عن تفاصيل وأسعار تصميم مماثل لـ "${activeProject.title}" المعروض في المعرض.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackGAEvent('whatsapp_click', { source: 'lightbox_cta' })}
                  className="bg-[#f39c12] text-[#0c2340] px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-amber-400 transition-colors inline-flex items-center gap-2 shadow-md"
                >
                  <span>طلب تفاصيل وأسعار هذا التصميم</span>
                  <MessageCircle size={18} />
                </a>
              </div>

              <div className="flex justify-center gap-4 mt-3 sm:hidden">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="bg-white/15 text-white p-2.5 rounded-xl active:bg-[#f39c12]"
                  aria-label="السابق"
                >
                  <ChevronRight size={20} />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="bg-white/15 text-white p-2.5 rounded-xl active:bg-[#f39c12]"
                  aria-label="التالي"
                >
                  <ChevronLeft size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
