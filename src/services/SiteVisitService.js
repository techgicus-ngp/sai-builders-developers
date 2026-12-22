import {
  addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc,
} from 'firebase/firestore';
import {
  deleteObject, getDownloadURL, ref as storageRef, uploadBytesResumable,
} from 'firebase/storage';

import { db, storage } from '../firebase/config';
import { COLLECTIONS } from '../config/collections';
import { userUid } from '../lib/Quote';
import { sessionUser } from '../lib/Session';

export const SITE_VISITS = COLLECTIONS.siteVisits;

const col = () => collection(db, SITE_VISITS);

const asDate = (v) => {
  if (!v) return null;
  if (typeof v.toDate === 'function') return v.toDate();
  if (typeof v.seconds === 'number') return new Date(v.seconds * 1000);
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

const ts = (v) => {
  const d = asDate(v);
  return d ? d.getTime() : 0;
};

const normalizeLocation = (loc) => {
  if (!loc || typeof loc !== 'object') return null;
  const lat = Number(loc.lat);
  const lng = Number(loc.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    lat,
    lng,
    accuracy: Number.isFinite(Number(loc.accuracy)) ? Number(loc.accuracy) : null,
    capturedAt: loc.capturedAt || '',
  };
};

const normalizePhotos = (list) => {
  if (!Array.isArray(list)) return [];
  return list
    .filter((p) => p && typeof p.url === 'string' && p.url)
    .map((p) => ({
      url: p.url,
      storagePath: p.storagePath || '',
      name: p.name || 'Site photo',
    }));
};

export function siteVisitFromDoc(data = {}, id) {
  return {
    id,
    visitorName: data.visitorName || '',
    mobileNumber: data.mobileNumber || '',
    projectId: data.projectId || '',
    projectName: data.projectName || '',
    plotNumber: data.plotNumber || '',
    visitDate: asDate(data.visitDate) || asDate(data.createdAt) || new Date(),
    visitTime: data.visitTime || '',
    status: data.status || 'scheduled',
    notes: data.notes || '',
    locationLabel: data.locationLabel || '',
    location: normalizeLocation(data.location),
    photos: normalizePhotos(data.photos),
    createdByUid: data.createdByUid || '',
    createdByName: data.createdByName || '',
    createdAt: asDate(data.createdAt),
  };
}

export function buildSiteVisitPayload(form, user) {
  const stored = sessionUser();
  const dateObj = form.visitDate ? new Date(`${form.visitDate}T00:00:00`) : new Date();
  return {
    visitorName: (form.visitorName || '').trim(),
    mobileNumber: (form.mobileNumber || '').trim(),
    projectId: (form.projectId || '').trim(),
    projectName: (form.projectName || '').trim(),
    plotNumber: (form.plotNumber || '').trim(),
    visitDate: Number.isNaN(dateObj.getTime()) ? new Date() : dateObj,
    visitTime: (form.visitTime || '').trim(),
    status: form.status || 'scheduled',
    notes: (form.notes || '').trim(),
    locationLabel: (form.locationLabel || '').trim(),
    location: normalizeLocation(form.location),
    photos: normalizePhotos(form.photos),
    createdByUid: userUid(user),
    createdByName: user?.name || user?.displayName || stored?.name || '',
  };
}

export async function uploadSiteVisitPhoto(file, uid = 'staff', onProgress) {
  const safe = (file.name || 'visit-photo.jpg').replace(/[^A-Za-z0-9.-]/g, '_');
  const path = `site_visits/${uid || 'staff'}/${Date.now()}_${safe}`;
  const ref = storageRef(storage, path);
  const task = uploadBytesResumable(ref, file, {
    contentType: file.type || 'image/jpeg',
  });

  await new Promise((resolve, reject) => {
    task.on(
      'state_changed',
      (s) => {
        if (onProgress && s.totalBytes > 0) {
          onProgress(s.bytesTransferred / s.totalBytes);
        }
      },
      reject,
      resolve,
    );
  });

  const url = await getDownloadURL(ref);
  return {
    url,
    storagePath: path,
    name: file.name || safe,
  };
}

export async function deleteSiteVisitPhoto(storagePath) {
  if (!storagePath) return;
  try {
    await deleteObject(storageRef(storage, storagePath));
  } catch (err) {
    if (err?.code !== 'storage/object-not-found') {
      console.warn('[siteVisits] photo cleanup skipped:', err);
    }
  }
}

export async function createSiteVisit(data) {
  const ref = await addDoc(col(), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export function updateSiteVisit(id, data) {
  return updateDoc(doc(db, SITE_VISITS, id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSiteVisit(idOrVisit) {
  const id = typeof idOrVisit === 'string' ? idOrVisit : idOrVisit?.id;
  if (!id) return;
  const photos = typeof idOrVisit === 'object' ? (idOrVisit?.photos || []) : [];
  await Promise.all(photos.map((p) => deleteSiteVisitPhoto(p.storagePath)));
  await deleteDoc(doc(db, SITE_VISITS, id));
}

export function watchSiteVisits(uid, onChange, onError, { isAdmin = false } = {}) {
  return onSnapshot(
    col(),
    (snap) => {
      try {
        const all = snap.docs.map((d) => siteVisitFromDoc(d.data(), d.id));
        const visible = isAdmin
          ? all
          : all.filter((v) => !uid || !v.createdByUid || String(v.createdByUid) === String(uid));
        visible.sort((a, b) => ts(b.visitDate) - ts(a.visitDate));
        onChange(visible);
      } catch (err) {
        console.error('[siteVisits] processing failed', err);
        onError?.(err);
      }
    },
    onError,
  );
}
