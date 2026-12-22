import {
  addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy,
  query, updateDoc,
} from 'firebase/firestore';

import { db } from '../firebase/config';
import { MAP_ID, MAP_IDS } from '../config/site';
import { COLLECTIONS } from '../config/collections';
import { fromDoc } from '../lib/Quote';

export const QUOTATIONS = COLLECTIONS.quotations;

const col = () => collection(db, QUOTATIONS);

const ts = (v) => {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v.seconds === 'number') return v.seconds * 1000;
  const t = (v instanceof Date ? v : new Date(v)).getTime();
  return Number.isNaN(t) ? 0 : t;
};

/* Field names a quotation's owner uid might be stored under. */
const OWNER_FIELDS = [
  'createdByUid', 'created_by_uid', 'createdBy', 'employeeId',
  'employeeUid', 'userId', 'uid',
];

const ownedBy = (raw, uid) =>
  OWNER_FIELDS.some((f) => raw[f] != null && String(raw[f]) === String(uid));

export async function createQuotation(data) {
  const ref = await addDoc(col(), data);
  return ref.id;
}

export function updateQuotation(id, data) {
  return updateDoc(doc(db, QUOTATIONS, id), data);
}

export function deleteQuotation(id) {
  return deleteDoc(doc(db, QUOTATIONS, id));
}

export async function getQuotation(id) {
  const snap = await getDoc(doc(db, QUOTATIONS, id));
  return snap.exists() ? fromDoc(snap.data(), snap.id) : null;
}

export function watchAllQuotations(onChange, onError) {
  return onSnapshot(
    query(col(), orderBy('quotationDate', 'desc')),
    (snap) => onChange(snap.docs.map((d) => fromDoc(d.data(), d.id))),
    onError,
  );
}

/**
 * Live quotations for one employee. No composite index needed.
 * Reads the collection and matches the owner in JS, so it still works
 * when the owner field has a different name in older documents.
 */
export function watchEmployeeQuotations(uid, onChange, onError, { isAdmin = false } = {}) {
  return onSnapshot(
    col(),
    (snap) => {
      try {
        const all = snap.docs.map((d) => ({ id: d.id, raw: d.data() }));
        const filtered = isAdmin
          ? all
          : all.filter((x) => ownedBy(x.raw, uid));
        const list = filtered.map((x) => fromDoc(x.raw, x.id));
        list.sort((a, b) => ts(b.quotationDate) - ts(a.quotationDate));
        onChange(list);
      } catch (e) {
        // fromDoc throwing here would otherwise leave the list stuck on "Loading"
        console.error('[quotations] processing failed', e);
        onError(e);
      }
    },
    onError,
  );
}

export async function fetchMaps() {
  const ids = MAP_IDS.length ? MAP_IDS : (MAP_ID ? [MAP_ID] : []);
  if (!ids.length) return [];
  const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, COLLECTIONS.maps, id))));
  return snaps
    .filter((s) => s.exists())
    .map((s) => ({ id: s.id, ...s.data() }))
    .filter((m) => m.isEnabled !== false);
}