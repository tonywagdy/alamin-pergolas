import React from 'react';
import {
  ImagePlus,
  Users,
  Clock,
  ArrowLeftRight,
  ArrowUpRight,
  Phone,
  CheckCircle2,
  ArrowRight,
  Calendar,
  MessageCircle,
  ListOrdered,
  History
} from 'lucide-react';
import staticComparison from '../../before-after-static.json';
import { normalizePhone, type AdminLead } from '../../utils/leads';
import { summarizeCrmPipeline } from '../../utils/deals';
import type { AdminTab } from './AdminHeader';

interface AdminDashboardProps {
  activeCloud: AdminLead[];
  newLeadsCount: number;
  allProjectsCount: number;
  firestoreProjectsCount: number;
  onSelectTab: (tab: AdminTab) => void;
  onOpenLeadsWithFilter: (status: 'all' | 'new' | 'contacted' | 'closed', search?: string, dueOnly?: boolean) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  activeCloud,
  newLeadsCount,
  allProjectsCount,
  firestoreProjectsCount,
  onSelectTab,
  onOpenLeadsWithFilter
}) => {
  const crm = summarizeCrmPipeline(activeCloud);

  return (
    <div className="space-y-8">
      {/* Greeting Card */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3.5 py-1.5 rounded-full inline-block mb-3">
            لوحة معلومات شركة الأمين المركزية
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white mb-2">
            مرحباً بك في لوحة الإدارة
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl leading-relaxed">
            متابعة طلبات المعاينة والاستفسارات، إدارة معرض الصور وإعادة ترتيبها بالسحب والإفلات، وتحديث صور قبل وبعد.
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => onSelectTab('gallery')}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-amber-500/20 flex-1 sm:flex-none"
          >
            <ImagePlus size={16} />
            <span>إضافة مشروع جديد</span>
          </button>
          <button
            onClick={() => onSelectTab('leads')}
            className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer border border-slate-700 flex-1 sm:flex-none"
          >
            <Users size={16} />
            <span>عرض الطلبات</span>
          </button>
        </div>
      </div>

      {/* CRM Pipeline Strip */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="font-black text-sm text-white">مؤشرات المبيعات والمتابعة (CRM)</h3>
          {crm.dueFollowUps > 0 && (
            <button
              type="button"
              onClick={() => onOpenLeadsWithFilter('all', '', true)}
              className="text-xs font-black px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 transition-colors cursor-pointer"
            >
              {crm.dueFollowUps} متابعة مستحقة اليوم / متأخرة
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
            <div className="text-[11px] text-slate-400 mb-1">معاينات مجدولة</div>
            <div className="text-xl font-black text-indigo-300">{crm.scheduledVisits}</div>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
            <div className="text-[11px] text-slate-400 mb-1">عروض أسعار</div>
            <div className="text-xl font-black text-amber-300">{crm.quotedCount}</div>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
            <div className="text-[11px] text-slate-400 mb-1">عقود مؤكدة</div>
            <div className="text-xl font-black text-emerald-300">{crm.contractedCount}</div>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
            <div className="text-[11px] text-slate-400 mb-1">إجمالي التعاقدات (ج)</div>
            <div className="text-lg font-black text-emerald-400">{crm.contractValueEgp.toLocaleString('ar-EG')}</div>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-400 mb-1">نسبة التحويل</div>
            <div className="text-xl font-black text-white">{crm.conversionRate}%</div>
          </div>
        </div>
      </div>

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Stat 1: NEW LEADS */}
        <div className="bg-gradient-to-br from-amber-500/20 via-amber-500/5 to-slate-900 border-2 border-amber-500/50 rounded-3xl p-6 shadow-xl shadow-amber-500/10 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600"></div>
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-2 bg-amber-500/20 border border-amber-500/40 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                طلبات جديدة بانتظار الرد
              </span>
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                <Clock size={20} />
              </div>
            </div>
            <div className="text-4xl sm:text-5xl font-black text-white mb-2">{newLeadsCount}</div>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              {newLeadsCount > 0
                ? 'تحتاج تواصل ومتابعة سريعة هاتفياً أو عبر واتساب مع العملاء.'
                : 'لا توجد طلبات جديدة حالياً، تم الرد على كافة الطلبات بنجاح.'}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-amber-500/20 flex items-center justify-between">
            <button
              onClick={() => onOpenLeadsWithFilter('new')}
              className="text-xs font-black text-amber-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>عرض الطلبات الجديدة مباشرة</span>
              <ArrowLeftRight size={13} />
            </button>
            <span className="text-[11px] font-bold text-amber-400/80 bg-amber-950/60 px-2 py-0.5 rounded-lg border border-amber-500/30">
              أولوية قصوى
            </span>
          </div>
        </div>

        {/* Stat 2: TOTAL LEADS */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-slate-400">إجمالي طلبات العملاء</span>
              <div className="w-10 h-10 rounded-2xl bg-slate-800 text-amber-400 flex items-center justify-center border border-slate-700">
                <Users size={20} />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-black text-white mb-2">{activeCloud.length}</div>
            <p className="text-xs text-slate-500">
              كافة استفسارات وطلبات المعاينة التي تم إرسالها من نموذج الموقع.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
            <button
              onClick={() => onOpenLeadsWithFilter('all')}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>فتح جدول الطلبات</span>
              <ArrowUpRight size={14} />
            </button>
            <span className="text-[11px] text-slate-400 font-mono">100% محفوظة</span>
          </div>
        </div>

        {/* Stat 3: CONTACTED LEADS */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-slate-400">تم التواصل معهم</span>
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
                <Phone size={20} />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-black text-white mb-2">
              {activeCloud.filter(l => l.status === 'contacted').length}
            </div>
            <p className="text-xs text-slate-500">
              عملاء تم الاتصال بهم أو إرسال مقايسات وتفاصيل عبر واتساب.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
            <button
              onClick={() => onOpenLeadsWithFilter('contacted')}
              className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>استعراض المتواصل معهم</span>
              <ArrowUpRight size={14} />
            </button>
            <span className="text-[11px] text-slate-500 font-bold">قيد المتابعة</span>
          </div>
        </div>

        {/* Stat 4: CLOSED LEADS */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-slate-400">طلبات مكتملة ومغلقة</span>
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                <CheckCircle2 size={20} />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-black text-white mb-2">
              {activeCloud.filter(l => l.status === 'closed').length}
            </div>
            <p className="text-xs text-slate-500">
              طلبات تم الاتفاق عليها أو إتمام المعاينة والتنفيذ بنجاح.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
            <button
              onClick={() => onOpenLeadsWithFilter('closed')}
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>استعراض الطلبات المكتملة</span>
              <ArrowUpRight size={14} />
            </button>
            <span className="text-[11px] text-slate-500 font-bold">مكتمل</span>
          </div>
        </div>

        {/* Stat 5: GALLERY IMAGES */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-slate-400">صور المعرض الحالية</span>
              <div className="w-10 h-10 rounded-2xl bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20">
                <ImagePlus size={20} />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-black text-white mb-2">{allProjectsCount}</div>
            <p className="text-xs text-slate-500">
              منها {firestoreProjectsCount} صورة مرفوعة حديثاً من اللوحة بترتيب مخصص.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
            <button
              onClick={() => onSelectTab('gallery')}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>إعادة ترتيب المعرض بالسحب</span>
              <ArrowUpRight size={14} />
            </button>
            <span className="text-[11px] text-slate-400 font-mono">سحب وإفلات</span>
          </div>
        </div>

        {/* Stat 6: BEFORE AND AFTER */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-slate-400">مقارنة قبل وبعد</span>
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20">
                <ArrowLeftRight size={20} />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-black text-white mb-2">{1}</div>
            <p className="text-xs text-slate-400 truncate font-semibold" title={staticComparison.title}>
              {staticComparison.title}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
            <button
              onClick={() => onSelectTab('beforeAfter')}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>عرض صور السلايدر</span>
              <ArrowUpRight size={14} />
            </button>
            <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              نشط بالموقع
            </span>
          </div>
        </div>
      </div>

      {/* LAST 5 LEADS */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <Clock size={20} />
            </div>
            <div>
              <h3 className="font-black text-lg text-white">آخر 5 طلبات وصلت للموقع</h3>
              <p className="text-xs text-slate-400">وصول مباشر وفوري لأحدث طلبات المعاينة والاستفسارات الواردة.</p>
            </div>
          </div>

          <button
            onClick={() => onSelectTab('leads')}
            className="bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 px-4 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
          >
            <span>عرض كافة الطلبات ({activeCloud.length})</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {activeCloud.length === 0 ? (
          <div className="py-12 text-center">
            <Users size={36} className="text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-400">لا توجد طلبات واردة حتى الآن</p>
            <p className="text-xs text-slate-500 mt-1">ستظهر هنا تلقائياً عند إرسال أي عميل لطلب معاينة من نموذج الاتصال بالموقع.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeCloud.slice(0, 5).map((lead, idx) => {
              const waText = `أهلاً بك أستاذ ${lead.name}، شركة الأمين للبرجولات تتشرف بالتواصل معك بخصوص طلبك (${lead.service}).`;
              const waLink = `https://wa.me/${normalizePhone(lead.phone).replace(/^0/, '20')}?text=${encodeURIComponent(waText)}`;

              return (
                <div
                  key={lead.rowKey}
                  className="bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all"
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black ${
                      lead.status === 'new'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                        : lead.status === 'contacted'
                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    }`}>
                      #{idx + 1}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-sm text-white">{lead.name}</h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          lead.status === 'new'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                            : lead.status === 'contacted'
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        }`}>
                          {lead.deal?.stage || (lead.status === 'new' ? 'جديد' : lead.status === 'contacted' ? 'تم التواصل' : 'مغلق')}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-400">
                        <span className="text-amber-400 font-bold">{lead.service || 'برجولة خشبية'}</span>
                        <span className="font-mono text-slate-300" dir="ltr">{lead.phone}</span>
                        {lead.city && <span className="text-slate-400">· {lead.city}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end pt-2 md:pt-0 border-t md:border-t-0 border-slate-800">
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                      <Calendar size={13} />
                      <span>
                        {lead.createdAt?.toDate
                          ? lead.createdAt.toDate().toLocaleString('ar-EG')
                          : typeof lead.createdAt === 'string'
                          ? new Date(lead.createdAt).toLocaleString('ar-EG')
                          : 'الآن'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-emerald-600/80 hover:bg-emerald-600 text-white p-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1"
                        title="رد عبر واتساب"
                      >
                        <MessageCircle size={14} />
                      </a>

                      <button
                        onClick={() => onOpenLeadsWithFilter('all', lead.phone || lead.name)}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                      >
                        <span>عرض التفاصيل</span>
                        <ArrowLeftRight size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Action Hub */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => onSelectTab('gallery')}
          className="bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-2xl p-5 cursor-pointer transition-all hover:bg-slate-850 group"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <ListOrdered size={18} />
            </div>
            <h4 className="font-bold text-sm text-white group-hover:text-amber-400 transition-colors">
              ترتيب صور المعرض
            </h4>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            اسحب الصور وأفلتها لتحديد الترتيب الدقيق الذي يظهر للزوار في الصفحة الرئيسية.
          </p>
        </div>

        <div
          onClick={() => onSelectTab('beforeAfter')}
          className="bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-2xl p-5 cursor-pointer transition-all hover:bg-slate-850 group"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
              <ArrowLeftRight size={18} />
            </div>
            <h4 className="font-bold text-sm text-white group-hover:text-amber-400 transition-colors">
              إدارة قبل وبعد
            </h4>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            مراجعة صور المقارنة الثابتة المنشورة حالياً على الموقع قبل وبعد التركيب.
          </p>
        </div>

        <div
          onClick={() => onSelectTab('activity')}
          className="bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-2xl p-5 cursor-pointer transition-all hover:bg-slate-850 group"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <History size={18} />
            </div>
            <h4 className="font-bold text-sm text-white group-hover:text-amber-400 transition-colors">
              سجل النشاط والعمليات
            </h4>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            استعراض جميع التعديلات السابقة المنفذة على الطلبات، المعرض، والمقارنات.
          </p>
        </div>
      </div>
    </div>
  );
};
