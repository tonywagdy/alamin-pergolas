import React, { useState } from 'react';
import type { AdminLead } from '../utils/leads';
import { initialDeal, stages, checkedDeal, dealStatus, csvCell, isFollowUpDue, type Deal } from '../utils/deals';

interface DealEditorProps {
  lead: AdminLead;
  onSaved?: (stage: string, archived: boolean) => void;
}

export function DealEditor({ lead, onSaved }: DealEditorProps) {
  const [draft, setDraft] = useState<Deal | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  if (lead.localOnly) return null;
  const current = lead.deal || initialDeal(lead.status);
  const dueNow = isFollowUpDue(lead.deal);

  async function save(value: Deal) {
    if (busy) return;
    setBusy(true);
    setMessage('بانتظار تأكيد الحفظ');
    try {
      const [{ db }, { doc, runTransaction, serverTimestamp }] = await Promise.all([
        import('../firebase'),
        import('firebase/firestore')
      ]);
      const ref = doc(db, 'leads', lead.id);
      await runTransaction(db, async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists() || snap.data().status !== lead.status) {
          throw Error('تغير الطلب. أعد فتح التفاصيل.');
        }
        const deal = checkedDeal(value, snap.data().deal?.revision ?? 0);
        tx.update(ref, { deal, status: dealStatus(deal.stage), updatedAt: serverTimestamp() });
      });
      setDraft(null);
      setMessage('تم حفظ المتابعة');
      onSaved?.(value.stage, value.archived);
    } catch (err) {
      const text = err instanceof Error ? err.message : '';
      setMessage(/^[\u0600-\u06ff]/.test(text) ? text : 'تعذر الحفظ. راجع الاتصال وحاول تاني.');
    } finally {
      setBusy(false);
    }
  }

  const fields = [
    ['visit', 'المعاينة', 'date'],
    ['followUp', 'المتابعة القادمة', 'date'],
    ['owner', 'المسؤول', 'text'],
    ['quote', 'عرض السعر بالجنيه', 'text'],
    ['contract', 'قيمة التعاقد بالجنيه', 'text'],
    ['notes', 'ملاحظات داخلية', 'text'],
    ['lostReason', 'سبب عدم التعاقد', 'text']
  ] as const;

  return (
    <section className="my-3 space-y-2 text-xs text-slate-200 border-t border-slate-800/70 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-200 font-bold">
            {current.stage}
          </span>
          {current.followUp && (
            <span className={`px-2 py-0.5 rounded-md font-bold ${
              dueNow
                ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300'
                : 'bg-sky-500/15 border border-sky-500/30 text-sky-300'
            }`}>
              متابعة {current.followUp}
            </span>
          )}
          {current.visit && (
            <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-bold">
              معاينة {current.visit}
            </span>
          )}
          {current.quote && (
            <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
              عرض {Number(current.quote).toLocaleString('ar-EG')} ج
            </span>
          )}
          {current.contract && (
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
              تعاقد {Number(current.contract).toLocaleString('ar-EG')} ج
            </span>
          )}
        </div>
        {!draft && (
          <button
            type="button"
            className="text-amber-300 hover:text-amber-200 underline font-bold cursor-pointer"
            onClick={() => {
              setMessage('');
              setDraft(current);
            }}
          >
            تفاصيل المتابعة
          </button>
        )}
      </div>

      {!draft && (current.owner || current.notes) && (
        <div className="text-[11px] text-slate-400 space-y-0.5">
          {current.owner && <p>المسؤول: <span className="text-slate-200 font-semibold">{current.owner}</span></p>}
          {current.notes && <p className="line-clamp-2">ملاحظة: {current.notes}</p>}
        </div>
      )}

      {draft && (
        <fieldset disabled={busy} className="space-y-2 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
          <label className="block text-[11px] text-slate-300 font-bold">
            مرحلة الطلب
            <select
              className="mt-1 block w-full bg-slate-800 border border-slate-700 p-2 rounded-lg text-white outline-none focus:border-amber-500"
              value={draft.stage}
              onChange={e => setDraft({ ...draft, stage: e.target.value })}
            >
              {[...stages, ...(current.stage === 'مغلق سابقًا' ? [current.stage] : [])].map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {fields.map(([key, label, type]) => (
            <label className="block text-[11px] text-slate-300 font-bold" key={key}>
              {label}
              <input
                className="mt-1 block w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-white outline-none focus:border-amber-500"
                type={type}
                value={draft[key]}
                onChange={e => setDraft({ ...draft, [key]: e.target.value })}
              />
            </label>
          ))}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => save(draft)}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
            >
              حفظ المتابعة
            </button>
            <button
              type="button"
              onClick={() => save({ ...draft, archived: !current.archived })}
              className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
            >
              {current.archived ? 'استرجاع' : 'أرشفة'}
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setMessage('');
              }}
              className="bg-slate-900 hover:bg-slate-800 text-slate-400 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </fieldset>
      )}
      {message && <span role="status" className="block text-[11px] text-amber-300 font-bold">{message}</span>}
    </section>
  );
}

export function exportLeads(rows: AdminLead[]) {
  const lines = [
    ['اسم العميل', 'الهاتف', 'المنطقة', 'الخدمة', 'المصدر', 'المرحلة', 'المسؤول', 'المعاينة', 'المتابعة', 'العرض', 'التعاقد', 'ملاحظات'],
    ...rows.filter(r => !r.localOnly).map(r => [
      r.name,
      r.phone,
      r.city,
      r.service,
      r.landingPage,
      r.deal?.stage || initialDeal(r.status).stage,
      r.deal?.owner,
      r.deal?.visit,
      r.deal?.followUp,
      r.deal?.quote,
      r.deal?.contract,
      r.deal?.notes
    ])
  ];
  const url = URL.createObjectURL(
    new Blob(['\ufeff' + lines.map(row => row.map(csvCell).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8'
    })
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'leads.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
