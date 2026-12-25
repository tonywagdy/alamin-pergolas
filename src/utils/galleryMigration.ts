import type { Project } from '../types';
import { mediaPaths, prepareMedia } from './galleryMedia';
import { migrationInventory } from './migrationInventory';

export interface MigratedMediaRecord {
  image: string;
  thumbnailUrl: string;
  firebaseStoragePath: string;
}

export interface MigrationProgress {
  completed: number;
  total: number;
  currentId?: string;
}

export interface MigrationResult {
  migrated: string[];
  failed: { id: string; reason: string }[];
  stopped: boolean;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([a-zA-Z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match || match[2].length % 4 !== 0) {
    throw new Error('Invalid image data URL');
  }
  const mime = match[1];
  const binary = atob(match[2]);
  if (!binary.length || binary.length > 5 * 1024 * 1024) {
    throw new Error('Image size outside allowed bounds');
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function buildMigrationBackup(projects: readonly Project[]) {
  const inventory = migrationInventory(
    projects.map(p => ({
      id: String(p.id),
      image: p.image || '',
      firebaseStoragePath: p.firebaseStoragePath
    }))
  );
  const candidateIds = new Set(inventory.candidates.map(c => c.id));
  const items = projects
    .filter(p => candidateIds.has(String(p.id)))
    .map(p => ({
      id: String(p.id),
      title: p.title,
      category: p.category,
      order: typeof p.order === 'number' ? p.order : 0,
      image: p.image
    }));
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    count: items.length,
    items
  };
}

export async function migrateLegacyGalleryItems(
  items: readonly { id: string; image: string }[],
  deps: {
    uploadPair: (id: string, blob: Blob) => Promise<MigratedMediaRecord>;
    updateDoc: (id: string, media: MigratedMediaRecord) => Promise<void>;
    onProgress?: (progress: MigrationProgress) => void;
    shouldStop?: () => boolean;
  }
): Promise<MigrationResult> {
  const migrated: string[] = [];
  const failed: { id: string; reason: string }[] = [];
  let stopped = false;

  for (let i = 0; i < items.length; i++) {
    if (deps.shouldStop?.()) {
      stopped = true;
      break;
    }
    const item = items[i];
    deps.onProgress?.({ completed: i, total: items.length, currentId: item.id });
    try {
      const expected = mediaPaths(item.id);
      const blob = dataUrlToBlob(item.image);
      const media = await deps.uploadPair(item.id, blob);
      if (
        !media.image.startsWith('https://') ||
        !media.thumbnailUrl.startsWith('https://') ||
        media.firebaseStoragePath !== expected.full
      ) {
        throw new Error('Unverified storage URLs');
      }
      await deps.updateDoc(item.id, media);
      migrated.push(item.id);
    } catch (err) {
      failed.push({
        id: item.id,
        reason: err instanceof Error ? err.message : 'Migration error'
      });
    }
  }

  deps.onProgress?.({ completed: migrated.length + failed.length, total: items.length });
  return { migrated, failed, stopped };
}

export async function runAdminGalleryMigration(
  projects: readonly Project[],
  options: {
    onProgress?: (progress: MigrationProgress) => void;
    shouldStop?: () => boolean;
  } = {}
): Promise<MigrationResult> {
  const backup = buildMigrationBackup(projects);
  if (!backup.items.length) {
    return { migrated: [], failed: [], stopped: false };
  }
  const [{ app, db }, { getStorage, ref, uploadBytes, getDownloadURL }, { doc, setDoc, serverTimestamp }] =
    await Promise.all([
      import('../firebase'),
      import('firebase/storage'),
      import('firebase/firestore')
    ]);
  const store = getStorage(app);

  return migrateLegacyGalleryItems(backup.items, {
    onProgress: options.onProgress,
    shouldStop: options.shouldStop,
    uploadPair: (id, blob) =>
      prepareMedia(id, blob, async (path, file) => {
        const result = await uploadBytes(ref(store, path), file, { contentType: file.type });
        return getDownloadURL(result.ref);
      }),
    updateDoc: async (id, media) => {
      await setDoc(
        doc(db, 'gallery', id),
        {
          image: media.image,
          thumbnailUrl: media.thumbnailUrl,
          firebaseStoragePath: media.firebaseStoragePath,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    }
  });
}
