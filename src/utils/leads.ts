import type { Lead } from '../types';
export const LEAD_SERVICES = [
  "برجولة حديقة وفلل",
  "برجولة روف وأسطح",
  "سقف ديكوري وتجاليد حوائط",
  "أعمال خشبية وبوابات مخصصة",
  "صيانة وتجديد برجولة قديمة",
] as const;

export type LeadForm = {
  name: string;
  phone: string;
  service: string;
  city: string;
  message: string;
};

export function normalizePhone(value: string): string {
  let phone = value
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[\s()+-]/g, "");
  if (phone.startsWith("0020")) phone = phone.slice(4);
  else if (phone.startsWith("20")) phone = phone.slice(2);
  if (/^1[0125]\d{8}$/.test(phone)) phone = "0" + phone;
  return phone;
}

export function validateLead(input: LeadForm): {
  data?: LeadForm;
  error?: string;
} {
  const data = {
    name: input.name.trim(),
    phone: normalizePhone(input.phone),
    service: input.service,
    city: input.city.trim(),
    message: input.message.trim(),
  };
  if (data.name.length < 2 || data.name.length > 80)
    return { error: "اكتب اسمًا من حرفين إلى 80 حرفًا." };
  if (!/^01[0125]\d{8}$/.test(data.phone))
    return { error: "اكتب رقم موبايل مصري صحيحًا، مثل 01012345678." };
  if (!(LEAD_SERVICES as readonly string[]).includes(data.service))
    return { error: "اختر الخدمة المطلوبة من القائمة." };
  if (data.city.length < 2 || data.city.length > 80)
    return { error: "اكتب منطقة التنفيذ أو المحافظة." };
  if (data.message.length > 1500)
    return { error: "التفاصيل يجب ألا تزيد عن 1500 حرف." };
  return { data };
}

// A timeout does not cancel a Firestore write. Keep and await the SAME promise
// on retry so an uncertain network result never creates a duplicate lead.
export async function awaitLeadConfirmation<T>(
  write: Promise<T>,
  timeoutMs = 12000,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await Promise.race([
      write,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("confirmation-timeout")),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer!);
  }
}
export function withLeadDocumentId<T extends object>(id: string, data: T) {
  return { ...data, id };
}
export async function finishLeadDeletion(
  remote: Promise<void>,
  removeLocal: () => void,
): Promise<boolean> {
  await remote;
  try {
    removeLocal();
    return true;
  } catch {
    return false;
  }
}
export function retainPendingLead<T extends { id: string }>(
  items: T[],
  pending: T | null,
): T[] {
  if (!pending) return items;
  const index = items.findIndex(item => item.id === pending.id);
  if (index === -1) return [pending, ...items];
  return items.flatMap((item, i) =>
    i === index ? [pending] : item.id === pending.id ? [] : [item]
  );
}
export function mergeLeadItems<T extends { id?: string }>(
  remote: T[],
  local: T[],
): T[] {
  return [
    ...remote,
    ...local.filter(
      (item) => !item.id || !remote.some((entry) => entry.id === item.id),
    ),
  ];
}
export type AdminLead = Lead & { localOnly: boolean; rowKey: string };

export function adminRows(remote: Lead[], stored: unknown): AdminLead[] {
  const cloud = remote.map(row => ({ ...row, localOnly: false, rowKey: 'cloud:' + row.id }));
  const local: AdminLead[] = [];
  if (Array.isArray(stored)) stored.forEach((row, index) => {
    if (!row || typeof row.name !== 'string' || typeof row.phone !== 'string') return;
    const str = (v: unknown) => typeof v === 'string' ? v : '';
    local.push({
      id: str(row.id), name: row.name, phone: row.phone, service: str(row.service),
      message: str(row.message), city: str(row.city), createdAt: str(row.createdAt),
      status: row.status === 'closed' || row.status === 'contacted' ? row.status : 'new',
      localOnly: true, rowKey: 'legacy:' + index
    });
  });
  return mergeLeadItems<AdminLead>(cloud, local);
}

export function matchesLeadQuery(lead: AdminLead, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const fields = [
    lead.name,
    lead.phone,
    lead.city,
    lead.service,
    lead.message,
    lead.deal?.owner,
    lead.deal?.stage,
    lead.deal?.notes
  ];
  return fields.some(v => typeof v === 'string' && v.toLowerCase().includes(q));
}
