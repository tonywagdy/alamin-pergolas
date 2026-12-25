import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { deleteActivities } from '../utils/activityDeletion';
import {
  adminRows,
  finishLeadDeletion,
  retainPendingLead,
  withLeadDocumentId,
  matchesLeadQuery,
  type AdminLead
} from '../utils/leads';
import { isFollowUpDue } from '../utils/deals';
import { compressImage, CompressionResult } from '../utils/imageCompressor';
import {
  initializeGallerySync,
  subscribeToSyncState,
  subscribeToGalleryUpdates,
  getCurrentSyncState,
  resolveProjectsImages,
  enqueueNewUpload,
  enqueueReorder,
  enqueueDelete,
  enqueueLocalActivity,
  runSyncQueue,
  reconcileGalleryItems,
  getLocalGallery,
  saveLocalGallery,
  getLocalOrder,
  saveLocalOrder,
  getLocalDeletedStaticIds,
  saveLocalDeletedStaticIds,
  getLocalActivities,
  saveLocalActivities,
  STORAGE_KEYS,
  SyncState
} from '../utils/gallerySync';
import { db, auth } from '../firebase';
import {
  collection,
  serverTimestamp,
  onSnapshot,
  query,
  orderBy,
  limit,
  runTransaction,
  deleteDoc,
  doc,
  writeBatch
} from 'firebase/firestore';
import {
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { Lead, Project, ActivityLogItem } from '../types';
import { PROJECTS } from '../data';
import { verifyAdminAccess } from '../utils/adminAuth';
import { AdminLogin } from './admin/AdminLogin';
import { AdminHeader, type AdminTab } from './admin/AdminHeader';
import { AdminDashboard } from './admin/AdminDashboard';
import { LeadsTab } from './admin/LeadsTab';
import { GalleryTab } from './admin/GalleryTab';
import { BeforeAfterTab } from './admin/BeforeAfterTab';
import { ActivityLogTab } from './admin/ActivityLogTab';

const AUTHORIZED_ADMIN_EMAIL = 'twagdy067@gmail.com';
const INITIAL_LEADS_FETCH_LIMIT = 250;
const GALLERY_FETCH_LIMIT = 200;
const ACTIVITY_FETCH_LIMIT = 450;

interface AdminPortalProps {
  onBackToPublicSite: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onBackToPublicSite }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // Leads state
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [leadsFetchLimit, setLeadsFetchLimit] = useState(INITIAL_LEADS_FETCH_LIMIT);
  const [remoteLeadsCount, setRemoteLeadsCount] = useState(0);
  const [archive, setArchive] = useState(false);
  const [dueFollowUpOnly, setDueFollowUpOnly] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState<'all' | 'new' | 'contacted' | 'closed'>('all');

  // Local-First Sync State
  const [syncState, setSyncState] = useState<SyncState>(getCurrentSyncState());

  // Gallery state
  const [firestoreProjects, setFirestoreProjects] = useState<Project[]>(() => getLocalGallery());
  const [deletedStaticIds, setDeletedStaticIds] = useState<number[]>(() => getLocalDeletedStaticIds());
  const [customOrderIds, setCustomOrderIds] = useState<string[]>(() => getLocalOrder());
  const [galleryCategoryFilter, setGalleryCategoryFilter] = useState('الكل');
  const [draggedProjectIndex, setDraggedProjectIndex] = useState<number | null>(null);
  const [dragOverProjectIndex, setDragOverProjectIndex] = useState<number | null>(null);

  // Activity Log state
  const [activities, setActivities] = useState<ActivityLogItem[]>(() => getLocalActivities());
  const [activityFilter, setActivityFilter] = useState<'all' | 'leads' | 'gallery' | 'before_after'>('all');

  // Gallery Upload form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('برجولات حدائق');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState<string>('');
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressedBlob, setCompressedBlob] = useState<Blob | null>(null);
  const [compressionInfo, setCompressionInfo] = useState<{
    originalSizeKb: number;
    compressedSizeKb: number;
    savingsPercent: number;
  } | null>(null);

  // In-App Action Confirmations & Toasts
  const [leadIdPendingDelete, setLeadIdPendingDelete] = useState<string | null>(null);
  const pendingDeletionRef = useRef<AdminLead | null>(null);
  const [deletingLeadId, setDeletingLeadId] = useState<string | null>(null);

  const [galleryItemPendingDelete, setGalleryItemPendingDelete] = useState<string | number | null>(null);
  const [activityPendingDelete, setActivityPendingDelete] = useState<string | null>(null);
  const [showClearAllActivitiesConfirm, setShowClearAllActivitiesConfirm] = useState(false);
  const confirmedActivities = useRef(new Set<string>());
  const deletingActivities = useRef(false);
  const [isDeletingActivity, setIsDeletingActivity] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage((curr) => (curr?.text === text ? null : curr));
    }, 4000);
  };

  // Monitor auth state (supports Firebase Custom Claims + legacy verified admin fallback)
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        if (active) {
          setAuthLoading(false);
          setUser(null);
        }
        return;
      }
      void verifyAdminAccess(currentUser).then((allowed) => {
        if (!active) return;
        setAuthLoading(false);
        if (allowed) {
          setUser(currentUser);
          setAuthError(null);
        } else {
          setUser(null);
          setAuthError(`عذراً، البريد (${currentUser.email}) غير مصرح له بالدخول. الدخول مقتصر على حسابات الإدارة المعتمدة.`);
          signOut(auth);
        }
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Bounded leads listener (re-subscribes if user loads more remote leads)
  useEffect(() => {
    if (!user) {
      setLeads([]);
      setRemoteLeadsCount(0);
      return;
    }

    const qLeads = query(collection(db, 'leads'), orderBy('createdAt', 'desc'), limit(leadsFetchLimit));
    let cloudRows: Lead[] = [];
    const refreshLeads = () => {
      let cached: unknown = [];
      try { cached = JSON.parse(localStorage.getItem('alamin_local_leads') || '[]'); }
      catch { /* Keep malformed data intact for manual recovery. */ }
      setLeads(retainPendingLead(adminRows(cloudRows, cached), pendingDeletionRef.current));
    };
    const storageChanged = (event: StorageEvent) => {
      if (event.key === 'alamin_local_leads' || event.key === null) refreshLeads();
    };
    window.addEventListener('storage', storageChanged);
    const unsubLeads = onSnapshot(qLeads, snapshot => {
      cloudRows = snapshot.docs.map(d => withLeadDocumentId(d.id, d.data() as Lead));
      setRemoteLeadsCount(cloudRows.length);
      refreshLeads();
    }, () => {
      cloudRows = [];
      setRemoteLeadsCount(0);
      refreshLeads();
      showToast('تعذر قراءة الطلبات من الخادم', 'error');
    });

    return () => {
      window.removeEventListener('storage', storageChanged);
      unsubLeads();
    };
  }, [user, leadsFetchLimit]);

  // Gallery, deleted static IDs, activity log, and custom order listeners
  useEffect(() => {
    if (!user) {
      setActivities([]);
      confirmedActivities.current.clear();
      return;
    }

    let revision = 0;
    const applyResolvedGallery = async (projects: Project[]) => {
      const current = ++revision;
      const resolved = await resolveProjectsImages(projects);
      if (revision === current) setFirestoreProjects(resolved);
    };
    const stopSync = initializeGallerySync();
    const unsubSync = subscribeToSyncState(setSyncState);
    const unsubLocal = subscribeToGalleryUpdates(applyResolvedGallery);
    applyResolvedGallery(getLocalGallery());

    const qGallery = query(collection(db, 'gallery'), limit(GALLERY_FETCH_LIMIT));
    const unsubGallery = onSnapshot(qGallery, { includeMetadataChanges: true }, (snapshot) => {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      const remoteItems: Project[] = snapshot.docs.map(docSnap => {
        const data = docSnap.data() as any;
        return {
          ...data,
          id: docSnap.id,
          isFirestore: true,
          syncStatus: 'synced',
          image: data.image || '',
          order: typeof data.order === 'number' ? data.order : undefined
        };
      });

      const localItems = getLocalGallery();
      const reconciled = reconcileGalleryItems(remoteItems, localItems);
      saveLocalGallery(reconciled);
      applyResolvedGallery(reconciled);
    }, (err) => {
      console.warn('[Gallery] Firestore listener notice (quota or offline - preserving local):', err);
      applyResolvedGallery(getLocalGallery());
    });

    const qDeleted = query(collection(db, 'deleted_static_images'));
    const unsubDeleted = onSnapshot(qDeleted, (snapshot) => {
      const ids = snapshot.docs.map(docSnap => Number(docSnap.id));
      setDeletedStaticIds(ids);
      saveLocalDeletedStaticIds(ids);
    }, (err) => {
      console.warn('Deleted images fetch notice:', err);
      setDeletedStaticIds(getLocalDeletedStaticIds());
    });

    const qActivity = query(collection(db, 'activity_log'), limit(ACTIVITY_FETCH_LIMIT));
    const unsubActivity = onSnapshot(qActivity, { includeMetadataChanges: true }, (snapshot) => {
      const remoteItems: ActivityLogItem[] = snapshot.docs.map(docSnap => ({
        ...(docSnap.data() as ActivityLogItem),
        id: docSnap.id
      }));
      confirmedActivities.current = new Set(
        snapshot.metadata.fromCache
          ? []
          : snapshot.docs.filter(d => !d.metadata.hasPendingWrites).map(d => d.id)
      );

      const localItems = getLocalActivities();
      const map = new Map<string, ActivityLogItem>();
      remoteItems.forEach(item => { if (item.id) map.set(item.id, { ...item, syncStatus: 'synced' }); });
      localItems.forEach(item => {
        if (item.id && !map.has(item.id) && (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites || item.syncStatus !== 'synced')) {
          map.set(item.id, item);
        }
      });

      const merged = Array.from(map.values()).sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });

      setActivities(merged);
      saveLocalActivities(merged);
    }, (err) => {
      confirmedActivities.current.clear();
      console.warn('Activity log fetch notice:', err);
      setActivities(getLocalActivities());
    });

    const unsubOrder = onSnapshot(doc(db, 'gallery_order', 'main'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (Array.isArray(data.orderIds)) {
          const queue = localStorage.getItem(STORAGE_KEYS.REORDER_QUEUE);
          if (!queue) {
            setCustomOrderIds(data.orderIds);
            saveLocalOrder(data.orderIds);
          }
        }
      }
    }, (err) => {
      console.warn('Gallery order fetch notice:', err);
      const localOrder = getLocalOrder();
      if (localOrder.length > 0) setCustomOrderIds(localOrder);
    });

    return () => {
      revision++;
      stopSync();
      unsubSync();
      unsubLocal();
      unsubGallery();
      unsubDeleted();
      unsubActivity();
      unsubOrder();
    };
  }, [user]);

  // Auth Handlers
  const handleLogin = async () => {
    setAuthError(null);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      if (!(await verifyAdminAccess(result.user))) {
        setAuthError(`الحساب (${result.user.email}) غير مصرح له بصلاحيات الإدارة.`);
        await signOut(auth);
      }
    } catch (error: any) {
      console.error('Admin login error:', error);
      setAuthError(error.message || 'فشل تسجيل الدخول. يرجى المحاولة مجدداً.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Activity Logger Helper
  const logActivity = async (type: 'leads' | 'gallery' | 'before_after', description: string) => {
    const newLogItem = enqueueLocalActivity(type, description);
    setActivities(prev => [newLogItem, ...prev.filter(a => a.id !== newLogItem.id)]);
  };

  // Activity Log deletion actions
  const removeActivities = async (ids: (string | undefined)[]) => {
    if (deletingActivities.current || !ids.length) return;
    deletingActivities.current = true;
    setIsDeletingActivity(true);
    setActivityPendingDelete(null);
    setShowClearAllActivitiesConfirm(false);
    try {
      const cleaned = await deleteActivities(ids, confirmedActivities.current, localStorage, async keys => {
        const batch = writeBatch(db);
        keys.forEach(id => batch.delete(doc(db, 'activity_log', id)));
        await batch.commit();
      });
      if (!cleaned) {
        showToast('تم الحذف من الخادم وتعذر تنظيف السجل المحلي', 'error');
        return;
      }
      const removed = new Set(ids);
      setActivities(prev => prev.filter(item => !removed.has(item.id)));
      showToast('تم تأكيد حذف السجلات المحددة', 'success');
    } catch {
      showToast(ids.length > 450 ? 'اختر 450 سجلًا أو أقل' : 'تعذر تأكيد الحذف. تحقق من الاتصال واكتمال المزامنة', 'error');
    } finally {
      deletingActivities.current = false;
      setIsDeletingActivity(false);
    }
  };

  const handleDeleteActivity = (id?: string) => removeActivities([id]);

  const handleClearAllActivities = () => {
    const confirmedIds = activities
      .map(item => item.id)
      .filter((id): id is string => Boolean(id && confirmedActivities.current.has(id)))
      .slice(0, 450);
    if (!confirmedIds.length) {
      setShowClearAllActivitiesConfirm(false);
      showToast('لا توجد سجلات متزامنة جاهزة للحذف بعد. انتظر اكتمال المزامنة.', 'error');
      return;
    }
    void removeActivities(confirmedIds);
  };

  // Lead Actions
  const handleUpdateLeadStatus = async (leadId: string, newStatus: 'new' | 'contacted' | 'closed') => {
    const targetLead = leads.find(l => l.id === leadId);
    if (!leadId || !targetLead || targetLead.localOnly || deletingLeadId) return;
    const statusLabels: Record<string, string> = {
      new: 'جديد (لم يتم الرد)',
      contacted: 'تم التواصل',
      closed: 'مكتمل ومغلق'
    };
    try {
      const ref = doc(db, 'leads', leadId);
      await runTransaction(db, async tx => {
        const snapshot = await tx.get(ref);
        const current = snapshot.data();
        if (!current || current.deal || current.status !== targetLead.status) throw Error('Stale lead');
        tx.update(ref, { status: newStatus, updatedAt: serverTimestamp() });
      });
      void logActivity('leads', `تغيير حالة طلب إلى: ${statusLabels[newStatus]}`).catch(() =>
        showToast('تم التحديث وتعذر تسجيل النشاط', 'error')
      );
    } catch {
      showToast('تعذر تحديث حالة الطلب. حاول مرة أخرى', 'error');
    }
  };

  const handleConfirmDeleteLead = async (leadId: string) => {
    if (pendingDeletionRef.current) return;
    const targetLead = leads.find((l) => l.id === leadId);
    if (!leadId || !targetLead || targetLead.localOnly) {
      showToast('الطلب غير متاح', 'error');
      return;
    }
    pendingDeletionRef.current = targetLead;
    setDeletingLeadId(leadId);
    try {
      const cleaned = await finishLeadDeletion(
        deleteDoc(doc(db, 'leads', leadId)),
        () => {
          const stored = localStorage.getItem('alamin_local_leads');
          if (stored)
            localStorage.setItem(
              'alamin_local_leads',
              JSON.stringify(
                (JSON.parse(stored) as Lead[]).filter((l) => l?.id !== leadId)
              )
            );
        }
      );
      if (cleaned) {
        setLeads((prev) => prev.filter((l) => l.id !== leadId));
        showToast('تم حذف الطلب من الخادم وتنظيف النسخة المحلية المطابقة', 'success');
      } else {
        setLeads(prev => {
          let cached: unknown = [];
          try { cached = JSON.parse(localStorage.getItem('alamin_local_leads') || '[]'); }
          catch { /* Never fabricate a local copy. */ }
          return adminRows(prev.filter(l => !l.localOnly && l.id !== leadId), cached);
        });
        showToast('تم الحذف من الخادم، لكن تعذر حذف النسخة المحلية', 'error');
      }
      logActivity('leads', 'حذف طلب عميل نهائياً').catch((error) =>
        console.warn('Lead activity notice:', error)
      );
    } catch (error) {
      setLeads((prev) => retainPendingLead(prev, targetLead));
      showToast('تعذر تأكيد حذف الطلب؛ النسخة المحلية محفوظة', 'error');
      console.warn('Delete lead Firestore notice:', error);
    } finally {
      pendingDeletionRef.current = null;
      setDeletingLeadId(null);
      setLeadIdPendingDelete(null);
    }
  };

  // Gallery Reordering & Actions
  const allProjects: Project[] = useMemo(() => {
    const rawList: Project[] = [
      ...firestoreProjects.map((p, idx) => ({
        ...p,
        isFirestore: true,
        order: typeof p.order === 'number' ? p.order : idx
      })),
      ...PROJECTS.filter(p => !deletedStaticIds.includes(Number(p.id))).map((p, idx) => ({
        ...p,
        isFirestore: false,
        order: typeof p.order === 'number' ? p.order : (100 + idx)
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

  const filteredProjects = galleryCategoryFilter === 'الكل'
    ? allProjects
    : allProjects.filter(p => p.category === galleryCategoryFilter);

  const handleReorder = async (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;

    const fromItem = filteredProjects[fromIndex];
    const toItem = filteredProjects[toIndex];
    if (!fromItem || !toItem) return;

    const actualFrom = allProjects.findIndex(p => String(p.id) === String(fromItem.id));
    const actualTo = allProjects.findIndex(p => String(p.id) === String(toItem.id));
    if (actualFrom === -1 || actualTo === -1 || actualFrom === actualTo) return;

    const reordered = [...allProjects];
    const [moved] = reordered.splice(actualFrom, 1);
    reordered.splice(actualTo, 0, moved);

    const newOrderIds = reordered.map(p => String(p.id));
    setCustomOrderIds(newOrderIds);
    enqueueReorder(newOrderIds);

    await logActivity('gallery', `إعادة ترتيب صور المعرض: نقل "${moved.title}" إلى الترتيب #${actualTo + 1}`);
    showToast('تم تحديث وحفظ ترتيب صور المعرض بنجاح!', 'success');
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedProjectIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverProjectIndex !== index) setDragOverProjectIndex(index);
  };

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedProjectIndex !== null && draggedProjectIndex !== targetIndex) {
      await handleReorder(draggedProjectIndex, targetIndex);
    }
    setDraggedProjectIndex(null);
    setDragOverProjectIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedProjectIndex(null);
    setDragOverProjectIndex(null);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewUrl) {
      try { URL.revokeObjectURL(previewUrl); } catch {}
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setIsCompressing(true);
    setCompressionInfo(null);

    try {
      const result: CompressionResult = await compressImage(file, 1280, 0.8);
      setCompressedBlob(result.blob);
      const savings = Math.max(0, Math.round(((result.originalSizeKb - result.compressedSizeKb) / result.originalSizeKb) * 100));
      setCompressionInfo({
        originalSizeKb: result.originalSizeKb,
        compressedSizeKb: result.compressedSizeKb,
        savingsPercent: savings
      });
    } catch (err) {
      console.warn('Client compression warning, will use direct fallback:', err);
    } finally {
      setIsCompressing(false);
    }
  };

  const handleUploadImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !category || (!selectedFile && !compressedBlob)) return;

    setIsUploading(true);
    setUploadStatusText('جاري تحضير وضغط الصورة محلياً...');

    try {
      let blobToUpload = compressedBlob;
      if (!blobToUpload && selectedFile) {
        setUploadStatusText('جاري ضغط وتقليل حجم الصورة...');
        const res = await compressImage(selectedFile, 1280, 0.8);
        blobToUpload = res.blob;
      }
      if (!blobToUpload) throw new Error('لم يتم تجهيز ملف الصورة بنجاح');

      setUploadStatusText('جاري حفظ الصورة محلياً وبدء المزامنة...');
      const newProj = await enqueueNewUpload({
        title: title.trim(),
        category,
        blob: blobToUpload,
        order: 0
      });

      setFirestoreProjects(prev => [newProj, ...prev.filter(p => p.id !== newProj.id)]);
      setCustomOrderIds(prev => [String(newProj.id), ...prev.filter(oid => oid !== String(newProj.id))]);

      setTitle('');
      setSelectedFile(null);
      if (previewUrl) {
        try { URL.revokeObjectURL(previewUrl); } catch {}
      }
      setPreviewUrl('');
      setCompressedBlob(null);
      setCompressionInfo(null);

      if (newProj.syncStatus === 'synced') {
        showToast('تم حفظ الصورة على السيرفر ونشرها في المعرض.', 'success');
      } else {
        showToast('الصورة محفوظة على هذا الجهاز فقط ولم تُنشر بعد. راجع حالة المزامنة وأعد المحاولة.', 'error');
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      showToast(`حدث خطأ أثناء الإضافة: ${error?.message || 'يرجى المحاولة مرة أخرى'}`, 'error');
    } finally {
      setIsUploading(false);
      setUploadStatusText('');
    }
  };

  const handleManualSync = async () => {
    try {
      showToast('جاري المزامنة ورفع الصور للسيرفر السحابي الآن...', 'success');
      await runSyncQueue(true);
      const remaining = getCurrentSyncState();
      if (remaining.pendingCount > 0 || remaining.isSyncing) {
        showToast(remaining.lastError ? `لم تكتمل المزامنة: ${remaining.lastError}` : 'لم تكتمل المزامنة بعد. توجد صور أو تغييرات لم تصل للسيرفر.', 'error');
      } else {
        showToast('اكتملت المزامنة ولا توجد تغييرات معلقة.', 'success');
      }
    } catch (err: any) {
      showToast(`فشلت المزامنة: ${err?.message || 'يرجى المحاولة مجدداً'}`, 'error');
    }
  };

  const handleConfirmDeleteGalleryItem = async (id: string | number, isFirestore?: boolean) => {
    const target = allProjects.find(p => p.id === id);
    setGalleryItemPendingDelete(null);

    try {
      await enqueueDelete(id, isFirestore, target?.firebaseStoragePath);
      if (!isFirestore) setDeletedStaticIds(prev => [...prev, Number(id)]);
      setCustomOrderIds(prev => prev.filter(orderId => orderId !== String(id)));
      showToast('الحذف في انتظار تأكيد المزامنة', 'success');
    } catch {
      showToast('تعذر تسجيل الحذف. راجع مساحة الجهاز واكتمال الرفع.', 'error');
    }
  };

  // Filtered Leads
  const activeCloud = leads.filter(l => !l.localOnly && !l.deal?.archived);
  const scoped = leads.filter(l => Boolean(l.deal?.archived) === archive);
  const filteredLeads = scoped.filter(l => {
    const matchesStatus = leadStatusFilter === 'all' || l.status === leadStatusFilter;
    const matchesDue = !dueFollowUpOnly || (!l.localOnly && isFollowUpDue(l.deal));
    return matchesStatus && matchesDue && matchesLeadQuery(l, leadSearch);
  });

  const page = Math.min(pageIndex, Math.max(0, Math.ceil(filteredLeads.length / 25) - 1));
  const pageRows = filteredLeads.slice(page * 25, page * 25 + 25);
  useEffect(() => setPageIndex(0), [leadSearch, leadStatusFilter, archive, dueFollowUpOnly]);

  const newLeadsCount = activeCloud.filter(l => l.status === 'new').length;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white" dir="rtl">
        <Loader2 size={40} className="animate-spin text-amber-500 mb-4" />
        <p className="text-sm text-slate-300 font-bold">جاري التحقق من هوية الأمان...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <AdminLogin
        authorizedEmail={AUTHORIZED_ADMIN_EMAIL}
        authError={authError}
        onLogin={handleLogin}
        onBackToPublicSite={onBackToPublicSite}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col" dir="rtl">
      <AdminHeader
        userEmail={user.email}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        newLeadsCount={newLeadsCount}
        projectsCount={allProjects.length}
        activitiesCount={activities.length}
        onBackToPublicSite={onBackToPublicSite}
        onLogout={handleLogout}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {activeTab === 'dashboard' && (
          <AdminDashboard
            activeCloud={activeCloud}
            newLeadsCount={newLeadsCount}
            allProjectsCount={allProjects.length}
            firestoreProjectsCount={firestoreProjects.length}
            onSelectTab={setActiveTab}
            onOpenLeadsWithFilter={(status, search = '', dueOnly = false) => {
              setLeadStatusFilter(status);
              setLeadSearch(search);
              setArchive(false);
              setDueFollowUpOnly(dueOnly);
              setActiveTab('leads');
            }}
          />
        )}

        {activeTab === 'leads' && (
          <LeadsTab
            scoped={scoped}
            filteredLeads={filteredLeads}
            pageRows={pageRows}
            page={page}
            archive={archive}
            dueFollowUpOnly={dueFollowUpOnly}
            leadSearch={leadSearch}
            leadStatusFilter={leadStatusFilter}
            leadIdPendingDelete={leadIdPendingDelete}
            deletingLeadId={deletingLeadId}
            hasMoreRemoteLeads={remoteLeadsCount >= leadsFetchLimit}
            onSearchChange={setLeadSearch}
            onStatusFilterChange={setLeadStatusFilter}
            onToggleArchive={() => {
              setArchive(!archive);
              setDueFollowUpOnly(false);
              setLeadStatusFilter('all');
              setLeadSearch('');
            }}
            onToggleDueFollowUp={() => setDueFollowUpOnly(v => !v)}
            onPageChange={setPageIndex}
            onLoadMoreRemote={() => setLeadsFetchLimit(l => l + 250)}
            onUpdateLeadStatus={handleUpdateLeadStatus}
            onRequestDeleteLead={setLeadIdPendingDelete}
            onConfirmDeleteLead={handleConfirmDeleteLead}
            onDealSaved={(stage, archived) => {
              void logActivity(
                'leads',
                archived ? `أرشفة طلب عميل (${stage})` : `تحديث متابعة طلب إلى: ${stage}`
              ).catch(() => {});
            }}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryTab
            title={title}
            category={category}
            previewUrl={previewUrl}
            isUploading={isUploading}
            uploadStatusText={uploadStatusText}
            isCompressing={isCompressing}
            compressionInfo={compressionInfo}
            syncState={syncState}
            firestoreProjects={firestoreProjects}
            filteredProjects={filteredProjects}
            galleryCategoryFilter={galleryCategoryFilter}
            draggedProjectIndex={draggedProjectIndex}
            dragOverProjectIndex={dragOverProjectIndex}
            galleryItemPendingDelete={galleryItemPendingDelete}
            onTitleChange={setTitle}
            onCategoryChange={setCategory}
            onFileSelect={handleFileSelect}
            onUploadImage={handleUploadImage}
            onManualSync={handleManualSync}
            onCategoryFilterChange={setGalleryCategoryFilter}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onDragEnd={handleDragEnd}
            onReorder={handleReorder}
            onRequestDelete={setGalleryItemPendingDelete}
            onConfirmDelete={handleConfirmDeleteGalleryItem}
          />
        )}

        {activeTab === 'beforeAfter' && <BeforeAfterTab />}

        {activeTab === 'activity' && (
          <ActivityLogTab
            activities={activities}
            activityFilter={activityFilter}
            activityPendingDelete={activityPendingDelete}
            showClearAllConfirm={showClearAllActivitiesConfirm}
            isDeletingActivity={isDeletingActivity}
            onFilterChange={setActivityFilter}
            onRequestDelete={setActivityPendingDelete}
            onConfirmDelete={handleDeleteActivity}
            onToggleClearAllConfirm={setShowClearAllActivitiesConfirm}
            onConfirmClearAll={handleClearAllActivities}
          />
        )}
      </main>

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 pointer-events-auto"
          >
            <div className={`px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border text-sm font-bold ${
              toastMessage.type === 'error'
                ? 'bg-red-950/95 border-red-800 text-red-200 shadow-red-950/60'
                : 'bg-slate-900/95 border-emerald-500/40 text-emerald-300 shadow-emerald-950/50'
            } backdrop-blur-xl`}>
              {toastMessage.type === 'error' ? (
                <AlertCircle size={18} className="text-red-400 shrink-0" />
              ) : (
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
              )}
              <span>{toastMessage.text}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="mr-2 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
        بوابة الإدارة المركزية والآمنة — شركة الأمين لتصميم وتصنيع البرجولات © {new Date().getFullYear()}
      </footer>
    </div>
  );
};

export default AdminPortal;
