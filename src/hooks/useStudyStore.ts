import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  clearDriveAccessToken,
  db,
  getDriveAccessToken,
  handleFirestoreError,
  OperationType,
  signInWithGoogleDrive,
  testConnection,
} from '../lib/firebase';
import {
  deleteAudioRecording,
  loadDriveLinks,
  loadLocalPrefs,
  loadOfflineEditais,
  loadOfflineWorkspace,
  loadPageLayoutMeta,
  loadPendingSyncState,
  loadRecentPdfIds,
  loadTempNoteDrafts,
  recordRecentPdfModified,
  removeRecentPdfId,
  saveDriveLinks,
  saveLocalPrefs,
  saveOfflineEditais,
  saveOfflineWorkspace,
  savePageLayoutMeta,
  savePendingSyncState,
  saveTempNoteDrafts,
  type PageLayoutStoreMap,
  type TempNoteDraft,
} from '../lib/offlineStorage';
import { createStarterFolders, createStarterNotes } from '../lib/sampleData';
import {
  clampPaperSpacing,
  DEFAULT_SHORTCUTS,
  type AiInsight,
  type AppTheme,
  type DocType,
  type DriveLinkMeta,
  type EditalTrack,
  type Folder,
  type NotePage,
  type PageOrientation,
  type PageSizePreset,
  type PaperStyle,
  type StudyNote,
  type SyncStatus,
  type ToolbarShortcutId,
  type UserProfile,
  type PdfTextSpan,
} from '../types/study';
import {
  applyAuxBackupMetadata,
  type CadernoBackupManifest,
} from '../lib/backupManager';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}

const DEFAULT_PREFS: Omit<UserProfile, 'uid' | 'displayName' | 'email'> = {
  theme: 'light',
  defaultPaper: 'lined',
  defaultPaperSpacing: 32,
  toolbarShortcuts: DEFAULT_SHORTCUTS,
  aiFloatingVisible: true,
  aiPaused: false,
};

const LEGACY_15_DEFAULT = [
  'cursor',
  'pen',
  'highlighter',
  'eraser',
  'shape-arrow',
  'textbox',
  'text',
  'bold',
  'highlight-text',
  'table',
  'chart',
  'image',
  'pdf',
  'paper',
  'undo',
];

function resolveToolbarShortcuts(raw: unknown): ToolbarShortcutId[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_SHORTCUTS;
  if (
    raw.length === LEGACY_15_DEFAULT.length &&
    LEGACY_15_DEFAULT.every((item, idx) => raw[idx] === item)
  ) {
    return DEFAULT_SHORTCUTS;
  }
  return raw as ToolbarShortcutId[];
}

export function useStudyStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<Omit<UserProfile, 'uid' | 'displayName' | 'email'>>(() => {
    const saved = loadLocalPrefs();
    return {
      theme: (saved?.theme as AppTheme) || DEFAULT_PREFS.theme,
      defaultPaper: (saved?.defaultPaper as PaperStyle) || DEFAULT_PREFS.defaultPaper,
      defaultPaperSpacing:
        typeof saved?.defaultPaperSpacing === 'number'
          ? clampPaperSpacing(saved.defaultPaperSpacing, saved?.defaultPaper as PaperStyle)
          : DEFAULT_PREFS.defaultPaperSpacing,
      toolbarShortcuts: resolveToolbarShortcuts(saved?.toolbarShortcuts),
      aiFloatingVisible:
        typeof saved?.aiFloatingVisible === 'boolean' ? saved.aiFloatingVisible : true,
      aiPaused: typeof saved?.aiPaused === 'boolean' ? saved.aiPaused : false,
    };
  });

  const [folders, setFolders] = useState<Folder[]>([]);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [pagesByNote, setPagesByNote] = useState<Record<string, NotePage[]>>({});
  const [insightsByNote, setInsightsByNote] = useState<Record<string, AiInsight[]>>({});
  const [editais, setEditais] = useState<EditalTrack[]>([]);
  const [activeEditalId, setActiveEditalId] = useState<string>('');
  const [driveLinks, setDriveLinks] = useState<Record<string, DriveLinkMeta>>({});
  const [driveAccessToken, setDriveAccessTokenState] = useState<string | null>(() =>
    getDriveAccessToken()
  );
  const [activeNoteId, setActiveNoteId] = useState<string>('');
  const [bootstrappedLocal, setBootstrappedLocal] = useState(false);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [syncedNoteIds, setSyncedNoteIds] = useState<Set<string>>(() => new Set());
  const [syncedFolderIds, setSyncedFolderIds] = useState<Set<string>>(() => new Set());
  const [pendingNoteIds, setPendingNoteIds] = useState<Set<string>>(() => new Set());
  const [pendingFolderIds, setPendingFolderIds] = useState<Set<string>>(() => new Set());
  const [dirtyNoteIds, setDirtyNoteIds] = useState<Set<string>>(() => new Set());
  const [recentModifiedPdfIds, setRecentModifiedPdfIds] = useState<string[]>(() =>
    loadRecentPdfIds()
  );

  const saveTimersRef = useRef<Record<string, number>>({});
  const notesRef = useRef<StudyNote[]>(notes);
  notesRef.current = notes;
  const foldersRef = useRef<Folder[]>(folders);
  foldersRef.current = folders;
  const pagesByNoteRef = useRef<Record<string, NotePage[]>>(pagesByNote);
  pagesByNoteRef.current = pagesByNote;
  const pendingNoteIdsRef = useRef<Set<string>>(pendingNoteIds);
  pendingNoteIdsRef.current = pendingNoteIds;
  const pendingFolderIdsRef = useRef<Set<string>>(pendingFolderIds);
  pendingFolderIdsRef.current = pendingFolderIds;
  const tempDraftsRef = useRef<Record<string, TempNoteDraft>>({});
  const committedSnapshotsRef = useRef<Record<string, { note: StudyNote; pages: NotePage[] }>>({});
  const pageLayoutRef = useRef<PageLayoutStoreMap>(loadPageLayoutMeta());

  const applyLayoutToNote = useCallback((note: StudyNote): StudyNote => {
    const meta = pageLayoutRef.current.notes[note.id];
    if (!meta) return note;
    return {
      ...note,
      pageSize: meta.pageSize ?? note.pageSize,
      pageOrientation: meta.pageOrientation ?? note.pageOrientation,
      pageBgColor: meta.pageBgColor ?? note.pageBgColor,
    };
  }, []);

  const applyLayoutToPage = useCallback((page: NotePage): NotePage => {
    const pMeta = pageLayoutRef.current.pages[page.id];
    const nMeta = pageLayoutRef.current.notes[page.noteId];
    if (!pMeta && !nMeta) return page;
    return {
      ...page,
      pageSize: pMeta?.pageSize ?? nMeta?.pageSize ?? page.pageSize,
      pageOrientation: pMeta?.pageOrientation ?? nMeta?.pageOrientation ?? page.pageOrientation,
      pageBgColor: pMeta?.pageBgColor ?? nMeta?.pageBgColor ?? page.pageBgColor,
      customWidth: pMeta?.customWidth ?? page.customWidth,
      customHeight: pMeta?.customHeight ?? page.customHeight,
    };
  }, []);

  // Track browser online/offline state
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Apply theme to document element
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-sepia', 'theme-midnight', 'theme-roxo');
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else if (prefs.theme === 'sepia') {
      root.classList.add('theme-sepia');
    } else if (prefs.theme === 'midnight') {
      root.classList.add('dark', 'theme-midnight');
    } else if (prefs.theme === 'roxo') {
      root.classList.add('theme-roxo');
    }
    saveLocalPrefs(prefs);
  }, [prefs]);

  // Initial Firestore connectivity check & local offline workspace hydration
  useEffect(() => {
    testConnection();
    let cancelled = false;
    Promise.all([
      loadOfflineWorkspace(),
      loadDriveLinks(),
      loadOfflineEditais(),
      loadTempNoteDrafts(),
      loadPendingSyncState(),
    ]).then(([cached, links, savedEditais, savedDrafts, savedPending]) => {
      if (cancelled) return;
      setDriveLinks(links || {});
      if (Array.isArray(savedEditais) && savedEditais.length > 0) {
        setEditais(savedEditais);
        setActiveEditalId((prev) => prev || savedEditais[0].id);
      }
      tempDraftsRef.current = savedDrafts || {};
      const pendingN = new Set(savedPending?.noteIds || []);
      const pendingF = new Set(savedPending?.folderIds || []);
      const draftIds = Object.keys(tempDraftsRef.current);
      draftIds.forEach((id) => pendingN.add(id));
      setPendingNoteIds(pendingN);
      setPendingFolderIds(pendingF);
      setDirtyNoteIds(new Set(draftIds));

      if (cached && cached.notes.length > 0) {
        const mergedNotes = cached.notes.map((n) => {
          const draft = tempDraftsRef.current[n.id];
          const base = applyLayoutToNote(n);
          committedSnapshotsRef.current[n.id] = {
            note: base,
            pages: (cached.pagesByNote[n.id] || []).map(applyLayoutToPage),
          };
          return draft ? applyLayoutToNote(draft.note) : base;
        });
        const mergedPages: Record<string, NotePage[]> = {};
        for (const n of cached.notes) {
          const draft = tempDraftsRef.current[n.id];
          mergedPages[n.id] = (draft ? draft.pages : cached.pagesByNote[n.id] || []).map(
            applyLayoutToPage
          );
        }
        setFolders(cached.folders);
        setNotes(mergedNotes);
        setPagesByNote(mergedPages);
        setActiveNoteId((prev) => prev || mergedNotes[0].id);
      } else {
        const starterFolders = createStarterFolders('local_user');
        const starter = createStarterNotes('local_user');
        setFolders(starterFolders);
        setNotes(starter.notes);
        setPagesByNote(starter.pagesByNote);
        setActiveNoteId(starter.notes[0].id);
        starter.notes.forEach((n) => {
          committedSnapshotsRef.current[n.id] = {
            note: n,
            pages: starter.pagesByNote[n.id] || [],
          };
        });
        saveOfflineWorkspace({
          folders: starterFolders,
          notes: starter.notes,
          pagesByNote: starter.pagesByNote,
        });
      }
      setBootstrappedLocal(true);
    });
    return () => {
      cancelled = true;
    };
  }, [applyLayoutToNote, applyLayoutToPage]);

  // Persist local offline copy whenever folders/notes/pages change
  useEffect(() => {
    if (!bootstrappedLocal) return;
    saveOfflineWorkspace({ folders, notes, pagesByNote });
  }, [folders, notes, pagesByNote, bootstrappedLocal]);

  // Persist Drive file links in IndexedDB
  useEffect(() => {
    if (!bootstrappedLocal) return;
    saveDriveLinks(driveLinks);
  }, [driveLinks, bootstrappedLocal]);

  // Persist editais offline
  useEffect(() => {
    if (!bootstrappedLocal) return;
    saveOfflineEditais(editais);
  }, [editais, bootstrappedLocal]);

  // Persist pending sync set in IndexedDB
  useEffect(() => {
    if (!bootstrappedLocal) return;
    savePendingSyncState({
      noteIds: Array.from(pendingNoteIds),
      folderIds: Array.from(pendingFolderIds),
    });
  }, [pendingNoteIds, pendingFolderIds, bootstrappedLocal]);

  const markFolderPending = useCallback((folderId: string) => {
    setPendingFolderIds((prev) => {
      const next = new Set(prev);
      next.add(folderId);
      return next;
    });
  }, []);

  const markFolderSynced = useCallback((folderId: string) => {
    setPendingFolderIds((prev) => {
      if (!prev.has(folderId)) return prev;
      const next = new Set(prev);
      next.delete(folderId);
      return next;
    });
    setSyncedFolderIds((prev) => {
      const next = new Set(prev);
      next.add(folderId);
      return next;
    });
  }, []);

  const persistTempDraftForNote = useCallback((noteId: string, nextNote?: StudyNote, nextPages?: NotePage[]) => {
    const noteObj = nextNote || notesRef.current.find((n) => n.id === noteId);
    if (!noteObj) return;
    const pagesObj = nextPages || pagesByNoteRef.current[noteId] || [];
    tempDraftsRef.current = {
      ...tempDraftsRef.current,
      [noteId]: {
        noteId,
        note: noteObj,
        pages: pagesObj,
        savedAtMs: Date.now(),
      },
    };
    void saveTempNoteDrafts(tempDraftsRef.current);
  }, []);

  const clearTempDraftForNote = useCallback((noteId: string) => {
    if (!tempDraftsRef.current[noteId]) return;
    const copy = { ...tempDraftsRef.current };
    delete copy[noteId];
    tempDraftsRef.current = copy;
    void saveTempNoteDrafts(copy);
  }, []);

  const markNoteDirtyPending = useCallback(
    (noteId: string, nextNote?: StudyNote, nextPages?: NotePage[]) => {
      if (!committedSnapshotsRef.current[noteId]) {
        const curNote = notesRef.current.find((n) => n.id === noteId);
        if (curNote) {
          committedSnapshotsRef.current[noteId] = {
            note: curNote,
            pages: pagesByNoteRef.current[noteId] || [],
          };
        }
      }
      setDirtyNoteIds((prev) => {
        const next = new Set(prev);
        next.add(noteId);
        return next;
      });
      setPendingNoteIds((prev) => {
        const next = new Set(prev);
        next.add(noteId);
        return next;
      });
      persistTempDraftForNote(noteId, nextNote, nextPages);
      const targetNote = nextNote || notesRef.current.find((n) => n.id === noteId);
      if (targetNote?.docType === 'pdf') {
        setRecentModifiedPdfIds(recordRecentPdfModified(noteId));
      }
    },
    [persistTempDraftForNote]
  );

  const markNoteSynced = useCallback((noteId: string) => {
    setPendingNoteIds((prev) => {
      if (!prev.has(noteId)) return prev;
      const next = new Set(prev);
      next.delete(noteId);
      return next;
    });
    setSyncedNoteIds((prev) => {
      const next = new Set(prev);
      next.add(noteId);
      return next;
    });
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        clearDriveAccessToken();
        setDriveAccessTokenState(null);
        return;
      }
      if (firebaseUser) {
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const profilePayload = {
              uid: firebaseUser.uid,
              displayName: (firebaseUser.displayName || 'Estudante').slice(0, 120),
              email: (firebaseUser.email || '').slice(0, 200),
              photoURL: (firebaseUser.photoURL || '').slice(0, 500),
              theme: prefs.theme === 'roxo' ? 'light' : prefs.theme,
              defaultPaper: prefs.defaultPaper,
              defaultPaperSpacing: clampPaperSpacing(prefs.defaultPaperSpacing, prefs.defaultPaper),
              toolbarShortcuts: prefs.toolbarShortcuts.slice(0, 16),
              aiFloatingVisible: prefs.aiFloatingVisible,
              aiPaused: prefs.aiPaused,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, profilePayload);

            // Seed starter folders & sample note into cloud on first login
            const starterFolders = createStarterFolders(firebaseUser.uid);
            const starter = createStarterNotes(firebaseUser.uid);
            const batch = writeBatch(db);
            for (const f of starterFolders) {
              batch.set(doc(db, 'users', firebaseUser.uid, 'folders', f.id), {
                id: f.id,
                ownerId: firebaseUser.uid,
                name: f.name.slice(0, 100),
                parentId: f.parentId,
                color: f.color,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            for (const n of starter.notes) {
              batch.set(doc(db, 'users', firebaseUser.uid, 'notes', n.id), {
                id: n.id,
                ownerId: firebaseUser.uid,
                folderId: n.folderId,
                title: n.title.slice(0, 200),
                docType: n.docType,
                paperStyle: n.paperStyle,
                tags: n.tags.slice(0, 15),
                isPinned: n.isPinned,
                isFavorite: n.isFavorite,
                richHtml: n.richHtml.slice(0, 240000),
                plainText: n.plainText.slice(0, 240000),
                pageCount: n.pageCount,
                pdfFileName: n.pdfFileName,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              const pages = starter.pagesByNote[n.id] || [];
              for (const p of pages) {
                batch.set(doc(db, 'users', firebaseUser.uid, 'notes', n.id, 'pages', p.id), {
                  id: p.id,
                  ownerId: firebaseUser.uid,
                  noteId: n.id,
                  pageNumber: p.pageNumber,
                  extractedText: p.extractedText.slice(0, 95000),
                  strokes: p.strokes.slice(0, 400),
                  highlights: p.highlights.slice(0, 200),
                  textBoxes: p.textBoxes.slice(0, 100),
                  embeddedCharts: p.embeddedCharts.slice(0, 30),
                  backgroundImage: p.backgroundImage.slice(0, 395000),
                  updatedAt: serverTimestamp(),
                });
              }
            }
            await batch.commit();
          } else {
            const data = snap.data() as UserProfile;
            const localSaved = loadLocalPrefs();
            const resolvedTheme =
              localSaved?.theme === 'roxo' ? 'roxo' : data.theme || 'light';
            setPrefs({
              theme: resolvedTheme,
              defaultPaper: data.defaultPaper || 'lined',
              defaultPaperSpacing: clampPaperSpacing(
                data.defaultPaperSpacing,
                data.defaultPaper || 'lined'
              ),
              toolbarShortcuts: Array.isArray(data.toolbarShortcuts)
                ? data.toolbarShortcuts
                : DEFAULT_SHORTCUTS,
              aiFloatingVisible:
                typeof data.aiFloatingVisible === 'boolean' ? data.aiFloatingVisible : true,
              aiPaused: typeof data.aiPaused === 'boolean' ? data.aiPaused : false,
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
        }
      }
    });
    return () => unsub();
  }, []);

  // Attach Firestore real-time listeners ONLY when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const foldersQ = query(
      collection(db, 'users', uid, 'folders'),
      where('ownerId', '==', uid)
    );
    const notesQ = query(
      collection(db, 'users', uid, 'notes'),
      where('ownerId', '==', uid)
    );
    const editaisQ = query(
      collection(db, 'users', uid, 'editais'),
      where('ownerId', '==', uid)
    );

    const unsubFolders = onSnapshot(
      foldersQ,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Folder);
        setFolders(list);
        setSyncedFolderIds((prev) => {
          const next = new Set(prev);
          list.forEach((f) => {
            if (!pendingFolderIdsRef.current.has(f.id)) next.add(f.id);
          });
          return next;
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/folders`)
    );

    const unsubNotes = onSnapshot(
      notesQ,
      (snap) => {
        const remoteList = snap.docs.map((d) => applyLayoutToNote(d.data() as StudyNote));
        const list = remoteList.map((rn) => {
          committedSnapshotsRef.current[rn.id] = {
            note: rn,
            pages: (pagesByNoteRef.current[rn.id] || []).map(applyLayoutToPage),
          };
          const draft = tempDraftsRef.current[rn.id];
          return draft ? applyLayoutToNote(draft.note) : rn;
        });
        list.sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
        setNotes(list);
        setSyncedNoteIds((prev) => {
          const next = new Set(prev);
          remoteList.forEach((n) => {
            if (!pendingNoteIdsRef.current.has(n.id)) next.add(n.id);
          });
          return next;
        });
        setActiveNoteId((prev) => {
          if (prev && list.some((n) => n.id === prev)) return prev;
          return list[0]?.id || '';
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notes`)
    );

    const unsubEditais = onSnapshot(
      editaisQ,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as EditalTrack);
        if (list.length > 0) {
          setEditais(list);
          setActiveEditalId((prev) => (prev && list.some((e) => e.id === prev) ? prev : list[0].id));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/editais`)
    );

    return () => {
      unsubFolders();
      unsubNotes();
      unsubEditais();
    };
  }, [authReady, user, applyLayoutToNote, applyLayoutToPage]);

  // Listen to active note's pages & AI insights when authenticated
  useEffect(() => {
    if (!authReady || !user || !activeNoteId) return;
    const uid = user.uid;

    const pagesQ = query(
      collection(db, 'users', uid, 'notes', activeNoteId, 'pages'),
      where('ownerId', '==', uid)
    );
    const insightsQ = query(
      collection(db, 'users', uid, 'notes', activeNoteId, 'aiInsights'),
      where('ownerId', '==', uid)
    );

    const unsubPages = onSnapshot(
      pagesQ,
      (snap) => {
        const remotePages = snap.docs
          .map((d) => applyLayoutToPage(d.data() as NotePage))
          .sort((a, b) => a.pageNumber - b.pageNumber);
        const existingSnap = committedSnapshotsRef.current[activeNoteId];
        const noteObj = notesRef.current.find((n) => n.id === activeNoteId);
        if (noteObj) {
          committedSnapshotsRef.current[activeNoteId] = {
            note: existingSnap?.note || noteObj,
            pages: remotePages,
          };
        }
        const draft = tempDraftsRef.current[activeNoteId];
        setPagesByNote((prev) => ({
          ...prev,
          [activeNoteId]: draft ? draft.pages.map(applyLayoutToPage) : remotePages,
        }));
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/notes/${activeNoteId}/pages`)
    );

    const unsubInsights = onSnapshot(
      insightsQ,
      (snap) => {
        const insights = snap.docs.map((d) => d.data() as AiInsight);
        setInsightsByNote((prev) => ({ ...prev, [activeNoteId]: insights }));
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${uid}/notes/${activeNoteId}/aiInsights`
        )
    );

    return () => {
      unsubPages();
      unsubInsights();
    };
  }, [authReady, user, activeNoteId, applyLayoutToPage]);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const { accessToken } = await signInWithGoogleDrive();
      setDriveAccessTokenState(accessToken);
      return accessToken;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao conectar com Google Drive.';
      setAuthError(msg);
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    clearDriveAccessToken();
    setDriveAccessTokenState(null);
    await signOut(auth);
  }, []);

  const setDriveLink = useCallback((noteId: string, meta: DriveLinkMeta) => {
    setDriveLinks((prev) => ({
      ...prev,
      [noteId]: meta,
    }));
  }, []);

  const updateDriveLinkSyncTime = useCallback((noteId: string, modifiedTime?: string) => {
    setDriveLinks((prev) => {
      const existing = prev[noteId];
      if (!existing) return prev;
      return {
        ...prev,
        [noteId]: {
          ...existing,
          modifiedTime: modifiedTime || existing.modifiedTime,
          lastSyncedMs: Date.now(),
        },
      };
    });
  }, []);

  const updatePreferences = useCallback(
    async (partial: Partial<Omit<UserProfile, 'uid' | 'displayName' | 'email'>>) => {
      const sanitized: Partial<Omit<UserProfile, 'uid' | 'displayName' | 'email'>> = { ...partial };
      if (sanitized.defaultPaperSpacing !== undefined) {
        sanitized.defaultPaperSpacing = clampPaperSpacing(
          sanitized.defaultPaperSpacing,
          sanitized.defaultPaper || prefs.defaultPaper
        );
      }
      setPrefs((prev) => ({ ...prev, ...sanitized }));
      if (!user) return;
      const uid = user.uid;
      const remotePayload: Partial<Omit<UserProfile, 'uid' | 'displayName' | 'email'>> = {
        ...sanitized,
      };
      if (remotePayload.theme === 'roxo') {
        remotePayload.theme = 'light';
      }
      try {
        await updateDoc(doc(db, 'users', uid), {
          ...remotePayload,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [user, prefs.defaultPaper]
  );

  const createFolder = useCallback(
    async (name: string, parentId = '', color = '#1d4ed8') => {
      const cleanName = name.trim().slice(0, 100);
      if (!cleanName) return null;
      const id = makeSafeId('folder');
      const ownerId = user?.uid || 'local_user';
      const newFolder: Folder = {
        id,
        ownerId,
        name: cleanName,
        parentId,
        color: color.slice(0, 24),
      };
      setFolders((prev) => [...prev, newFolder]);
      markFolderPending(id);
      if (user && isOnline) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'folders', id), {
            id,
            ownerId: user.uid,
            name: cleanName,
            parentId,
            color: newFolder.color,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          markFolderSynced(id);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/folders/${id}`);
        }
      }
      return newFolder;
    },
    [user, isOnline, markFolderPending, markFolderSynced]
  );

  const renameFolder = useCallback(
    async (folderId: string, name: string, color?: string) => {
      const cleanName = name.trim().slice(0, 100);
      if (!cleanName) return;
      setFolders((prev) =>
        prev.map((f) =>
          f.id === folderId ? { ...f, name: cleanName, color: color || f.color } : f
        )
      );
      markFolderPending(folderId);
      if (user && isOnline) {
        const target = foldersRef.current.find((f) => f.id === folderId);
        try {
          await updateDoc(doc(db, 'users', user.uid, 'folders', folderId), {
            name: cleanName,
            color: (color || target?.color || '#1d4ed8').slice(0, 24),
            parentId: target?.parentId || '',
            updatedAt: serverTimestamp(),
          });
          markFolderSynced(folderId);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/folders/${folderId}`);
        }
      }
    },
    [user, isOnline, markFolderPending, markFolderSynced]
  );

  const moveFolder = useCallback(
    async (folderId: string, newParentId: string) => {
      if (folderId === newParentId) return;
      // Prevent moving a folder into one of its own descendants
      let cursor = newParentId;
      while (cursor) {
        if (cursor === folderId) return;
        const parentFolder = foldersRef.current.find((f) => f.id === cursor);
        cursor = parentFolder?.parentId || '';
      }
      const target = foldersRef.current.find((f) => f.id === folderId);
      if (!target || target.parentId === newParentId) return;

      setFolders((prev) =>
        prev.map((f) => (f.id === folderId ? { ...f, parentId: newParentId } : f))
      );
      markFolderPending(folderId);
      if (user && isOnline) {
        try {
          await updateDoc(doc(db, 'users', user.uid, 'folders', folderId), {
            name: target.name.slice(0, 100),
            color: (target.color || '#1d4ed8').slice(0, 24),
            parentId: newParentId,
            updatedAt: serverTimestamp(),
          });
          markFolderSynced(folderId);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/folders/${folderId}`);
        }
      }
    },
    [user, isOnline, markFolderPending, markFolderSynced]
  );

  const deleteFolder = useCallback(
    async (folderId: string) => {
      setFolders((prev) => prev.filter((f) => f.id !== folderId && f.parentId !== folderId));
      setNotes((prev) =>
        prev.map((n) => (n.folderId === folderId ? { ...n, folderId: '' } : n))
      );
      if (user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'folders', folderId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/folders/${folderId}`);
        }
      }
    },
    [user]
  );

  const createNote = useCallback(
    async (options: {
      title: string;
      folderId?: string;
      docType?: DocType;
      paperStyle?: PaperStyle;
      paperSpacing?: number;
      richHtml?: string;
      plainText?: string;
      pdfFileName?: string;
      pages?: Array<{
        pageNumber: number;
        extractedText: string;
        backgroundImage: string;
        customWidth?: number;
        customHeight?: number;
        pdfTextItems?: PdfTextSpan[];
      }>;
      tags?: string[];
    }) => {
      const id = makeSafeId('note');
      const ownerId = user?.uid || 'local_user';
      const pagesInput =
        options.pages && options.pages.length > 0
          ? options.pages
          : [{ pageNumber: 1, extractedText: options.plainText || '', backgroundImage: '' }];

      const chosenPaperStyle = options.paperStyle || prefs.defaultPaper;
      const chosenSpacing = clampPaperSpacing(
        options.paperSpacing ??
          (options.paperStyle ? undefined : prefs.defaultPaperSpacing),
        chosenPaperStyle
      );

      const noteObj: StudyNote = {
        id,
        ownerId,
        folderId: options.folderId || '',
        title: (options.title || 'Nova Nota de Estudo').trim().slice(0, 200),
        docType: options.docType || 'note',
        paperStyle: chosenPaperStyle,
        paperSpacing: chosenSpacing,
        tags: (options.tags || []).slice(0, 15),
        isPinned: false,
        isFavorite: false,
        richHtml: (options.richHtml || '<p></p>').slice(0, 240000),
        plainText: (options.plainText || '').slice(0, 240000),
        pageCount: pagesInput.length,
        pdfFileName: (options.pdfFileName || '').slice(0, 250),
        localUpdatedMs: Date.now(),
      };

      const builtPages: NotePage[] = pagesInput.map((p) => ({
        id: `page_${p.pageNumber}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId,
        noteId: id,
        pageNumber: p.pageNumber,
        extractedText: (p.extractedText || '').slice(0, 95000),
        strokes: [],
        highlights: [],
        textBoxes: [],
        embeddedCharts: [],
        backgroundImage: (p.backgroundImage || '').slice(0, 395000),
        ...(p.customWidth ? { customWidth: p.customWidth } : {}),
        ...(p.customHeight ? { customHeight: p.customHeight } : {}),
        ...(p.pdfTextItems && p.pdfTextItems.length > 0 ? { pdfTextItems: p.pdfTextItems } : {}),
      }));

      // Save native PDF page dimensions into local layout store so cloud snapshots preserve aspect ratio
      const nextLayout = {
        notes: { ...pageLayoutRef.current.notes },
        pages: { ...pageLayoutRef.current.pages },
      };
      let hasCustomLayout = false;
      for (const pg of builtPages) {
        if (pg.customWidth && pg.customHeight) {
          nextLayout.pages[pg.id] = {
            ...(nextLayout.pages[pg.id] || {}),
            customWidth: pg.customWidth,
            customHeight: pg.customHeight,
          };
          hasCustomLayout = true;
        }
      }
      if (hasCustomLayout) {
        pageLayoutRef.current = nextLayout;
        savePageLayoutMeta(nextLayout);
      }

      setNotes((prev) => [noteObj, ...prev]);
      setPagesByNote((prev) => ({ ...prev, [id]: builtPages }));
      setActiveNoteId(id);
      committedSnapshotsRef.current[id] = { note: noteObj, pages: builtPages };
      if (noteObj.docType === 'pdf') {
        setRecentModifiedPdfIds(recordRecentPdfModified(id));
      }
      setPendingNoteIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });

      if (user && isOnline) {
        setSyncing(true);
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'users', user.uid, 'notes', id), {
            id: noteObj.id,
            ownerId: user.uid,
            folderId: noteObj.folderId,
            title: noteObj.title,
            docType: noteObj.docType,
            paperStyle: noteObj.paperStyle,
            paperSpacing: chosenSpacing,
            tags: noteObj.tags,
            isPinned: noteObj.isPinned,
            isFavorite: noteObj.isFavorite,
            richHtml: noteObj.richHtml,
            plainText: noteObj.plainText,
            pageCount: noteObj.pageCount,
            pdfFileName: noteObj.pdfFileName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          for (const page of builtPages) {
            batch.set(doc(db, 'users', user.uid, 'notes', id, 'pages', page.id), {
              id: page.id,
              ownerId: user.uid,
              noteId: id,
              pageNumber: page.pageNumber,
              extractedText: page.extractedText,
              strokes: [],
              highlights: [],
              textBoxes: [],
              embeddedCharts: [],
              backgroundImage: page.backgroundImage,
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
          markNoteSynced(id);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/notes/${id}`);
        } finally {
          setSyncing(false);
        }
      }

      return noteObj;
    },
    [user, isOnline, prefs.defaultPaper, prefs.defaultPaperSpacing, markNoteSynced]
  );

  const updateNote = useCallback(
    (noteId: string, patch: Partial<StudyNote>) => {
      let updatedNote: StudyNote | undefined;
      setNotes((prev) =>
        prev.map((n) => {
          if (n.id !== noteId) return n;
          updatedNote = { ...n, ...patch, localUpdatedMs: Date.now() };
          return updatedNote;
        })
      );
      markNoteDirtyPending(noteId, updatedNote);

      if (!user || !isOnline) return;
      const timerKey = `note_${noteId}`;
      if (saveTimersRef.current[timerKey]) {
        window.clearTimeout(saveTimersRef.current[timerKey]);
      }

      saveTimersRef.current[timerKey] = window.setTimeout(async () => {
        setSyncing(true);
        try {
          const current = notesRef.current.find((n) => n.id === noteId);
          const merged = { ...current, ...patch };
          const effectivePaper = merged.paperStyle || 'lined';
          await updateDoc(doc(db, 'users', user.uid, 'notes', noteId), {
            title: (merged.title || 'Sem título').slice(0, 200),
            folderId: merged.folderId || '',
            paperStyle: effectivePaper,
            paperSpacing: clampPaperSpacing(merged.paperSpacing, effectivePaper),
            tags: (merged.tags || []).slice(0, 15),
            isPinned: Boolean(merged.isPinned),
            isFavorite: Boolean(merged.isFavorite),
            richHtml: (merged.richHtml || '').slice(0, 240000),
            plainText: (merged.plainText || '').slice(0, 240000),
            pageCount: Math.max(1, Math.min(500, merged.pageCount || 1)),
            updatedAt: serverTimestamp(),
          });
          markNoteSynced(noteId);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/notes/${noteId}`);
        } finally {
          setSyncing(false);
        }
      }, 650);
    },
    [user, isOnline, markNoteDirtyPending, markNoteSynced]
  );

  const updatePage = useCallback(
    (noteId: string, pageId: string, patch: Partial<NotePage>) => {
      let updatedList: NotePage[] | undefined;
      setPagesByNote((prev) => {
        const list = prev[noteId] || [];
        updatedList = list.map((p) => (p.id === pageId ? { ...p, ...patch } : p));
        return {
          ...prev,
          [noteId]: updatedList,
        };
      });
      setNotes((prev) =>
        prev.map((n) => (n.id === noteId ? { ...n, localUpdatedMs: Date.now() } : n))
      );
      markNoteDirtyPending(noteId, undefined, updatedList);

      if (!user || !isOnline) return;
      const timerKey = `page_${noteId}_${pageId}`;
      if (saveTimersRef.current[timerKey]) {
        window.clearTimeout(saveTimersRef.current[timerKey]);
      }

      saveTimersRef.current[timerKey] = window.setTimeout(async () => {
        setSyncing(true);
        try {
          const list = pagesByNoteRef.current[noteId] || [];
          const current = list.find((p) => p.id === pageId);
          const merged = { ...current, ...patch };
          const payload: Record<string, unknown> = {
            extractedText: (merged.extractedText || '').slice(0, 95000),
            strokes: (merged.strokes || []).slice(0, 400),
            highlights: (merged.highlights || []).slice(0, 200),
            textBoxes: (merged.textBoxes || []).slice(0, 100),
            embeddedCharts: (merged.embeddedCharts || []).slice(0, 30),
            backgroundImage: (merged.backgroundImage || '').slice(0, 395000),
            pageNumber: merged.pageNumber || 1,
            updatedAt: serverTimestamp(),
          };
          if (merged.paperStyle !== undefined) {
            payload.paperStyle = merged.paperStyle;
          }
          if (merged.paperSpacing !== undefined) {
            payload.paperSpacing = clampPaperSpacing(merged.paperSpacing, merged.paperStyle || 'lined');
          }
          await updateDoc(doc(db, 'users', user.uid, 'notes', noteId, 'pages', pageId), payload);
          markNoteSynced(noteId);
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `users/${user.uid}/notes/${noteId}/pages/${pageId}`
          );
        } finally {
          setSyncing(false);
        }
      }, 650);
    },
    [user, isOnline, markNoteDirtyPending, markNoteSynced]
  );

  const applyPageFormat = useCallback(
    async (options: {
      noteId: string;
      pageId?: string;
      scope: 'page' | 'all';
      paperStyle: PaperStyle;
      paperSpacing: number;
      pageSize?: PageSizePreset;
      pageOrientation?: PageOrientation;
      pageBgColor?: string;
      setAsDefault?: boolean;
    }) => {
      const {
        noteId,
        pageId,
        scope,
        paperStyle,
        pageSize,
        pageOrientation,
        pageBgColor,
        setAsDefault,
      } = options;
      const cleanSpacing = clampPaperSpacing(options.paperSpacing, paperStyle);

      // Persist extra page layout fields locally (compatible with strict firestore.rules)
      const nextLayout = {
        notes: { ...pageLayoutRef.current.notes },
        pages: { ...pageLayoutRef.current.pages },
      };
      if (scope === 'page' && pageId) {
        nextLayout.pages[pageId] = {
          ...(nextLayout.pages[pageId] || {}),
          ...(pageSize ? { pageSize } : {}),
          ...(pageOrientation ? { pageOrientation } : {}),
          pageBgColor: pageBgColor ?? nextLayout.pages[pageId]?.pageBgColor,
        };
      } else {
        nextLayout.notes[noteId] = {
          ...(nextLayout.notes[noteId] || {}),
          ...(pageSize ? { pageSize } : {}),
          ...(pageOrientation ? { pageOrientation } : {}),
          pageBgColor: pageBgColor ?? nextLayout.notes[noteId]?.pageBgColor,
        };
        (pagesByNoteRef.current[noteId] || []).forEach((pg) => {
          nextLayout.pages[pg.id] = {
            ...(nextLayout.pages[pg.id] || {}),
            ...(pageSize ? { pageSize } : {}),
            ...(pageOrientation ? { pageOrientation } : {}),
            pageBgColor: pageBgColor ?? nextLayout.pages[pg.id]?.pageBgColor,
          };
        });
      }
      pageLayoutRef.current = nextLayout;
      savePageLayoutMeta(nextLayout);

      if (scope === 'page' && pageId) {
        updatePage(noteId, pageId, {
          paperStyle,
          paperSpacing: cleanSpacing,
          ...(pageSize ? { pageSize } : {}),
          ...(pageOrientation ? { pageOrientation } : {}),
          pageBgColor,
        });
      } else {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  paperStyle,
                  paperSpacing: cleanSpacing,
                  ...(pageSize ? { pageSize } : {}),
                  ...(pageOrientation ? { pageOrientation } : {}),
                  pageBgColor,
                  localUpdatedMs: Date.now(),
                }
              : n
          )
        );
        const currentPages = pagesByNoteRef.current[noteId] || [];
        const nextPages = currentPages.map((p) => ({
          ...p,
          paperStyle,
          paperSpacing: cleanSpacing,
          ...(pageSize ? { pageSize } : {}),
          ...(pageOrientation ? { pageOrientation } : {}),
          pageBgColor,
        }));
        setPagesByNote((prev) => ({
          ...prev,
          [noteId]: nextPages,
        }));
        markNoteDirtyPending(noteId, undefined, nextPages);

        if (user && isOnline) {
          setSyncing(true);
          try {
            const noteObj = notesRef.current.find((n) => n.id === noteId);
            const batch = writeBatch(db);
            batch.update(doc(db, 'users', user.uid, 'notes', noteId), {
              title: (noteObj?.title || 'Sem título').slice(0, 200),
              folderId: noteObj?.folderId || '',
              paperStyle,
              paperSpacing: cleanSpacing,
              tags: (noteObj?.tags || []).slice(0, 15),
              isPinned: Boolean(noteObj?.isPinned),
              isFavorite: Boolean(noteObj?.isFavorite),
              richHtml: (noteObj?.richHtml || '').slice(0, 240000),
              plainText: (noteObj?.plainText || '').slice(0, 240000),
              pageCount: Math.max(1, Math.min(500, noteObj?.pageCount || currentPages.length || 1)),
              updatedAt: serverTimestamp(),
            });
            for (const pg of currentPages) {
              batch.update(doc(db, 'users', user.uid, 'notes', noteId, 'pages', pg.id), {
                paperStyle,
                paperSpacing: cleanSpacing,
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
            markNoteSynced(noteId);
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/notes/${noteId}`);
          } finally {
            setSyncing(false);
          }
        }
      }

      if (setAsDefault) {
        await updatePreferences({
          defaultPaper: paperStyle,
          defaultPaperSpacing: cleanSpacing,
        });
      }
    },
    [user, isOnline, updatePage, updatePreferences, markNoteDirtyPending, markNoteSynced]
  );

  const loadNotePagesIfNeeded = useCallback(
    async (noteId: string) => {
      if (!noteId || !user) return;
      if ((pagesByNoteRef.current[noteId] || []).length > 0) return;
      try {
        const pagesQ = query(
          collection(db, 'users', user.uid, 'notes', noteId, 'pages'),
          where('ownerId', '==', user.uid)
        );
        const snap = await getDocs(pagesQ);
        const pages = snap.docs
          .map((d) => d.data() as NotePage)
          .sort((a, b) => a.pageNumber - b.pageNumber);
        setPagesByNote((prev) => ({ ...prev, [noteId]: pages }));
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${user.uid}/notes/${noteId}/pages`
        );
      }
    },
    [user]
  );

  const clearPagesEdits = useCallback(
    async (options: {
      noteId: string;
      pageId?: string;
      scope: 'page' | 'all';
      clearStrokes: boolean;
      clearTexts: boolean;
      clearImages: boolean;
      clearAudios: boolean;
    }) => {
      const { noteId, pageId, scope, clearStrokes, clearTexts, clearImages, clearAudios } = options;
      const currentPages = pagesByNoteRef.current[noteId] || [];
      const targetPages =
        scope === 'page' && pageId ? currentPages.filter((p) => p.id === pageId) : currentPages;
      if (targetPages.length === 0) return;

      const filterBoxes = (boxes: NotePage['textBoxes'] = []) =>
        boxes.filter((tb) => {
          if (tb.kind === 'audio') {
            if (clearAudios) {
              if (tb.audioId) void deleteAudioRecording(tb.audioId);
              return false;
            }
            return true;
          }
          if (tb.kind === 'image') return !clearImages;
          return !clearTexts;
        });

      const updatedById: Record<string, NotePage> = {};
      for (const pg of targetPages) {
        updatedById[pg.id] = {
          ...pg,
          strokes: clearStrokes ? [] : pg.strokes || [],
          highlights: clearStrokes ? [] : pg.highlights || [],
          textBoxes: filterBoxes(pg.textBoxes || []),
          embeddedCharts: clearTexts ? [] : pg.embeddedCharts || [],
        };
      }

      setPagesByNote((prev) => ({
        ...prev,
        [noteId]: (prev[noteId] || []).map((p) => updatedById[p.id] || p),
      }));

      if (user) {
        setSyncing(true);
        try {
          const batch = writeBatch(db);
          for (const pg of targetPages) {
            const nextPg = updatedById[pg.id];
            batch.update(doc(db, 'users', user.uid, 'notes', noteId, 'pages', pg.id), {
              strokes: nextPg.strokes.slice(0, 400),
              highlights: nextPg.highlights.slice(0, 200),
              textBoxes: nextPg.textBoxes.slice(0, 100),
              embeddedCharts: nextPg.embeddedCharts.slice(0, 30),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `users/${user.uid}/notes/${noteId}/pages`
          );
        } finally {
          setSyncing(false);
        }
      }
    },
    [user]
  );

  const addBlankPage = useCallback(
    async (noteId: string) => {
      const existingPages = pagesByNote[noteId] || [];
      const nextNum = existingPages.length + 1;
      const pageId = `page_${nextNum}`;
      const ownerId = user?.uid || 'local_user';
      const newPage: NotePage = {
        id: pageId,
        ownerId,
        noteId,
        pageNumber: nextNum,
        extractedText: '',
        strokes: [],
        highlights: [],
        textBoxes: [],
        embeddedCharts: [],
        backgroundImage: '',
      };

      setPagesByNote((prev) => ({
        ...prev,
        [noteId]: [...(prev[noteId] || []), newPage],
      }));
      updateNote(noteId, { pageCount: nextNum });

      if (user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'notes', noteId, 'pages', pageId), {
            id: pageId,
            ownerId: user.uid,
            noteId,
            pageNumber: nextNum,
            extractedText: '',
            strokes: [],
            highlights: [],
            textBoxes: [],
            embeddedCharts: [],
            backgroundImage: '',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `users/${user.uid}/notes/${noteId}/pages/${pageId}`
          );
        }
      }
      return newPage;
    },
    [user, pagesByNote, updateNote]
  );

  const insertPdfPagesIntoNote = useCallback(
    async (
      noteId: string,
      importedPages: Array<{
        pageNumber: number;
        extractedText: string;
        backgroundImage: string;
        customWidth?: number;
        customHeight?: number;
        pdfTextItems?: PdfTextSpan[];
      }>,
      position: 'before' | 'after'
    ) => {
      const targetNote = notesRef.current.find((n) => n.id === noteId);
      if (!targetNote || importedPages.length === 0) return [];
      const ownerId = user?.uid || 'local_user';
      const existing = pagesByNoteRef.current[noteId] || [];

      const newBuilt: NotePage[] = importedPages.map((p, idx) => ({
        id: makeSafeId(`page_imp_${idx + 1}`),
        ownerId,
        noteId,
        pageNumber: idx + 1,
        extractedText: (p.extractedText || '').slice(0, 95000),
        strokes: [],
        highlights: [],
        textBoxes: [],
        embeddedCharts: [],
        backgroundImage: (p.backgroundImage || '').slice(0, 395000),
        ...(p.customWidth ? { customWidth: p.customWidth } : {}),
        ...(p.customHeight ? { customHeight: p.customHeight } : {}),
        ...(p.pdfTextItems && p.pdfTextItems.length > 0 ? { pdfTextItems: p.pdfTextItems } : {}),
      }));

      const nextLayout = {
        notes: { ...pageLayoutRef.current.notes },
        pages: { ...pageLayoutRef.current.pages },
      };
      let layoutChanged = false;
      for (const pg of newBuilt) {
        if (pg.customWidth && pg.customHeight) {
          nextLayout.pages[pg.id] = {
            ...(nextLayout.pages[pg.id] || {}),
            customWidth: pg.customWidth,
            customHeight: pg.customHeight,
          };
          layoutChanged = true;
        }
      }
      if (layoutChanged) {
        pageLayoutRef.current = nextLayout;
        savePageLayoutMeta(nextLayout);
      }

      const combinedRaw = position === 'before' ? [...newBuilt, ...existing] : [...existing, ...newBuilt];
      const combined = combinedRaw.map((pg, idx) => ({
        ...pg,
        pageNumber: idx + 1,
      }));

      const combinedPlain = [
        ...(position === 'before' ? newBuilt.map((p) => p.extractedText) : [targetNote.plainText || '']),
        ...(position === 'before' ? [targetNote.plainText || ''] : newBuilt.map((p) => p.extractedText)),
      ]
        .filter(Boolean)
        .join('\n\n')
        .slice(0, 240000);

      setPagesByNote((prev) => ({ ...prev, [noteId]: combined }));
      const nextNote: StudyNote = {
        ...targetNote,
        pageCount: combined.length,
        plainText: combinedPlain,
        localUpdatedMs: Date.now(),
      };
      setNotes((prev) => prev.map((n) => (n.id === noteId ? nextNote : n)));
      markNoteDirtyPending(noteId, nextNote, combined);

      if (user && isOnline) {
        setSyncing(true);
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', user.uid, 'notes', noteId), {
            pageCount: combined.length,
            plainText: combinedPlain,
            updatedAt: serverTimestamp(),
          });
          for (const pg of combined) {
            batch.set(
              doc(db, 'users', user.uid, 'notes', noteId, 'pages', pg.id),
              {
                id: pg.id,
                ownerId: user.uid,
                noteId,
                pageNumber: pg.pageNumber,
                extractedText: pg.extractedText.slice(0, 95000),
                strokes: (pg.strokes || []).slice(0, 400),
                highlights: (pg.highlights || []).slice(0, 200),
                textBoxes: (pg.textBoxes || []).slice(0, 100),
                embeddedCharts: (pg.embeddedCharts || []).slice(0, 30),
                backgroundImage: (pg.backgroundImage || '').slice(0, 395000),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
          await batch.commit();
          markNoteSynced(noteId);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/notes/${noteId}`);
        } finally {
          setSyncing(false);
        }
      }
      return combined;
    },
    [user, isOnline, markNoteDirtyPending, markNoteSynced]
  );

  const reorderFolder = useCallback((sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    setFolders((prev) => {
      const sIdx = prev.findIndex((f) => f.id === sourceId);
      const tIdx = prev.findIndex((f) => f.id === targetId);
      if (sIdx < 0 || tIdx < 0) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(sIdx, 1);
      const insertAt = copy.findIndex((f) => f.id === targetId);
      copy.splice(insertAt < 0 ? tIdx : insertAt, 0, moved);
      return copy.map((f, idx) => ({ ...f, sortOrder: idx + 1 }));
    });
  }, []);

  const reorderNote = useCallback(
    (sourceId: string, targetId: string, targetFolderId?: string) => {
      if (!sourceId || sourceId === targetId) return;
      setNotes((prev) => {
        const sIdx = prev.findIndex((n) => n.id === sourceId);
        if (sIdx < 0) return prev;
        const copy = [...prev];
        const [movedRaw] = copy.splice(sIdx, 1);
        const moved =
          targetFolderId !== undefined ? { ...movedRaw, folderId: targetFolderId } : movedRaw;
        const tIdx = copy.findIndex((n) => n.id === targetId);
        if (tIdx < 0) {
          copy.push(moved);
        } else {
          copy.splice(tIdx, 0, moved);
        }
        return copy.map((n, idx) => ({ ...n, sortOrder: idx + 1 }));
      });
      if (targetFolderId !== undefined) {
        markNoteDirtyPending(sourceId);
      }
    },
    [markNoteDirtyPending]
  );

  const restoreBackupBundle = useCallback(
    async (manifest: CadernoBackupManifest, mode: 'merge' | 'replace') => {
      const ownerId = user?.uid || 'local_user';
      await applyAuxBackupMetadata(manifest);

      const importedFolders = (manifest.folders || []).map((f) => ({
        ...f,
        ownerId,
      }));
      const importedNotes = (manifest.notes || []).map((n) => ({
        ...n,
        ownerId,
        localUpdatedMs: n.localUpdatedMs || Date.now(),
      }));
      const importedPages: Record<string, NotePage[]> = {};
      const nextLayout = {
        notes: { ...pageLayoutRef.current.notes },
        pages: { ...pageLayoutRef.current.pages },
      };

      for (const n of importedNotes) {
        const list = (manifest.pagesByNote?.[n.id] || []).map((pg) => {
          const cloned = { ...pg, ownerId, noteId: n.id };
          if (cloned.customWidth && cloned.customHeight) {
            nextLayout.pages[cloned.id] = {
              ...(nextLayout.pages[cloned.id] || {}),
              customWidth: cloned.customWidth,
              customHeight: cloned.customHeight,
            };
          }
          return cloned;
        });
        importedPages[n.id] = list;
        if (n.pageSize || n.pageOrientation || n.pageBgColor) {
          nextLayout.notes[n.id] = {
            ...(nextLayout.notes[n.id] || {}),
            pageSize: n.pageSize,
            pageOrientation: n.pageOrientation,
            pageBgColor: n.pageBgColor,
          };
        }
      }

      pageLayoutRef.current = nextLayout;
      savePageLayoutMeta(nextLayout);

      if (mode === 'replace' && manifest.scope === 'full') {
        setFolders(importedFolders);
        setNotes(importedNotes);
        setPagesByNote(importedPages);
        if (Array.isArray(manifest.editais) && manifest.editais.length > 0) {
          setEditais(manifest.editais.map((ed) => ({ ...ed, ownerId })));
        }
        if (importedNotes[0]) {
          setActiveNoteId(importedNotes[0].id);
        }
      } else {
        setFolders((prev) => {
          const map = new Map(prev.map((f) => [f.id, f]));
          for (const f of importedFolders) map.set(f.id, f);
          return Array.from(map.values());
        });
        setNotes((prev) => {
          const map = new Map(prev.map((n) => [n.id, n]));
          for (const n of importedNotes) map.set(n.id, n);
          return Array.from(map.values());
        });
        setPagesByNote((prev) => ({
          ...prev,
          ...importedPages,
        }));
        if (Array.isArray(manifest.editais) && manifest.editais.length > 0) {
          setEditais((prev) => {
            const map = new Map(prev.map((e) => [e.id, e]));
            for (const ed of manifest.editais) map.set(ed.id, { ...ed, ownerId });
            return Array.from(map.values());
          });
        }
      }

      if (manifest.prefs) {
        setPrefs((prev) => ({
          ...prev,
          ...(manifest.prefs || {}),
        }));
      }

      for (const f of importedFolders) markFolderPending(f.id);
      for (const n of importedNotes) {
        markNoteDirtyPending(n.id, n, importedPages[n.id] || []);
        if (n.docType === 'pdf') {
          setRecentModifiedPdfIds(recordRecentPdfModified(n.id));
        }
      }
      return {
        foldersRestored: importedFolders.length,
        notesRestored: importedNotes.length,
      };
    },
    [user, markFolderPending, markNoteDirtyPending]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      setNotes((prev) => {
        const remaining = prev.filter((n) => n.id !== noteId);
        if (activeNoteId === noteId) {
          setActiveNoteId(remaining[0]?.id || '');
        }
        return remaining;
      });
      setDriveLinks((prev) => {
        if (!prev[noteId]) return prev;
        const copy = { ...prev };
        delete copy[noteId];
        return copy;
      });
      clearTempDraftForNote(noteId);
      setRecentModifiedPdfIds(removeRecentPdfId(noteId));
      setDirtyNoteIds((prev) => {
        const next = new Set(prev);
        next.delete(noteId);
        return next;
      });
      setPendingNoteIds((prev) => {
        const next = new Set(prev);
        next.delete(noteId);
        return next;
      });
      if (user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'notes', noteId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/notes/${noteId}`);
        }
      }
    },
    [user, activeNoteId, clearTempDraftForNote]
  );

  const flushNoteSync = useCallback(
    async (noteId: string) => {
      // Cancel pending debounce timers for this note
      Object.keys(saveTimersRef.current).forEach((key) => {
        if (key === `note_${noteId}` || key.startsWith(`page_${noteId}_`)) {
          window.clearTimeout(saveTimersRef.current[key]);
          delete saveTimersRef.current[key];
        }
      });

      const currentNote = notesRef.current.find((n) => n.id === noteId);
      const currentPages = pagesByNoteRef.current[noteId] || [];
      if (!currentNote) return;

      committedSnapshotsRef.current[noteId] = {
        note: currentNote,
        pages: currentPages,
      };
      clearTempDraftForNote(noteId);
      setDirtyNoteIds((prev) => {
        const next = new Set(prev);
        next.delete(noteId);
        return next;
      });

      if (!user || !isOnline) {
        return;
      }

      setSyncing(true);
      try {
        const batch = writeBatch(db);
        const effectivePaper = currentNote.paperStyle || 'lined';
        batch.set(
          doc(db, 'users', user.uid, 'notes', noteId),
          {
            id: currentNote.id,
            ownerId: user.uid,
            folderId: currentNote.folderId || '',
            title: (currentNote.title || 'Sem título').slice(0, 200),
            docType: currentNote.docType || 'note',
            paperStyle: effectivePaper,
            paperSpacing: clampPaperSpacing(currentNote.paperSpacing, effectivePaper),
            tags: (currentNote.tags || []).slice(0, 15),
            isPinned: Boolean(currentNote.isPinned),
            isFavorite: Boolean(currentNote.isFavorite),
            richHtml: (currentNote.richHtml || '').slice(0, 240000),
            plainText: (currentNote.plainText || '').slice(0, 240000),
            pageCount: Math.max(1, Math.min(500, currentNote.pageCount || currentPages.length || 1)),
            pdfFileName: (currentNote.pdfFileName || '').slice(0, 250),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        for (const pg of currentPages) {
          const pPayload: Record<string, unknown> = {
            id: pg.id,
            ownerId: user.uid,
            noteId,
            pageNumber: pg.pageNumber || 1,
            extractedText: (pg.extractedText || '').slice(0, 95000),
            strokes: (pg.strokes || []).slice(0, 400),
            highlights: (pg.highlights || []).slice(0, 200),
            textBoxes: (pg.textBoxes || []).slice(0, 100),
            embeddedCharts: (pg.embeddedCharts || []).slice(0, 30),
            backgroundImage: (pg.backgroundImage || '').slice(0, 395000),
            updatedAt: serverTimestamp(),
          };
          if (pg.paperStyle !== undefined) pPayload.paperStyle = pg.paperStyle;
          if (pg.paperSpacing !== undefined) {
            pPayload.paperSpacing = clampPaperSpacing(pg.paperSpacing, pg.paperStyle || effectivePaper);
          }
          batch.set(doc(db, 'users', user.uid, 'notes', noteId, 'pages', pg.id), pPayload, {
            merge: true,
          });
        }
        await batch.commit();
        markNoteSynced(noteId);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/notes/${noteId}`);
      } finally {
        setSyncing(false);
      }
    },
    [user, isOnline, clearTempDraftForNote, markNoteSynced]
  );

  const discardNoteChanges = useCallback(
    async (noteId: string) => {
      Object.keys(saveTimersRef.current).forEach((key) => {
        if (key === `note_${noteId}` || key.startsWith(`page_${noteId}_`)) {
          window.clearTimeout(saveTimersRef.current[key]);
          delete saveTimersRef.current[key];
        }
      });
      const snapshot = committedSnapshotsRef.current[noteId];
      if (snapshot) {
        setNotes((prev) => prev.map((n) => (n.id === noteId ? snapshot.note : n)));
        setPagesByNote((prev) => ({ ...prev, [noteId]: snapshot.pages }));
      }
      clearTempDraftForNote(noteId);
      setDirtyNoteIds((prev) => {
        const next = new Set(prev);
        next.delete(noteId);
        return next;
      });
      setPendingNoteIds((prev) => {
        const next = new Set(prev);
        next.delete(noteId);
        return next;
      });
    },
    [clearTempDraftForNote]
  );

  const syncFolderToCloud = useCallback(
    async (folderId: string) => {
      const f = foldersRef.current.find((item) => item.id === folderId);
      if (!f || !user || !isOnline) return;
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'folders', f.id),
          {
            id: f.id,
            ownerId: user.uid,
            name: f.name.slice(0, 100),
            parentId: f.parentId || '',
            color: (f.color || '#1d4ed8').slice(0, 24),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        markFolderSynced(folderId);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/folders/${folderId}`);
      }
    },
    [user, isOnline, markFolderSynced]
  );

  // Flush pending folder/note updates automatically when returning online while authenticated
  useEffect(() => {
    if (!user || !isOnline) return;
    Array.from(pendingFolderIdsRef.current).forEach((fid) => {
      void syncFolderToCloud(fid);
    });
    Array.from(pendingNoteIdsRef.current).forEach((nid) => {
      if (!tempDraftsRef.current[nid]) {
        void flushNoteSync(nid);
      }
    });
  }, [user, isOnline, syncFolderToCloud, flushNoteSync]);

  const getNoteSyncStatus = useCallback(
    (noteId: string): SyncStatus => {
      if (pendingNoteIds.has(noteId)) return 'pending';
      if (user && syncedNoteIds.has(noteId)) return 'synced';
      return 'offline';
    },
    [pendingNoteIds, syncedNoteIds, user]
  );

  const getFolderSyncStatus = useCallback(
    (folderId: string): SyncStatus => {
      if (pendingFolderIds.has(folderId)) return 'pending';
      const hasPendingNote = notes.some(
        (n) => n.folderId === folderId && pendingNoteIds.has(n.id)
      );
      if (hasPendingNote) return 'pending';
      const hasPendingChild = folders.some(
        (f) => f.parentId === folderId && pendingFolderIds.has(f.id)
      );
      if (hasPendingChild) return 'pending';
      if (user && syncedFolderIds.has(folderId)) return 'synced';
      return 'offline';
    },
    [pendingFolderIds, pendingNoteIds, syncedFolderIds, notes, folders, user]
  );

  const isNoteDirty = useCallback(
    (noteId: string) => dirtyNoteIds.has(noteId) || pendingNoteIds.has(noteId),
    [dirtyNoteIds, pendingNoteIds]
  );

  const recordPdfAccess = useCallback((noteId: string) => {
    const target = notesRef.current.find((n) => n.id === noteId);
    if (target?.docType === 'pdf') {
      setRecentModifiedPdfIds(recordRecentPdfModified(noteId));
    }
  }, []);

  const saveAiInsight = useCallback(
    async (insight: Omit<AiInsight, 'id' | 'ownerId' | 'createdAt'>) => {
      const id = makeSafeId('ai');
      const ownerId = user?.uid || 'local_user';
      const record: AiInsight = { ...insight, id, ownerId };
      setInsightsByNote((prev) => ({
        ...prev,
        [insight.noteId]: [record, ...(prev[insight.noteId] || [])],
      }));
      if (user) {
        try {
          await setDoc(
            doc(db, 'users', user.uid, 'notes', insight.noteId, 'aiInsights', id),
            {
              id,
              ownerId: user.uid,
              noteId: insight.noteId,
              kind: insight.kind,
              scope: insight.scope,
              prompt: insight.prompt.slice(0, 4000),
              response: insight.response.slice(0, 95000),
              createdAt: serverTimestamp(),
            }
          );
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `users/${user.uid}/notes/${insight.noteId}/aiInsights/${id}`
          );
        }
      }
    },
    [user]
  );

  const saveNewEdital = useCallback(
    async (input: {
      title: string;
      fileName: string;
      selectedCargoId: string;
      selectedCargoName: string;
      cargos: EditalTrack['cargos'];
      topics: EditalTrack['topics'];
    }) => {
      const id = makeSafeId('edital');
      const ownerId = user?.uid || 'local_user';
      const cleanCargos = (input.cargos || []).slice(0, 40).map((c) => ({
        id: String(c.id).slice(0, 100),
        name: String(c.name).slice(0, 180),
        summary: String(c.summary || '').slice(0, 180),
        disciplines: (c.disciplines || []).slice(0, 25).map((d) => ({
          name: String(d.name).slice(0, 120),
          topics: (d.topics || []).slice(0, 40).map((t) => String(t).slice(0, 220)),
        })),
      }));
      const cleanTopics = (input.topics || []).slice(0, 300).map((t) => ({
        id: String(t.id).slice(0, 100),
        discipline: String(t.discipline).slice(0, 120),
        title: String(t.title).slice(0, 240),
        cargo: String(t.cargo).slice(0, 180),
        completed: Boolean(t.completed),
        linkedNoteId: t.linkedNoteId ? String(t.linkedNoteId).slice(0, 128) : '',
        linkedNoteTitle: t.linkedNoteTitle ? String(t.linkedNoteTitle).slice(0, 200) : '',
        completedAtMs: t.completedAtMs || 0,
      }));

      const newTrack: EditalTrack = {
        id,
        ownerId,
        title: (input.title || 'Edital de Concurso').trim().slice(0, 220),
        fileName: (input.fileName || 'edital.pdf').slice(0, 255),
        selectedCargoId: (input.selectedCargoId || '').slice(0, 128),
        selectedCargoName: (input.selectedCargoName || '').slice(0, 220),
        cargos: cleanCargos,
        topics: cleanTopics,
        localUpdatedMs: Date.now(),
      };

      setEditais((prev) => [newTrack, ...prev]);
      setActiveEditalId(id);

      if (user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'editais', id), {
            id: newTrack.id,
            ownerId: user.uid,
            title: newTrack.title,
            fileName: newTrack.fileName,
            selectedCargoId: newTrack.selectedCargoId,
            selectedCargoName: newTrack.selectedCargoName,
            cargos: cleanCargos.map((c) => ({
              id: c.id,
              name: c.name,
              summary: c.summary || '',
            })),
            topics: cleanTopics,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/editais/${id}`);
        }
      }
      return newTrack;
    },
    [user]
  );

  const updateEdital = useCallback(
    async (
      editalId: string,
      patch: Partial<Pick<EditalTrack, 'title' | 'selectedCargoId' | 'selectedCargoName' | 'cargos' | 'topics'>>
    ) => {
      const existing = editais.find((e) => e.id === editalId);
      if (!existing) return;
      const merged: EditalTrack = {
        ...existing,
        ...patch,
        localUpdatedMs: Date.now(),
      };
      setEditais((prev) => prev.map((e) => (e.id === editalId ? merged : e)));

      if (user) {
        try {
          await updateDoc(doc(db, 'users', user.uid, 'editais', editalId), {
            title: (merged.title || 'Edital').slice(0, 220),
            selectedCargoId: (merged.selectedCargoId || '').slice(0, 128),
            selectedCargoName: (merged.selectedCargoName || '').slice(0, 220),
            cargos: (merged.cargos || []).slice(0, 40).map((c) => ({
              id: String(c.id).slice(0, 100),
              name: String(c.name).slice(0, 180),
              summary: String(c.summary || '').slice(0, 180),
            })),
            topics: (merged.topics || []).slice(0, 300).map((t) => ({
              id: String(t.id).slice(0, 100),
              discipline: String(t.discipline).slice(0, 120),
              title: String(t.title).slice(0, 240),
              cargo: String(t.cargo).slice(0, 180),
              completed: Boolean(t.completed),
              linkedNoteId: t.linkedNoteId ? String(t.linkedNoteId).slice(0, 128) : '',
              linkedNoteTitle: t.linkedNoteTitle ? String(t.linkedNoteTitle).slice(0, 200) : '',
              completedAtMs: t.completedAtMs || 0,
            })),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/editais/${editalId}`);
        }
      }
    },
    [user, editais]
  );

  const deleteEdital = useCallback(
    async (editalId: string) => {
      setEditais((prev) => {
        const remaining = prev.filter((e) => e.id !== editalId);
        if (activeEditalId === editalId) {
          setActiveEditalId(remaining[0]?.id || '');
        }
        return remaining;
      });
      if (user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'editais', editalId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/editais/${editalId}`);
        }
      }
    },
    [user, activeEditalId]
  );

  return {
    user,
    authReady,
    authError,
    syncing,
    isOnline,
    driveAccessToken,
    driveLinks,
    prefs,
    folders,
    notes,
    pagesByNote,
    insightsByNote,
    editais,
    activeEditalId,
    setActiveEditalId,
    activeNoteId,
    setActiveNoteId,
    recentModifiedPdfIds,
    getNoteSyncStatus,
    getFolderSyncStatus,
    isNoteDirty,
    flushNoteSync,
    discardNoteChanges,
    syncFolderToCloud,
    recordPdfAccess,
    loginWithGoogle,
    connectGoogleDrive: loginWithGoogle,
    logout,
    setDriveLink,
    updateDriveLinkSyncTime,
    updatePreferences,
    createFolder,
    renameFolder,
    moveFolder,
    deleteFolder,
    createNote,
    updateNote,
    updatePage,
    applyPageFormat,
    loadNotePagesIfNeeded,
    clearPagesEdits,
    addBlankPage,
    insertPdfPagesIntoNote,
    reorderFolder,
    reorderNote,
    restoreBackupBundle,
    deleteNote,
    saveAiInsight,
    saveNewEdital,
    updateEdital,
    deleteEdital,
  };
}
