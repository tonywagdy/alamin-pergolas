import React from 'react';
import {
  History,
  Trash2,
  AlertCircle,
  Users,
  ImagePlus,
  ArrowLeftRight,
  Clock
} from 'lucide-react';
import type { ActivityLogItem } from '../../types';

interface ActivityLogTabProps {
  activities: ActivityLogItem[];
  activityFilter: 'all' | 'leads' | 'gallery' | 'before_after';
  activityPendingDelete: string | null;
  showClearAllConfirm: boolean;
  isDeletingActivity: boolean;
  onFilterChange: (filter: 'all' | 'leads' | 'gallery' | 'before_after') => void;
  onRequestDelete: (id: string | null) => void;
  onConfirmDelete: (id?: string) => void;
  onToggleClearAllConfirm: (show: boolean) => void;
  onConfirmClearAll: () => void;
}

export const ActivityLogTab: React.FC<ActivityLogTabProps> = ({
  activities,
  activityFilter,
  activityPendingDelete,
  showClearAllConfirm,
  isDeletingActivity,
  onFilterChange,
  onRequestDelete,
  onConfirmDelete,
  onToggleClearAllConfirm,
  onConfirmClearAll
}) => {
  const filteredActivities = activities.filter(
    a => activityFilter === 'all' || a.type === activityFilter
  );

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <History size={20} />
          </div>
          <div>
            <h3 className="font-black text-lg text-white">سجل العمليات والنشاط (Activity Log)</h3>
            <p className="text-xs text-slate-400">سجل تلقائي ومؤرخ لجميع التعديلات والعمليات المنفذة في لوحة التحكم.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex gap-1.5 overflow-x-auto">
            {([
              ['all', `الكل (${activities.length})`],
              ['leads', `الطلبات (${activities.filter(a => a.type === 'leads').length})`],
              ['gallery', `المعرض (${activities.filter(a => a.type === 'gallery').length})`],
              ['before_after', `قبل وبعد (${activities.filter(a => a.type === 'before_after').length})`]
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onFilterChange(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activityFilter === key
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activities.length > 0 && (
            showClearAllConfirm ? (
              <div className="bg-red-950/80 border border-red-800/80 rounded-xl p-1.5 px-3 flex items-center gap-2">
                <span className="text-[11px] text-red-200 font-bold">مسح السجلات المتزامنة؟</span>
                <button
                  type="button"
                  onClick={onConfirmClearAll}
                  disabled={isDeletingActivity}
                  className="bg-red-600 hover:bg-red-500 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-50"
                >
                  نعم
                </button>
                <button
                  type="button"
                  onClick={() => onToggleClearAllConfirm(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onToggleClearAllConfirm(true)}
                className="bg-red-950/40 hover:bg-red-900/60 border border-red-900/40 hover:border-red-600/60 text-red-300 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="مسح سجلات النشاط المتزامنة"
              >
                <Trash2 size={13} />
                <span>مسح الكل</span>
              </button>
            )
          )}
        </div>
      </div>

      {filteredActivities.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center">
          <History size={40} className="text-slate-600 mx-auto mb-3" />
          <h4 className="text-base font-bold text-slate-300 mb-1">لا توجد عمليات مسجلة حالياً</h4>
          <p className="text-xs text-slate-500">
            {activityFilter !== 'all'
              ? 'لا توجد عمليات مسجلة في هذا التصنيف حالياً.'
              : 'تم مسح كافة السجلات، أو لم تُنفَّذ أي عمليات جديدة بعد.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredActivities.map((act) => {
            const isLeads = act.type === 'leads';
            const isGallery = act.type === 'gallery';
            const typeName = isLeads ? 'طلبات العملاء' : isGallery ? 'معرض الصور' : 'قبل وبعد';

            return (
              <div
                key={act.id}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 transition-colors"
              >
                {activityPendingDelete === act.id ? (
                  <div className="bg-red-950/80 border border-red-800/80 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <span className="text-xs text-red-200 font-bold flex items-center gap-1.5">
                      <AlertCircle size={15} className="text-red-400 shrink-0" />
                      <span>تأكيد حذف هذا السجل نهائياً؟</span>
                    </span>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        disabled={isDeletingActivity}
                        onClick={() => onConfirmDelete(act.id)}
                        className="bg-red-600 hover:bg-red-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex-1 sm:flex-none disabled:opacity-50"
                      >
                        نعم، احذف
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(null)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex-1 sm:flex-none"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
                    <div className="flex items-center gap-3.5">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isLeads
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : isGallery
                          ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                          : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                      }`}>
                        {isLeads && <Users size={18} />}
                        {isGallery && <ImagePlus size={18} />}
                        {!isLeads && !isGallery && <ArrowLeftRight size={18} />}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            isLeads
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : isGallery
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                          }`}>
                            {typeName}
                          </span>
                          {act.syncStatus === 'pending' && (
                            <span className="text-[10px] text-amber-400 font-bold">بانتظار المزامنة</span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-slate-200 leading-relaxed">
                          {act.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 bg-slate-950/70 border border-slate-800/80 px-3 py-1.5 rounded-xl font-mono">
                        <Clock size={12} className="text-amber-400" />
                        <span>
                          {act.createdAt?.toDate
                            ? act.createdAt.toDate().toLocaleString('ar-EG')
                            : typeof act.createdAt === 'string'
                            ? new Date(act.createdAt).toLocaleString('ar-EG')
                            : 'الآن'}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={isDeletingActivity}
                        onClick={() => onRequestDelete(act.id || null)}
                        className="bg-red-950/40 hover:bg-red-900/60 border border-red-900/40 hover:border-red-600/60 text-red-400 p-2 rounded-xl transition-all cursor-pointer disabled:opacity-40"
                        title="حذف هذا السجل"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
