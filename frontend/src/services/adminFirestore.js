import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import app, { db, isFirebaseConfigured } from '../firebase.js';

export const COLLECTIONS = [
  'users',
  'groups',
  'friendships',
  'presence',
  'reports',
];

export function isTimestampLike(val) {
  return (
    val &&
    typeof val === 'object' &&
    (typeof val.toDate === 'function' ||
      (typeof val.seconds === 'number' && typeof val.nanoseconds === 'number'))
  );
}

export function toDateObj(val) {
  if (!val) return null;
  if (typeof val.toDate === 'function') return val.toDate();
  if (typeof val === 'object' && typeof val.seconds === 'number') {
    return new Date(val.seconds * 1000);
  }
  if (typeof val === 'number') return new Date(val);
  if (typeof val === 'string') {
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function formatDateTime(val) {
  const d = toDateObj(val);
  if (!d) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDuration(startVal, endVal) {
  const start = toDateObj(startVal);
  const end = toDateObj(endVal);
  if (!start || !end) return '—';
  const sec = Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000));
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

export function serializeValue(val) {
  if (isTimestampLike(val)) {
    const d = toDateObj(val);
    return d ? d.toISOString() : String(val);
  }
  if (Array.isArray(val)) return val.map(serializeValue);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = serializeValue(v);
    }
    return out;
  }
  return val;
}

export function formatCellValue(val) {
  if (val === undefined || val === null || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (isTimestampLike(val)) return formatDateTime(val);
  if (Array.isArray(val)) return `[${val.length}]`;
  if (typeof val === 'object') return JSON.stringify(serializeValue(val));
  return String(val);
}

/**
 * Subscribe in real-time to a single Firestore collection.
 * Falls back gracefully on permission/network errors.
 */
export function subscribeCollection(name, onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onError?.(new Error('Firebase is not configured. Check frontend/.env'));
    return () => {};
  }
  return onSnapshot(
    collection(db, name),
    (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(docs);
    },
    (err) => {
      console.warn(`[Firestore] Error reading "${name}":`, err);
      onError?.(err);
    }
  );
}

export async function fetchCollectionOnce(name) {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, name));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function deleteDocument(collectionName, docId) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  await deleteDoc(doc(db, collectionName, docId));
}

/**
 * Deletes a user from Firebase Auth (via Cloud Function `adminDeleteUser` if deployed)
 * AND cleans up their Firestore profile, subcollections, username, and presence.
 */
export async function deleteUserCompletely(user) {
  if (!isFirebaseConfigured || !db || !user?.id) {
    throw new Error('Firebase is not configured.');
  }
  const uid = user.id;
  const username = user.username || null;

  // 1. Try Cloud Function first (deletes from BOTH Firebase Auth + Firestore)
  if (app) {
    try {
      const fn = httpsCallable(getFunctions(app), 'adminDeleteUser');
      const res = await fn({ uid, username });
      return {
        authDeleted: Boolean(res.data?.authDeleted),
        firestoreDeleted: true,
        via: 'function',
      };
    } catch {
      // Cloud Function not deployed yet (e.g., Spark plan) — fall back to Firestore cleanup
    }
  }

  // 2. Fallback: Clean up all Firestore documents allowed by isAdmin()
  await deleteDoc(doc(db, 'users', uid));
  await Promise.allSettled([
    deleteDoc(doc(db, 'presence', uid)),
    username ? deleteDoc(doc(db, 'usernames', String(username).toLowerCase())) : Promise.resolve(),
  ]);

  return {
    authDeleted: false,
    firestoreDeleted: true,
    via: 'client',
  };
}

export async function updateUser(uid, updates) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const payload = { ...updates, updatedAt: serverTimestamp() };
  if (typeof updates.name === 'string') {
    payload.name = updates.name.trim();
    payload.nameLower = payload.name.toLowerCase();
  }
  await updateDoc(doc(db, 'users', uid), payload);
}

export async function setUserBlocked(uid, blocked) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  await updateDoc(doc(db, 'users', uid), {
    blocked: Boolean(blocked),
    blockedAt: blocked ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
  });
}

export async function fetchUserPrivateAccount(uid) {
  if (!isFirebaseConfigured || !db) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'account'));
    return snap.exists() ? snap.data() : null;
  } catch {
    return null;
  }
}

export async function fetchUserHiddenPhoto(uid) {
  if (!isFirebaseConfigured || !db) return null;
  for (const audience of ['friends', 'me']) {
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'photo', audience));
      if (snap.exists() && snap.data()?.photoUrl) {
        return snap.data().photoUrl;
      }
    } catch {
      // continue
    }
  }
  return null;
}

export async function fetchUserDetails(uid) {
  if (!isFirebaseConfigured || !db) return {};
  const merged = {};
  for (const audience of ['everyone', 'friends', 'me']) {
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'details', audience));
      if (snap.exists()) {
        Object.assign(merged, snap.data());
      }
    } catch {
      // continue
    }
  }
  return merged;
}

export async function fetchUserBlockedList(uid) {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'blocked'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

export function subscribeUserPrivateAccount(uid, onData) {
  if (!isFirebaseConfigured || !db || !uid) return () => {};
  return onSnapshot(
    doc(db, 'users', uid, 'private', 'account'),
    (snap) => onData(snap.exists() ? snap.data() : {}),
    () => {}
  );
}

export function subscribeUserBlocked(uid, onData) {
  if (!isFirebaseConfigured || !db || !uid) return () => {};
  return onSnapshot(
    collection(db, 'users', uid, 'blocked'),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => {}
  );
}

export function resolveUserPhoto(user, hiddenPhotosMap = {}) {
  if (!user) return null;
  return (
    user.photoUrl ||
    user.photoURL ||
    user.avatar ||
    user.profilePic ||
    hiddenPhotosMap[user.id] ||
    null
  );
}
