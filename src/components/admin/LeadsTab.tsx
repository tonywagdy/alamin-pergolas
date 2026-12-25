import React from 'react';
import {
  Search,
  Users,
  Clock,
  AlertCircle,
  Trash2,
  Phone,
  MessageCircle
} from 'lucide-react';
import { DealEditor, exportLeads } from '../DealEditor';
import { normalizePhone, type AdminLead } from '../../utils/leads';
import { WON_STAGES, isFollowUpDue } from '../../utils/deals';

interface LeadsTabProps {
  scoped: AdminLead[];
  filteredLeads: AdminLead[];
  pageRows: AdminLead[];
  page: number;
  archive: boolean;
  dueFollowUpOnly: boolean;
  leadSearch: string;
  leadStatusFilter: 'all' | 'new' | 'contacted' | 'closed';
  leadIdPendingDelete: string | null;
  deletingLeadId: string | null;
  hasMoreRemoteLeads: boolean;
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (status: 'all' | 'new' | 'contacted' | 'closed') => void;
  onToggleArchive: () => void;
  onToggleDueFollowUp: () => void;
  onPageChange: (page: number) => void;
  onLoadMoreRemote: () => void;
  onUpdateLeadStatus: (leadId: string, status: 'new' | 'contacted' | 'closed') => void;
  onRequestDeleteLead: (leadId: string | null) => void;
  onConfirmDeleteLead: (leadId: string) => void;
  onDealSaved: (stage: string, archived: boolean) => void;
}

export const LeadsTab: React.FC<LeadsTabProps> = ({
  scoped,
  filteredLeads,
  pageRows,
  page,
  archive,
  dueFollowUpOnly,
  leadSearch,
  leadStatusFilter,
  leadIdPendingDelete,
  deletingLeadId,
  hasMoreRemoteLeads,
  onSearchChange,
  onStatusFilterChange,
  onToggleArchive,
  onToggleDueFollowUp,
  onPageChange,
  onLoadMoreRemote,
  onUpdateLeadStatus,
  onRequestDeleteLead,
  onConfirmDeleteLead,
  onDealSaved
}) => {
  const dueCount = scoped.filter(l => !l.localOnly && isFollowUpDue(l.deal)).length;
  const totalContractValue = filteredLeads.reduce(
    (sum, row) =>
      sum +
      (!row.localOnly && (WON_STAGES as readonly string[]).includes(row.deal?.stage || '')
        ? Number(row.deal?.contract || 0)
        : 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Filter & Search Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={leadSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ابحث بالاسم، الهاتف، المنطقة، الخدمة أو المسؤول..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-4 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500 outline-none"
          />
        </div>

        <div className="flex gap-1.5 w-full sm:w-auto overflow-x-auto">
          <button
            onClick={() => onStatusFilterChange('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              leadStatusFilter === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-950 text-slate-400 hover:text-white'
            }`}
          >
            الكل ({scoped.length})
          </button>
          <button
            onClick={() => onStatusFilterChange('new')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              leadStatusFilter === 'new'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-950 text-slate-400 hover:text-white'
            }`}
          >
            جديدة ({scoped.filter(l => l.status === 'new').length})
          </button>
          <button
            onClick={() => onStatusFilterChange('contacted')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              leadStatusFilter === 'contacted'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-950 text-slate-400 hover:text-white'
            }`}
          >
            تم التواصل ({scoped.filter(l => l.status === 'contacted').length})
          </button>
          <button
            onClick={() => onStatusFilterChange('closed')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              leadStatusFilter === 'closed'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-950 text-slate-400 hover:text-white'
            }`}
          >
            مكتملة ({scoped.filter(l => l.status === 'closed').length})
          </button>
        </div>
      </div>

      <div className="flex gap-3 items-center flex-wrap text-xs text-amber-300">
        <button
          type="button"
          onClick={onToggleArchive}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 cursor-pointer"
        >
          {archive ? 'عودة للطلبات النشطة' : 'الأرشيف'}
        </button>
        {!archive && (
          <button
            type="button"
            onClick={onToggleDueFollowUp}
            className={`px-3 py-1.5 rounded-xl border cursor-pointer font-bold transition-colors ${
              dueFollowUpOnly
                ? 'bg-rose-500/20 border-rose-500/60 text-rose-200'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-rose-500/40'
            }`}
          >
            متابعات مستحقة ({dueCount})
          </button>
        )}
        <button
          type="button"
          onClick={() => exportLeads(filteredLeads)}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 cursor-pointer"
        >
          تصدير النتائج السحابية CSV
        </button>
        <div className="flex items-center gap-2 mr-auto">
          <button
            type="button"
            disabled={!page}
            onClick={() => onPageChange(page - 1)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 disabled:opacity-40 cursor-pointer"
          >
            السابق
          </button>
          <span className="text-slate-300 font-mono">
            {page + 1} / {Math.max(1, Math.ceil(filteredLeads.length / 25))}
          </span>
          <button
            type="button"
            disabled={(page + 1) * 25 >= filteredLeads.length}
            onClick={() => onPageChange(page + 1)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 disabled:opacity-40 cursor-pointer"
          >
            التالي
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>
          تعاقدات النتائج السحابية بالجنيه · <strong className="text-emerald-400">{totalContractValue.toLocaleString('ar-EG')}</strong>
        </span>
        {hasMoreRemoteLeads && (
          <button
            type="button"
            onClick={onLoadMoreRemote}
            className="text-amber-300 hover:text-amber-200 underline font-bold cursor-pointer"
          >
            تحميل المزيد من الخادم
          </button>
        )}
      </div>

      {/* Leads List */}
      {filteredLeads.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">
          <Users size={40} className="text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-300 mb-1">لا توجد طلبات مطابقة</h3>
          <p className="text-xs text-slate-500">
            {leadSearch || dueFollowUpOnly
              ? 'جرب تعديل كلمات البحث أو إلغاء الفلاتر النشطة'
              : 'ستظهر هنا كافة طلبات المعاينة والاستفسارات التي يرسلها العملاء'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pageRows.map((lead) => {
            const waReplyText = `أهلاً بك أستاذ ${lead.name}، معك م/ شركة الأمين للبرجولات بخصوص طلبك (${lead.service}). يشرفنا خدمتك وتحديد موعد المعاينة.`;
            const waUrl = `https://wa.me/${normalizePhone(lead.phone).replace(/^0/, '20')}?text=${encodeURIComponent(waReplyText)}`;

            return (
              <div
                key={lead.rowKey}
                className={`bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between transition-all ${
                  lead.status === 'new'
                    ? 'border-amber-500/50 shadow-lg shadow-amber-500/5 bg-amber-500/[0.02]'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-black text-base text-white">{lead.name}</h4>
                      <span className="text-xs text-amber-400 font-bold block mt-0.5">
                        {lead.service || 'برجولة خشبية'}
                      </span>
                    </div>

                    {lead.localOnly && (
                      <span className="text-xs text-amber-300">نسخة محلية قديمة · للقراءة فقط</span>
                    )}
                    <select
                      disabled={lead.localOnly || !!lead.deal || !!deletingLeadId}
                      title={
                        lead.deal
                          ? 'تتحدّث الحالة تلقائياً من مرحلة المتابعة في «تفاصيل المتابعة»'
                          : lead.localOnly
                          ? 'نسخة محلية قديمة للقراءة فقط'
                          : 'تحديث حالة الطلب'
                      }
                      value={lead.status || 'new'}
                      onChange={(e) => onUpdateLeadStatus(lead.id!, e.target.value as 'new' | 'contacted' | 'closed')}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border outline-none ${
                        lead.localOnly || lead.deal || deletingLeadId ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'
                      } ${
                        lead.status === 'new'
                          ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                          : lead.status === 'contacted'
                          ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                          : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      }`}
                    >
                      <option value="new" className="bg-slate-900 text-white">جديد (لم يتم الرد)</option>
                      <option value="contacted" className="bg-slate-900 text-white">تم التواصل</option>
                      <option value="closed" className="bg-slate-900 text-white">مكتمل ومغلق</option>
                    </select>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5 flex items-center justify-between text-xs">
                    <span className="text-slate-400">رقم الهاتف:</span>
                    <span className="font-mono font-bold text-slate-200" dir="ltr">{lead.phone}</span>
                  </div>

                  {lead.city && <p className="text-xs text-slate-300">منطقة التنفيذ: {lead.city}</p>}
                  {lead.landingPage && (
                    <p className="text-xs text-slate-400">
                      صفحة الطلب: {lead.landingPage === 'roof' ? 'برجولات روف' : lead.landingPage === 'garden' ? 'برجولات حدائق' : 'الرئيسية'}
                    </p>
                  )}

                  {lead.message && (
                    <div className="bg-slate-950/40 border border-slate-800/60 rounded-xl p-3 text-xs text-slate-300 leading-relaxed">
                      <span className="text-slate-500 block text-[10px] mb-1 font-bold">ملاحظات العميل:</span>
                      {lead.message}
                    </div>
                  )}

                  <div className="text-[10px] text-slate-500 flex items-center gap-1.5">
                    <Clock size={12} />
                    <span>
                      {lead.createdAt?.toDate
                        ? lead.createdAt.toDate().toLocaleString('ar-EG')
                        : typeof lead.createdAt === 'string'
                        ? new Date(lead.createdAt).toLocaleString('ar-EG')
                        : 'الآن'}
                    </span>
                  </div>
                </div>

                <DealEditor lead={lead} onSaved={onDealSaved} />

                {!lead.localOnly && leadIdPendingDelete === lead.id ? (
                  <div className="pt-3 mt-3 border-t border-red-900/60 flex flex-col gap-2 bg-red-950/40 p-3 rounded-xl border border-red-900/50">
                    <div className="flex items-center gap-2 text-xs font-bold text-red-200">
                      <AlertCircle size={15} className="text-red-400 shrink-0" />
                      <span>تأكيد حذف طلب {lead.name} نهائياً؟</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        disabled={!!deletingLeadId}
                        onClick={() => onConfirmDeleteLead(lead.id!)}
                        className="bg-red-600 hover:bg-red-500 active:bg-red-700 text-white py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all flex-1 cursor-pointer shadow-md shadow-red-950"
                      >
                        <Trash2 size={13} />
                        <span>{deletingLeadId === lead.id ? 'بانتظار تأكيد الخادم...' : 'نعم، حذف نهائي'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!!deletingLeadId}
                        onClick={() => onRequestDeleteLead(null)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 px-3 rounded-lg text-xs font-bold transition-all flex-1 cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-4 mt-4 border-t border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <a
                        href={`tel:${lead.phone}`}
                        className="bg-[#143d6a] hover:bg-[#1a4f8a] text-white p-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-colors flex-1"
                        title="اتصال هاتفي مباشر"
                      >
                        <Phone size={14} />
                        <span>اتصال</span>
                      </a>

                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-emerald-600 hover:bg-emerald-500 text-white p-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-colors flex-1"
                        title="رد فوري عبر واتساب"
                      >
                        <MessageCircle size={14} />
                        <span>واتساب</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      disabled={lead.localOnly || !!deletingLeadId}
                      onClick={() => onRequestDeleteLead(lead.id!)}
                      className={`bg-red-950/40 hover:bg-red-900/60 text-red-400 p-2.5 rounded-xl transition-colors border border-red-900/40 hover:border-red-600/60 ${
                        lead.localOnly || deletingLeadId ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                      title="حذف هذا الطلب"
                    >
                      <Trash2 size={15} />
                    </button>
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
