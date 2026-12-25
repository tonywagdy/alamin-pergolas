import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Upload,
  ImagePlus,
  Loader2,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Cloud,
  ListOrdered,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Trash2,
  Download
} from 'lucide-react';
import type { Project } from '../../types';
import type { SyncState } from '../../utils/gallerySync';
import { isGalleryStorageEnabled } from '../../utils/galleryMedia';
import { migrationInventory } from '../../utils/migrationInventory';
import { buildMigrationBackup, runAdminGalleryMigration, type MigrationProgress } from '../../utils/galleryMigration';

const CATEGORIES = [
  'الكل',
  'برجولات حدائق',
  'برجولات روف',
  'أسقف ديكورية',
  'أعمال خشبية',
  'ديكورات خشبية'
];

interface GalleryTabProps {
  title: string;
  category: string;
  previewUrl: string;
  isUploading: boolean;
  uploadStatusText: string;
  isCompressing: boolean;
  compressionInfo: {
    originalSizeKb: number;
    compressedSizeKb: number;
    savingsPercent: number;
  } | null;
  syncState: SyncState;
  firestoreProjects: Project[];
  filteredProjects: Project[];
  galleryCategoryFilter: string;
  draggedProjectIndex: number | null;
  dragOverProjectIndex: number | null;
  galleryItemPendingDelete: string | number | null;
  onTitleChange: (val: string) => void;
  onCategoryChange: (val: string) => void;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUploadImage: (e: React.FormEvent) => void;
  onManualSync: () => void;
  onCategoryFilterChange: (cat: string) => void;
  onDragStart: (e: React.DragEvent, index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (e: React.DragEvent, index: number) => void;
  onDragEnd: () => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onRequestDelete: (id: string | number | null) => void;
  onConfirmDelete: (id: string | number, isFirestore?: boolean) => void;
}

export const GalleryTab: React.FC<GalleryTabProps> = ({
  title,
  category,
  previewUrl,
  isUploading,
  uploadStatusText,
  isCompressing,
  compressionInfo,
  syncState,
  firestoreProjects,
  filteredProjects,
  galleryCategoryFilter,
  draggedProjectIndex,
  dragOverProjectIndex,
  galleryItemPendingDelete,
  onTitleChange,
  onCategoryChange,
  onFileSelect,
  onUploadImage,
  onManualSync,
  onCategoryFilterChange,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onReorder,
  onRequestDelete,
  onConfirmDelete
}) => {
  const [visibleCount, setVisibleCount] = useState(24);
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState<MigrationProgress | null>(null);
  const [migrationSummary, setMigrationSummary] = useState<string>('');
  const stopMigrationRef = useRef(false);
  const storageFlagEnabled = isGalleryStorageEnabled();
  useEffect(() => setVisibleCount(24), [galleryCategoryFilter]);

  const handleDownloadMigrationBackup = () => {
    const backup = buildMigrationBackup(firestoreProjects);
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alamin-gallery-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupDownloaded(true);
    setMigrationSummary(`تم تنزيل نسخة احتياطية لـ ${backup.count} صورة. يمكنك الآن بدء الترحيل الآمن.`);
  };

  const handleStartMigration = async () => {
    if (!backupDownloaded || isMigrating) return;
    stopMigrationRef.current = false;
    setIsMigrating(true);
    setMigrationSummary('');
    try {
      const res = await runAdminGalleryMigration(firestoreProjects, {
        onProgress: setMigrationProgress,
        shouldStop: () => stopMigrationRef.current
      });
      setMigrationSummary(
        `تم ترحيل ${res.migrated.length} صورة بنجاح` +
          (res.failed.length ? ` · تعذر ${res.failed.length} (بقيت سليمة بدون تعديل)` : '') +
          (res.stopped ? ' · تم الإيقاف المؤقت بناءً على طلبك' : '')
      );
    } catch {
      setMigrationSummary('تعذر إكمال الترحيل. الصور الأصلية محفوظة دون تغيير.');
    } finally {
      setIsMigrating(false);
    }
  };

  // Read-only dry-run inventory of legacy inline images vs Firebase Storage images
  const storageAudit = useMemo(() => {
    const rows = firestoreProjects.map(p => ({
      id: String(p.id),
      image: p.image || '',
      firebaseStoragePath: p.firebaseStoragePath
    }));
    const inv = migrationInventory(rows);
    const externalCount = inv.review.filter(r => r.reason === 'already-external').length;
    const reviewCount = inv.review.length - externalCount;
    return {
      legacyCandidates: inv.candidates.length,
      externalCount,
      reviewCount
    };
  }, [firestoreProjects]);

  const visibleProjects = filteredProjects.slice(0, visibleCount);

  return (
    <div className="space-y-8">
      {/* Upload Section Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <div className="flex items-center gap-2.5 mb-6 pb-4 border-b border-slate-800">
          <div className="w-10 h-10 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center">
            <Upload size={20} />
          </div>
          <div>
            <h3 className="font-black text-lg text-white">إضافة مشروع جديد للمعرض</h3>
            <p className="text-xs text-slate-400">يتم ضغط الصورة تلقائياً للحفاظ على سرعة تصفح الموقع والظهور الفوري للعملاء.</p>
          </div>
        </div>

        <form onSubmit={onUploadImage} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2">عنوان ووصف المشروع *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder="مثال: برجولة حديقة مودرن خشب عزيزي مع دهانات عازلة"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:border-amber-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2">تصنيف العمل في المعرض *</label>
              <select
                value={category}
                onChange={(e) => onCategoryChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:border-amber-500 outline-none cursor-pointer"
              >
                <option value="برجولات حدائق">برجولات حدائق وفلل</option>
                <option value="برجولات روف">برجولات روف وأسطح</option>
                <option value="أسقف ديكورية">أسقف ديكورية وتجاليد</option>
                <option value="أعمال خشبية">أعمال خشبية وبوابات</option>
                <option value="ديكورات خشبية">ديكورات وجلسات خشبية</option>
              </select>
            </div>
          </div>

          <div className="border-2 border-dashed border-slate-800 hover:border-amber-500/50 rounded-2xl p-6 bg-slate-950/50 text-center transition-colors">
            <input
              type="file"
              accept="image/*"
              onChange={onFileSelect}
              className="hidden"
              id="admin-gallery-file"
            />
            <label htmlFor="admin-gallery-file" className="cursor-pointer flex flex-col items-center">
              {previewUrl ? (
                <div className="space-y-3">
                  <div className="max-w-sm mx-auto h-48 rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shadow-lg">
                    <img src={previewUrl} alt="معاينة" className="w-full h-full object-cover" />
                  </div>
                  <span className="text-xs text-amber-400 font-bold underline inline-block">تغيير الصورة المحددة</span>
                </div>
              ) : (
                <>
                  <div className="w-14 h-14 bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mb-3">
                    <ImagePlus size={26} />
                  </div>
                  <span className="text-sm font-bold text-white mb-1">اضغط هنا لاختيار صورة المشروع من جهازك</span>
                  <span className="text-xs text-slate-500">يدعم JPG, PNG, WEBP — يتم الضغط التلقائي السريع</span>
                </>
              )}
            </label>

            {isCompressing && (
              <div className="mt-3 text-xs text-amber-400 flex items-center justify-center gap-1.5 font-bold">
                <Loader2 size={14} className="animate-spin" />
                <span>جاري ضغط الصورة بالذكاء لتسريع الموقع...</span>
              </div>
            )}

            {compressionInfo && (
              <div className="mt-3 inline-flex items-center gap-2 bg-emerald-950/50 border border-emerald-800/60 px-3 py-1.5 rounded-xl text-emerald-300 text-xs font-bold">
                <Sparkles size={14} className="text-amber-400" />
                <span>تم ضغط الحجم بنجاح: وفرت {compressionInfo.savingsPercent}% من المساحة</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isUploading || isCompressing || !title.trim() || !previewUrl}
            className="w-full sm:w-auto bg-amber-500 hover:bg-amber-400 text-slate-950 px-8 py-3.5 rounded-xl font-black text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
          >
            {isUploading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>{uploadStatusText || 'جاري النشر...'}</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                <span>حفظ ونشر المشروع في المعرض فوراً</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Manage Existing Projects Section */}
      <div className="space-y-4">
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl border ${
              syncState.isSyncing
                ? 'bg-sky-500/10 border-sky-500/30 text-sky-400'
                : syncState.pendingCount > 0
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
            }`}>
              {syncState.isSyncing ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : syncState.pendingCount > 0 ? (
                <Cloud size={18} />
              ) : (
                <CheckCircle2 size={18} />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-white">حالة التخزين والمزامنة:</span>
                {syncState.isSyncing ? (
                  <span className="text-sky-400 font-bold">جاري مزامنة التغييرات مع السيرفر في الخلفية...</span>
                ) : syncState.pendingCount > 0 ? (
                  <span className="text-amber-400 font-bold">يوجد ({syncState.pendingCount}) تعديل أو صورة في انتظار المزامنة</span>
                ) : (
                  <span className="text-emerald-400 font-bold">جميع الصور والتعديلات متزامنة ومحفوظة سحابياً بنجاح</span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                النظام يعمل بتقنية Local-First: جميع الصور المضغوطة والتعديلات محفوظة محلياً في المتصفح ولا تضيع عند انقطاع الإنترنت.
              </p>
              {firestoreProjects.length > 0 && (
                <div className="mt-1.5 space-y-2">
                  <p className="text-[11px] text-slate-400">
                    جرد تخزين الصور: {storageAudit.externalCount} عبر Storage · {storageAudit.legacyCandidates} مرشحة للترحيل من Firestore
                    {storageAudit.reviewCount > 0 ? ` · ${storageAudit.reviewCount} للمراجعة` : ''}
                  </p>
                  {storageFlagEnabled && storageAudit.legacyCandidates > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isMigrating}
                        onClick={handleDownloadMigrationBackup}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Download size={12} />
                        <span>1. تنزيل نسخة احتياطية JSON</span>
                      </button>
                      <button
                        type="button"
                        disabled={!backupDownloaded || isMigrating}
                        onClick={handleStartMigration}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        title={!backupDownloaded ? 'نزّل النسخة الاحتياطية أولًا قبل الترحيل' : 'بدء ترحيل الصور القديمة إلى Storage'}
                      >
                        <Upload size={12} />
                        <span>
                          {isMigrating && migrationProgress
                            ? `جاري الترحيل (${migrationProgress.completed}/${migrationProgress.total})...`
                            : '2. ترحيل الصور القديمة إلى Storage'}
                        </span>
                      </button>
                      {isMigrating && (
                        <button
                          type="button"
                          onClick={() => { stopMigrationRef.current = true; }}
                          className="px-2.5 py-1.5 rounded-lg bg-red-950/60 border border-red-800 text-red-200 text-[11px] font-bold cursor-pointer"
                        >
                          إيقاف مؤقت
                        </button>
                      )}
                    </div>
                  )}
                  {migrationSummary && (
                    <p className="text-[11px] text-emerald-300 font-bold">{migrationSummary}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {syncState.pendingCount > 0 && (
            <button
              type="button"
              onClick={onManualSync}
              disabled={syncState.isSyncing}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              <RefreshCw size={13} className={syncState.isSyncing ? 'animate-spin' : ''} />
              <span>مزامنة الآن</span>
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-black text-lg text-white">المشروعات الحالية بالمعرض ({filteredProjects.length})</h3>
            <p className="text-xs text-slate-400">يمكنك سحب وإفلات الصور لإعادة ترتيبها فوراً كما تظهر للزوار في المعرض العام.</p>
          </div>

          <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => onCategoryFilterChange(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  galleryCategoryFilter === cat
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-400 font-bold">
            <ListOrdered size={18} className="shrink-0" />
            <span>ميزة إعادة الترتيب (Drag & Drop):</span>
            <span className="text-slate-300 font-normal">
              اسحب أي كرت وأفلته في المكان المطلوب أو استخدم أزرار الأسهم، ويتم حفظ الترتيب تلقائياً في السيرفر وظهوره للزوار.
            </span>
          </div>
          {galleryCategoryFilter !== 'الكل' && (
            <span className="text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-xl text-[11px] font-bold shrink-0">
              لإعادة الترتيب الشامل، اختر تصنيف "الكل"
            </span>
          )}
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {visibleProjects.map((project, index) => {
            const isCurrentFilterAll = galleryCategoryFilter === 'الكل';
            const isBeingDragged = draggedProjectIndex === index;
            const isDragOver = dragOverProjectIndex === index;

            return (
              <div
                key={project.id}
                draggable={isCurrentFilterAll}
                onDragStart={(e) => onDragStart(e, index)}
                onDragOver={(e) => onDragOver(e, index)}
                onDrop={(e) => onDrop(e, index)}
                onDragEnd={onDragEnd}
                className={`bg-slate-900 border rounded-2xl overflow-hidden group flex flex-col justify-between transition-all duration-200 select-none ${
                  isBeingDragged
                    ? 'opacity-40 border-dashed border-amber-500 scale-95'
                    : isDragOver
                    ? 'border-amber-400 ring-2 ring-amber-400/40'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="relative aspect-[4/3] bg-slate-950 overflow-hidden">
                  <img
                    src={project.thumbnailUrl || project.image}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 pointer-events-none"
                    loading="lazy"
                    decoding="async"
                  />

                  <div className="absolute top-2 right-2 flex items-center gap-1.5">
                    <span className="bg-slate-950/90 backdrop-blur-md text-[10px] font-black text-amber-400 px-2 py-0.5 rounded-lg border border-amber-500/30">
                      #{index + 1}
                    </span>
                    <span className="bg-slate-950/80 backdrop-blur-md text-[10px] font-bold text-slate-300 px-2 py-0.5 rounded-lg">
                      {project.category}
                    </span>
                  </div>

                  {isCurrentFilterAll && (
                    <div
                      className="absolute top-2 left-2 bg-slate-950/80 backdrop-blur-md text-amber-400 p-1.5 rounded-lg cursor-grab active:cursor-grabbing hover:bg-amber-500 hover:text-slate-950 transition-colors shadow-md"
                      title="اسحب من هنا لتغيير الترتيب"
                    >
                      <GripVertical size={14} />
                    </div>
                  )}
                </div>

                <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-200 line-clamp-2 leading-relaxed">
                      {project.title}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      <span className="text-[10px] text-slate-500">
                        {project.isFirestore ? 'مشروع مرفوع' : 'صورة افتراضية'}
                      </span>

                      {project.isFirestore && project.syncStatus === 'uploading' && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-sky-400 bg-sky-950/80 border border-sky-500/40 px-1.5 py-0.5 rounded font-bold">
                          <RefreshCw size={10} className="animate-spin" /> جاري المزامنة
                        </span>
                      )}
                      {project.isFirestore && (project.syncStatus === 'pending' || (!project.syncStatus && String(project.id).startsWith('proj_'))) && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-400 bg-amber-950/80 border border-amber-500/40 px-1.5 py-0.5 rounded font-bold">
                          <span>⏳</span> محلي (بانتظار الرفع)
                        </span>
                      )}
                      {project.isFirestore && project.syncStatus === 'failed' && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-rose-400 bg-rose-950/80 border border-rose-500/40 px-1.5 py-0.5 rounded font-bold">
                          <span>⚠</span> محلي (سيعاد المحاولة)
                        </span>
                      )}
                      {project.isFirestore && project.syncStatus === 'synced' && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                          <span>✓</span> متزامن
                        </span>
                      )}
                    </div>
                  </div>

                  {isCurrentFilterAll && (
                    <div className="flex items-center justify-between bg-slate-950/60 p-1.5 rounded-xl border border-slate-800/80 text-[11px]">
                      <span className="text-slate-400 font-bold px-1 text-[10px]">الترتيب:</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => onReorder(index, index - 1)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-20 disabled:hover:bg-slate-800 disabled:hover:text-slate-400 text-slate-300 transition-colors cursor-pointer"
                          title="تقديم للأمام"
                        >
                          <ChevronUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={index === filteredProjects.length - 1}
                          onClick={() => onReorder(index, index + 1)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-20 disabled:hover:bg-slate-800 disabled:hover:text-slate-400 text-slate-300 transition-colors cursor-pointer"
                          title="تأخير للخلف"
                        >
                          <ChevronDown size={13} />
                        </button>
                      </div>
                    </div>
                  )}

                  {galleryItemPendingDelete === project.id ? (
                    <div className="bg-red-950/90 border border-red-800/80 rounded-xl p-2.5 flex flex-col gap-2">
                      <span className="text-[11px] text-red-200 font-bold text-center">تأكيد حذف هذا المشروع؟</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onConfirmDelete(project.id, project.isFirestore)}
                          className="bg-red-600 hover:bg-red-500 active:bg-red-700 text-white py-1.5 px-2 rounded-lg text-[11px] font-bold flex-1 cursor-pointer"
                        >
                          نعم، احذف
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(null)}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-1.5 px-2 rounded-lg text-[11px] font-bold flex-1 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequestDelete(project.id)}
                      className="w-full bg-red-950/40 hover:bg-red-900/60 border border-red-900/50 text-red-300 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                      <span>حذف من المعرض</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredProjects.length > visibleCount && (
          <div className="text-center pt-4">
            <button
              type="button"
              onClick={() => setVisibleCount(c => c + 24)}
              className="px-6 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-500 text-amber-300 text-xs font-bold cursor-pointer transition-colors"
            >
              عرض المزيد ({filteredProjects.length - visibleCount} صورة متبقية)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
