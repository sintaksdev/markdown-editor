import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DEFAULT_PREFERENCES,
  createId,
  type DocumentRecord,
  type EditorPreferences,
  type Snapshot,
} from '../lib/types';

interface EditorDatabase extends DBSchema {
  documents: {
    key: string;
    value: DocumentRecord;
    indexes: { 'by-updated': number };
  };
  preferences: {
    key: string;
    value: EditorPreferences;
  };
  snapshots: {
    key: string;
    value: Snapshot;
    indexes: { 'by-doc': string };
  };
}

const DB_NAME = 'sintaks-editor-db';
const DB_VERSION = 1;
const MAX_SNAPSHOTS_PER_DOC = 20;

let database: Promise<IDBPDatabase<EditorDatabase>> | null = null;

const getDb = (): Promise<IDBPDatabase<EditorDatabase>> | null => {
  if (typeof indexedDB === 'undefined') return null;
  database ??= openDB<EditorDatabase>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('documents')) {
        const store = db.createObjectStore('documents', { keyPath: 'id' });
        store.createIndex('by-updated', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('preferences')) {
        db.createObjectStore('preferences');
      }
      if (!db.objectStoreNames.contains('snapshots')) {
        const store = db.createObjectStore('snapshots', { keyPath: 'id' });
        store.createIndex('by-doc', 'docId');
      }
    },
  });
  return database;
};

export const loadDocuments = async (): Promise<DocumentRecord[]> => {
  const db = getDb();
  if (!db) return [];
  try {
    return await (await db).getAll('documents');
  } catch {
    return [];
  }
};

export const saveDocument = async (doc: DocumentRecord): Promise<boolean> => {
  const db = getDb();
  if (!db) return false;
  try {
    await (await db).put('documents', doc);
    return true;
  } catch {
    return false;
  }
};

export const removeDocument = async (id: string): Promise<void> => {
  const db = getDb();
  if (!db) return;
  try {
    const handle = await db;
    await handle.delete('documents', id);
    const snapshotIds = await handle.getAllKeysFromIndex('snapshots', 'by-doc', id);
    await Promise.all(snapshotIds.map((snapshotId) => handle.delete('snapshots', snapshotId)));
  } catch {
    // storage is best-effort; the UI surfaces failures through save state
  }
};

export const loadPreferences = async (): Promise<EditorPreferences | null> => {
  const db = getDb();
  if (!db) return null;
  try {
    return (await (await db).get('preferences', 'editor')) ?? null;
  } catch {
    return null;
  }
};

export const savePreferences = async (preferences: EditorPreferences): Promise<void> => {
  const db = getDb();
  if (!db) return;
  try {
    await (await db).put('preferences', preferences, 'editor');
  } catch {
    // ignore quota / private mode failures
  }
};

export const addSnapshot = async (
  docId: string,
  content: string,
  type: DocumentRecord['type'],
  reason: Snapshot['reason'],
): Promise<void> => {
  const db = getDb();
  if (!db) return;
  try {
    const handle = await db;
    const snapshot: Snapshot = {
      id: createId(),
      docId,
      content,
      type,
      createdAt: Date.now(),
      reason,
    };
    await handle.put('snapshots', snapshot);
    const all = await handle.getAllFromIndex('snapshots', 'by-doc', docId);
    const stale = all
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(MAX_SNAPSHOTS_PER_DOC);
    await Promise.all(stale.map((entry) => handle.delete('snapshots', entry.id)));
  } catch {
    // snapshots are a safety net, never a hard dependency
  }
};

export const loadSnapshots = async (docId: string): Promise<Snapshot[]> => {
  const db = getDb();
  if (!db) return [];
  try {
    const snapshots = await (await db).getAllFromIndex('snapshots', 'by-doc', docId);
    return snapshots.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
};

export const requestPersistentStorage = async (): Promise<boolean> => {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
};

export { DEFAULT_PREFERENCES, MAX_SNAPSHOTS_PER_DOC };
