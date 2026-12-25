export const stages = ['جديد','تم التواصل','موعد معاينة','تمت المعاينة','عرض سعر','متابعة','تم التعاقد','قيد التنفيذ','تم التسليم','لم يتم التعاقد'] as const;
export type Deal = {
  stage:string; followUp:string; visit:string; notes:string;
  quote:string; contract:string; owner:string; lostReason:string;
  archived:boolean; revision:number;
};
export function initialDeal(status:string):Deal {
  return {stage:status==='closed'?'مغلق سابقًا':status==='contacted'?stages[1]:stages[0],
    followUp:'',visit:'',notes:'',quote:'',contract:'',owner:'',lostReason:'',archived:false,revision:0};
}
export function checkedDeal(input:Deal, current:number):Deal {
  if(input.revision!==current) throw Error('تغير الطلب في نافذة أخرى. أعد فتح التفاصيل.');
  if(![...stages,'مغلق سابقًا'].includes(input.stage)||typeof input.archived!=='boolean')throw Error('مرحلة غير صالحة');
  for(const value of [input.quote,input.contract])
    if(value && !/^\d{1,10}(\.\d{1,2})?$/.test(value))throw Error('راجع المبلغ بالجنيه');
  for(const value of [input.visit,input.followUp])
    if(value && (!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value))throw Error('راجع التاريخ');
  if(input.notes.length>1500||input.owner.length>80||input.lostReason.length>250)throw Error('اختصر الملاحظات');
  return {...input,revision:current+1};
}
export function dealStatus(stage:string){
  return stage==='جديد'?'new':['تم التسليم','لم يتم التعاقد','مغلق سابقًا'].includes(stage)?'closed':'contacted';
}
export function csvCell(value:unknown){
  const s=String(value??'');
  return '"'+(/^\s*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
}

export const WON_STAGES = ['تم التعاقد', 'قيد التنفيذ', 'تم التسليم'] as const;

export function todayIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isFollowUpDue(deal: Deal | undefined, today: string = todayIsoDate()): boolean {
  if (!deal || deal.archived || !deal.followUp) return false;
  if (dealStatus(deal.stage) === 'closed') return false;
  return deal.followUp <= today;
}

export interface CrmPipelineSummary {
  totalActive: number;
  scheduledVisits: number;
  quotedCount: number;
  contractedCount: number;
  contractValueEgp: number;
  dueFollowUps: number;
  conversionRate: number;
}

export function summarizeCrmPipeline(
  rows: readonly { localOnly?: boolean; status: string; deal?: Deal }[],
  today: string = todayIsoDate()
): CrmPipelineSummary {
  const active = rows.filter(r => !r.localOnly && !r.deal?.archived);
  let scheduledVisits = 0;
  let quotedCount = 0;
  let contractedCount = 0;
  let contractValueEgp = 0;
  let dueFollowUps = 0;

  for (const row of active) {
    const deal = row.deal;
    if (!deal) continue;
    if (deal.stage === 'موعد معاينة' || (deal.visit && deal.visit >= today && dealStatus(deal.stage) !== 'closed')) {
      scheduledVisits++;
    }
    if (deal.stage === 'عرض سعر' || (deal.quote && dealStatus(deal.stage) !== 'closed')) {
      quotedCount++;
    }
    if ((WON_STAGES as readonly string[]).includes(deal.stage)) {
      contractedCount++;
      contractValueEgp += Number(deal.contract || 0);
    }
    if (isFollowUpDue(deal, today)) {
      dueFollowUps++;
    }
  }

  const conversionRate = active.length > 0 ? Math.round((contractedCount / active.length) * 100) : 0;
  return {
    totalActive: active.length,
    scheduledVisits,
    quotedCount,
    contractedCount,
    contractValueEgp,
    dueFollowUps,
    conversionRate
  };
}
