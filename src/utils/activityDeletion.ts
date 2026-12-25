import { STORAGE_KEYS } from './gallerySync';

export async function deleteActivities(
  ids: (string | undefined)[], confirmed: ReadonlySet<string>, storage: Storage,
  commit: (keys: string[]) => Promise<void>
) {
  const keys = new Set<string>();
  const read = (key: string): { id?: string }[] => {
    const entries = JSON.parse(storage.getItem(key) ?? '[]');
    if (!Array.isArray(entries)) throw Error('Invalid cache');
    return entries;
  };
  for (const id of ids) {
    if (!id || !confirmed.has(id)) throw Error('Unconfirmed activity');
    keys.add(id);
  }
  if (!keys.size || keys.size > 450) throw Error('Unsupported batch size');
  if (read(STORAGE_KEYS.ACTIVITY_QUEUE).some(t => t.id && keys.has(t.id))) throw Error('Pending sync');
  await commit([...keys]);
  try {
    const retained = read(STORAGE_KEYS.ACTIVITY_LOG).filter(t => !t.id || !keys.has(t.id));
    storage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(retained));
    return true;
  } catch {
    return false;
  }
}
