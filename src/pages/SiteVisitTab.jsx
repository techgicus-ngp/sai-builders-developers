import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CameraIcon, DocIcon, EmptyState, FilterChip, SearchBar, shortDate,
} from '../components/HomeParts';
import { useToast } from '../components/Toast';
import { fetchMaps } from '../services/mapsService';
import {
  buildSiteVisitPayload, createSiteVisit, deleteSiteVisit, deleteSiteVisitPhoto,
  updateSiteVisit, uploadSiteVisitPhoto, watchSiteVisits,
} from '../services/SiteVisitService';
import {
  deleteGalleryImage, uploadGalleryImage, watchGallery,
} from '../services/GalleryService';
import { userUid, dateIn } from '../lib/Quote';

const STATUS_META = {
  scheduled: { label: 'Scheduled', color: '#9c521b', bg: 'rgba(200,115,58,0.16)' },
  completed: { label: 'Completed', color: '#246b3b', bg: 'rgba(46,125,50,0.14)' },
  cancelled: { label: 'Cancelled', color: '#b02a2a', bg: 'rgba(200,16,46,0.12)' },
};

const EMPTY_VISIT = {
  visitorName: '',
  mobileNumber: '',
  projectId: '',
  projectName: '',
  plotNumber: '',
  visitDate: dateIn(new Date()),
  visitTime: '',
  status: 'scheduled',
  locationLabel: '',
  location: null,
  photos: [],
  notes: '',
};

const mapsLink = (loc) => (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)
  ? `https://www.google.com/maps?q=${loc.lat},${loc.lng}`
  : '');

const fmtCoords = (loc) => (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)
  ? `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`
  : '');

function PinIcon({ size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}

function getCurrentGpsPosition() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : null,
        capturedAt: new Date().toISOString(),
      }),
      (err) => {
        const msg = err?.code === 1
          ? 'Location permission denied. Allow location access and try again.'
          : err?.code === 3
            ? 'Location request timed out. Try again.'
            : 'Could not determine current location.';
        reject(new Error(msg));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  });
}

function CameraCaptureModal({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fallbackInputRef = useRef(null);
  const [facing, setFacing] = useState('environment');
  const [ready, setReady] = useState(false);
  const [camErr, setCamErr] = useState('');

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    let alive = true;
    setReady(false);
    setCamErr('');
    stopStream();

    if (!navigator?.mediaDevices?.getUserMedia) {
      setCamErr('Live camera preview is unavailable here. Use the device camera picker below.');
      return () => stopStream();
    }

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facing } },
      audio: false,
    })
      .then((stream) => {
        if (!alive) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setReady(true);
      })
      .catch(() => {
        if (alive) {
          setCamErr('Camera access was blocked or unavailable. Use the camera picker below.');
        }
      });

    return () => {
      alive = false;
      stopStream();
    };
  }, [facing, stopStream]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const snap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `site-visit-${Date.now()}.jpg`, { type: 'image/jpeg' });
      stopStream();
      onCapture(file);
    }, 'image/jpeg', 0.9);
  };

  const onFallbackPick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      stopStream();
      onCapture(file);
    }
  };

  return (
    <div className="sv-overlay sv-overlay--top" onClick={onClose} role="presentation">
      <div
        className="sv-modal sv-cam-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Capture site photo"
      >
        <div className="sv-modal-head">
          <div>
            <span className="sv-eyebrow">Camera</span>
            <h3>Capture Site Photo</h3>
          </div>
          <button type="button" className="sv-x" onClick={onClose} aria-label="Close">×</button>
        </div>

        {camErr ? (
          <div className="sv-cam-fallback">
            <p>{camErr}</p>
            <input
              ref={fallbackInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={onFallbackPick}
            />
            <button
              type="button"
              className="sv-btn sv-btn--primary"
              onClick={() => fallbackInputRef.current?.click()}
            >
              <CameraIcon width={16} height={16} />
              Open Device Camera
            </button>
          </div>
        ) : (
          <>
            <div className="sv-cam-view">
              {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
              <video ref={videoRef} playsInline muted autoPlay />
              {!ready && <div className="sv-cam-wait">Starting camera…</div>}
            </div>
            <div className="sv-modal-actions">
              <button
                type="button"
                className="sv-btn sv-btn--primary"
                disabled={!ready}
                onClick={snap}
              >
                <CameraIcon width={16} height={16} />
                Capture Photo
              </button>
              <button
                type="button"
                className="sv-btn sv-btn--ghost"
                onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))}
              >
                Flip Camera
              </button>
              <button type="button" className="sv-btn sv-btn--ghost" onClick={onClose}>
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function VisitFormModal({
  initial, maps, user, onClose, onSaved,
}) {
  const isEdit = Boolean(initial?.id);
  const pickInputRef = useRef(null);
  const [form, setForm] = useState(() => {
    if (initial) {
      return {
        visitorName: initial.visitorName || '',
        mobileNumber: initial.mobileNumber || '',
        projectId: initial.projectId || maps[0]?.id || '',
        projectName: initial.projectName || maps[0]?.name || '',
        plotNumber: initial.plotNumber || '',
        visitDate: dateIn(initial.visitDate) || dateIn(new Date()),
        visitTime: initial.visitTime || '',
        status: initial.status || 'scheduled',
        locationLabel: initial.locationLabel || '',
        location: initial.location || null,
        photos: Array.isArray(initial.photos) ? initial.photos : [],
        notes: initial.notes || '',
      };
    }
    return {
      ...EMPTY_VISIT,
      projectId: maps[0]?.id || '',
      projectName: maps[0]?.name || '',
    };
  });

  // Newly captured or picked files waiting to upload on save
  const [queuedPhotos, setQueuedPhotos] = useState([]); // [{ id, file, previewUrl }]
  const [removedPaths, setRemovedPaths] = useState([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [locErr, setLocErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploadNote, setUploadNote] = useState('');
  const [err, setErr] = useState('');

  const previewUrlsRef = useRef([]);
  useEffect(() => {
    previewUrlsRef.current = queuedPhotos.map((q) => q.previewUrl);
  }, [queuedPhotos]);
  useEffect(() => () => {
    previewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !cameraOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, cameraOpen]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const onProjectChange = (e) => {
    const id = e.target.value;
    const found = maps.find((m) => m.id === id);
    setForm((f) => ({
      ...f,
      projectId: id,
      projectName: found?.name || found?.id || '',
    }));
  };

  const queueFiles = (files) => {
    const next = Array.from(files || []).map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    if (next.length) setQueuedPhotos((q) => [...q, ...next]);
  };

  const removeQueued = (item) => {
    URL.revokeObjectURL(item.previewUrl);
    setQueuedPhotos((q) => q.filter((x) => x.id !== item.id));
  };

  const removeExistingPhoto = (photo) => {
    setForm((f) => ({
      ...f,
      photos: f.photos.filter((p) => p.url !== photo.url),
    }));
    if (photo.storagePath) setRemovedPaths((r) => [...r, photo.storagePath]);
  };

  const captureLocation = async () => {
    setLocBusy(true);
    setLocErr('');
    try {
      const loc = await getCurrentGpsPosition();
      setForm((f) => ({
        ...f,
        location: loc,
        locationLabel: f.locationLabel.trim() ? f.locationLabel : fmtCoords(loc),
      }));
    } catch (e) {
      setLocErr(e?.message || 'Could not capture GPS location.');
    } finally {
      setLocBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.visitorName.trim()) {
      setErr('Visitor name is required.');
      return;
    }
    const uid = userUid(user);
    if (!uid) {
      setErr('Please sign in again before saving.');
      return;
    }

    setErr('');
    setBusy(true);
    try {
      const uploaded = [];
      for (let i = 0; i < queuedPhotos.length; i += 1) {
        setUploadNote(`Uploading photo ${i + 1} of ${queuedPhotos.length}…`);
        // eslint-disable-next-line no-await-in-loop
        const item = await uploadSiteVisitPhoto(queuedPhotos[i].file, uid);
        uploaded.push(item);
      }

      if (removedPaths.length) {
        await Promise.all(removedPaths.map((p) => deleteSiteVisitPhoto(p)));
      }

      setUploadNote('Saving visit…');
      const payload = buildSiteVisitPayload(
        { ...form, photos: [...form.photos, ...uploaded] },
        user,
      );
      if (isEdit) {
        payload.createdByUid = initial.createdByUid || payload.createdByUid;
        payload.createdByName = initial.createdByName || payload.createdByName;
        await updateSiteVisit(initial.id, payload);
      } else {
        await createSiteVisit(payload);
      }
      onSaved();
    } catch (e2) {
      setErr(e2?.message || 'Could not save site visit.');
      setBusy(false);
      setUploadNote('');
    }
  };

  return (
    <div className="sv-overlay" onClick={onClose} role="presentation">
      <div
        className="sv-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? 'Edit site visit' : 'Log site visit'}
      >
        <div className="sv-modal-head">
          <div>
            <span className="sv-eyebrow">Site Visit</span>
            <h3>{isEdit ? 'Update Site Visit' : 'Log / Schedule Site Visit'}</h3>
          </div>
          <button type="button" className="sv-x" onClick={onClose} aria-label="Close">×</button>
        </div>

        <form onSubmit={submit} className="sv-form">
          <div className="sv-grid">
            <label className="sv-field">
              <span>Visitor Name *</span>
              <input
                type="text"
                value={form.visitorName}
                onChange={set('visitorName')}
                placeholder="Customer full name"
                autoFocus
              />
            </label>
            <label className="sv-field">
              <span>Mobile Number</span>
              <input
                type="tel"
                inputMode="numeric"
                value={form.mobileNumber}
                onChange={set('mobileNumber')}
                placeholder="10-digit mobile"
              />
            </label>
            <label className="sv-field">
              <span>Project / Layout</span>
              <select value={form.projectId} onChange={onProjectChange}>
                <option value="">Select layout</option>
                {maps.map((m) => (
                  <option key={m.id} value={m.id}>{m.name || m.id}</option>
                ))}
              </select>
            </label>
            <label className="sv-field">
              <span>Plot Number (optional)</span>
              <input
                type="text"
                value={form.plotNumber}
                onChange={set('plotNumber')}
                placeholder="e.g. 12 or A-14"
              />
            </label>
            <label className="sv-field">
              <span>Visit Date</span>
              <input
                type="date"
                className="sv-date"
                value={form.visitDate}
                onChange={set('visitDate')}
              />
            </label>
            <label className="sv-field">
              <span>Visit Time (optional)</span>
              <input
                type="time"
                className="sv-date"
                value={form.visitTime}
                onChange={set('visitTime')}
              />
            </label>
            <label className="sv-field">
              <span>Status</span>
              <select value={form.status} onChange={set('status')}>
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </label>
          </div>

          {/* Location capture */}
          <div className="sv-section-box">
            <div className="sv-section-head">
              <span>Site Location</span>
              <button
                type="button"
                className="sv-mini-btn sv-mini-btn--accent"
                disabled={locBusy}
                onClick={captureLocation}
              >
                <PinIcon size={13} />
                {locBusy ? 'Getting GPS…' : form.location ? 'Refresh GPS' : 'Capture GPS Location'}
              </button>
            </div>
            <label className="sv-field">
              <input
                type="text"
                value={form.locationLabel}
                onChange={set('locationLabel')}
                placeholder="Location / landmark (e.g. Chicholi Gate, Nagpur)"
              />
            </label>
            {form.location && (
              <div className="sv-gps-chip">
                <span>
                  GPS: {fmtCoords(form.location)}
                  {form.location.accuracy ? ` (±${form.location.accuracy} m)` : ''}
                </span>
                <div className="sv-gps-acts">
                  <a
                    href={mapsLink(form.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open Map
                  </a>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, location: null }))}
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
            {locErr && <div className="sv-err" style={{ marginTop: 6 }}>{locErr}</div>}
          </div>

          {/* Photo capture */}
          <div className="sv-section-box">
            <div className="sv-section-head">
              <span>Site Visit Photos</span>
              <div className="sv-card-acts">
                <button
                  type="button"
                  className="sv-mini-btn sv-mini-btn--accent"
                  onClick={() => setCameraOpen(true)}
                >
                  <CameraIcon width={13} height={13} />
                  Capture Photo
                </button>
                <input
                  ref={pickInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    queueFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className="sv-mini-btn"
                  onClick={() => pickInputRef.current?.click()}
                >
                  Choose File
                </button>
              </div>
            </div>

            {(form.photos.length > 0 || queuedPhotos.length > 0) && (
              <div className="sv-thumb-grid">
                {form.photos.map((p) => (
                  <div key={p.url} className="sv-thumb">
                    <img src={p.url} alt={p.name || 'Site visit'} />
                    <button
                      type="button"
                      className="sv-thumb-rm"
                      aria-label="Remove photo"
                      onClick={() => removeExistingPhoto(p)}
                    >
                      ×
                    </button>
                  </div>
                ))}
                {queuedPhotos.map((q) => (
                  <div key={q.id} className="sv-thumb">
                    <img src={q.previewUrl} alt={q.file.name} />
                    <button
                      type="button"
                      className="sv-thumb-rm"
                      aria-label="Remove photo"
                      onClick={() => removeQueued(q)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className="sv-field" style={{ marginTop: 12 }}>
            <span>Notes / Feedback</span>
            <textarea
              rows={3}
              value={form.notes}
              onChange={set('notes')}
              placeholder="Customer interest, budget, follow-up action..."
            />
          </label>

          {err && <div className="sv-err" role="alert">{err}</div>}

          <div className="sv-modal-actions">
            <button type="submit" className="sv-btn sv-btn--primary" disabled={busy}>
              {busy ? (uploadNote || 'Saving…') : isEdit ? 'Update visit' : 'Save site visit'}
            </button>
            <button type="button" className="sv-btn sv-btn--ghost" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>

      {cameraOpen && (
        <CameraCaptureModal
          onCapture={(file) => {
            queueFiles([file]);
            setCameraOpen(false);
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}
    </div>
  );
}

export default function SiteVisitTab({ user, maps: mapsProp }) {
  const toast = useToast();
  const uid = userUid(user);
  const isAdmin = user?.role === 'admin';
  const canEdit = user?.role !== 'guest';

  const [subTab, setSubTab] = useState('visits'); // 'visits' | 'gallery'
  const [maps, setMaps] = useState(() => (Array.isArray(mapsProp) ? mapsProp : []));

  useEffect(() => {
    if (Array.isArray(mapsProp) && mapsProp.length > 0) {
      setMaps(mapsProp);
      return;
    }
    fetchMaps().then((list) => setMaps(list || [])).catch(() => {});
  }, [mapsProp]);

  // ── Visits State ──────────────────────────────────────────────────────
  const [visits, setVisits] = useState([]);
  const [visitsLoading, setVisitsLoading] = useState(true);
  const [visitsError, setVisitsError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formTarget, setFormTarget] = useState(null); // null | 'new' | visitObj
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    if (!uid) {
      setVisitsLoading(false);
      return undefined;
    }
    setVisitsLoading(true);
    return watchSiteVisits(
      uid,
      (list) => {
        setVisits(list);
        setVisitsLoading(false);
        setVisitsError('');
      },
      (err) => {
        console.error('[siteVisits]', err);
        setVisitsError(err?.message || 'Could not load site visits.');
        setVisitsLoading(false);
      },
      { isAdmin },
    );
  }, [uid, isAdmin]);

  const filteredVisits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visits.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return [
        v.visitorName, v.mobileNumber, v.projectName, v.plotNumber, v.locationLabel, v.notes,
      ].some((s) => String(s || '').toLowerCase().includes(q));
    });
  }, [visits, search, statusFilter]);

  const counts = useMemo(() => ({
    all: visits.length,
    scheduled: visits.filter((v) => v.status === 'scheduled').length,
    completed: visits.filter((v) => v.status === 'completed').length,
    cancelled: visits.filter((v) => v.status === 'cancelled').length,
  }), [visits]);

  const markStatus = async (visit, nextStatus) => {
    try {
      await updateSiteVisit(visit.id, { status: nextStatus });
      toast.show(`Marked as ${STATUS_META[nextStatus]?.label || nextStatus}`, 'success');
    } catch (err) {
      toast.show(err?.message || 'Failed to update status', 'error');
    }
  };

  const removeVisit = async (visit) => {
    try {
      await deleteSiteVisit(visit);
      setConfirmDeleteId(null);
      toast.show('Site visit deleted', 'success');
    } catch (err) {
      toast.show(err?.message || 'Failed to delete site visit', 'error');
    }
  };

  // ── Gallery State ─────────────────────────────────────────────────────
  const [selectedMapId, setSelectedMapId] = useState('');
  const [photos, setPhotos] = useState([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [photosError, setPhotosError] = useState('');
  const [uploadPct, setUploadPct] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [galCamOpen, setGalCamOpen] = useState(false);
  const [galLocation, setGalLocation] = useState(null);
  const [galLocBusy, setGalLocBusy] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!selectedMapId && maps.length > 0) {
      setSelectedMapId(maps[0].id);
    }
  }, [maps, selectedMapId]);

  useEffect(() => {
    if (subTab !== 'gallery' || !selectedMapId) return undefined;
    setPhotosLoading(true);
    setPhotosError('');
    return watchGallery(
      selectedMapId,
      (list) => {
        setPhotos(list);
        setPhotosLoading(false);
      },
      (err) => {
        setPhotosError(err?.message || 'Could not load site photos.');
        setPhotosLoading(false);
      },
    );
  }, [subTab, selectedMapId]);

  const uploadFilesToGallery = useCallback(async (files) => {
    if (!files.length || !selectedMapId) return;
    const uploadedBy = user?.name || user?.email || 'Employee';
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        setUploadPct(0);
        // eslint-disable-next-line no-await-in-loop
        await uploadGalleryImage({
          mapId: selectedMapId,
          file,
          uploadedBy,
          location: galLocation,
          onProgress: (p) => setUploadPct(Math.round(((i + p) / files.length) * 100)),
        });
      }
      toast.show(
        files.length === 1 ? 'Site photo uploaded' : `${files.length} site photos uploaded`,
        'success',
      );
    } catch (err) {
      toast.show(err?.message || 'Photo upload failed', 'error');
    } finally {
      setUploadPct(null);
    }
  }, [selectedMapId, user, galLocation, toast]);

  const onUploadFiles = useCallback((e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    uploadFilesToGallery(files);
  }, [uploadFilesToGallery]);

  const captureGalleryLocation = async () => {
    setGalLocBusy(true);
    try {
      const loc = await getCurrentGpsPosition();
      setGalLocation(loc);
      toast.show(`Location tagged: ${fmtCoords(loc)}`, 'success');
    } catch (err) {
      toast.show(err?.message || 'Could not get GPS location', 'error');
    } finally {
      setGalLocBusy(false);
    }
  };

  const onDeletePhoto = async (photo) => {
    if (!selectedMapId) return;
    try {
      await deleteGalleryImage(selectedMapId, photo);
      if (lightbox?.id === photo.id) setLightbox(null);
      toast.show('Photo removed', 'success');
    } catch (err) {
      toast.show(err?.message || 'Could not remove photo', 'error');
    }
  };

  return (
    <div className="tabpane">
      <style>{`
        .sv-subnav {
          display: inline-flex; gap: 4px; padding: 4px; margin-bottom: 16px;
          background: #f3e5cf;
          border: 1px solid rgba(90, 62, 27, 0.14); border-radius: 12px;
        }
        .sv-subtab {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 9px 15px; border: none; border-radius: 9px;
          background: transparent; color: #7a655a;
          font: 600 13px/1 inherit; cursor: pointer;
          transition: background 150ms ease, color 150ms ease;
        }
        .sv-subtab.is-on {
          background: #5c1a1f; color: #ffffff;
        }
        .sv-top-row {
          display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
        }
        .sv-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 7px;
          min-height: 44px; padding: 0 18px; border-radius: 12px;
          font: 600 13.5px/1 inherit; cursor: pointer; border: 1px solid transparent;
          white-space: nowrap; transition: background 140ms ease, transform 140ms ease;
        }
        .sv-btn--primary {
          background: #5c1a1f; color: #ffffff; font-weight: 600;
          box-shadow: 0 10px 20px -14px rgba(92, 26, 31, 0.9);
        }
        .sv-btn--primary:hover:not(:disabled) { background: #b0472a; transform: translateY(-1px); }
        .sv-btn--ghost {
          background: #ffffff; border-color: rgba(90, 62, 27, 0.22); color: #5c1a1f;
        }
        .sv-btn--ghost:hover { border-color: #5c1a1f; background: #fdfaf5; }
        .sv-btn:disabled { opacity: 0.6; cursor: progress; }

        .sv-card {
          display: flex; flex-direction: column; gap: 12px;
          padding: 18px; border-radius: 18px;
          background: #ffffff;
          border: 1px solid rgba(90, 62, 27, 0.14);
          box-shadow: 0 18px 40px -34px rgba(90, 62, 27, 0.55);
        }
        .sv-card-top {
          display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
        }
        .sv-card-name {
          font-family: 'Zilla Slab', Georgia, serif;
          font-size: 19px; font-weight: 700; color: #5c1a1f; margin: 0;
        }
        .sv-card-sub {
          margin-top: 4px; font-size: 12.5px; color: #7a655a;
        }
        .sv-badge {
          padding: 4px 10px; border-radius: 999px;
          font: 700 11px/1.2 inherit; text-transform: uppercase; letter-spacing: 0.04em;
          white-space: nowrap;
        }
        .sv-meta-row {
          display: flex; flex-wrap: wrap; gap: 8px; font-size: 12.5px;
          color: #3a2418;
        }
        .sv-pill {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 5px 10px; border-radius: 999px;
          background: #fdfaf5; border: 1px solid rgba(90, 62, 27, 0.14);
          font-weight: 600; color: #5a3e1b;
        }
        .sv-pill a { color: #b0472a; text-decoration: none; }
        .sv-pill a:hover { text-decoration: underline; }
        .sv-card-photos {
          display: flex; gap: 8px; flex-wrap: wrap;
        }
        .sv-card-thumb {
          width: 64px; height: 64px; border-radius: 10px;
          object-fit: cover; cursor: pointer;
          border: 1px solid rgba(90, 62, 27, 0.16);
          background: #f3e5cf;
        }
        .sv-notes {
          margin: 0; padding: 10px 12px; border-radius: 10px;
          background: #fdfaf5; border: 1px solid rgba(90, 62, 27, 0.12);
          font-size: 13px; line-height: 1.5; color: #3a2418;
          white-space: pre-wrap;
        }
        .sv-card-foot {
          display: flex; align-items: center; justify-content: space-between;
          gap: 8px; flex-wrap: wrap; padding-top: 8px;
          border-top: 1px solid rgba(90, 62, 27, 0.12);
        }
        .sv-card-by { font-size: 11.5px; color: #7a655a; }
        .sv-card-acts { display: flex; gap: 6px; flex-wrap: wrap; }
        .sv-mini-btn {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 6px 11px; border-radius: 8px; font: 600 12px/1 inherit;
          background: #ffffff; border: 1px solid rgba(90, 62, 27, 0.2); color: #3a2418;
          cursor: pointer;
        }
        .sv-mini-btn:hover { border-color: #5c1a1f; color: #5c1a1f; }
        .sv-mini-btn--accent {
          border-color: rgba(92, 26, 31, 0.28); color: #5c1a1f; background: rgba(92, 26, 31, 0.06);
        }
        .sv-mini-btn--ok { border-color: rgba(46,125,50,0.35); color: #246b3b; background: rgba(46,125,50,0.06); }
        .sv-mini-btn--danger { border-color: rgba(200,16,46,0.35); color: #b02a2a; background: rgba(200,16,46,0.05); }

        /* Modal */
        .sv-overlay {
          position: fixed; inset: 0; z-index: 60;
          background: rgba(58, 36, 24, 0.48);
          backdrop-filter: blur(4px);
          display: flex; align-items: center; justify-content: center; padding: 16px;
        }
        .sv-overlay--top { z-index: 80; }
        .sv-modal {
          position: relative;
          width: 100%; max-width: 580px; max-height: 90vh; overflow-y: auto;
          background: #ffffff; border: 1px solid rgba(90, 62, 27, 0.16); border-radius: 20px;
          padding: 22px; box-sizing: border-box;
          box-shadow: 0 28px 60px -24px rgba(58, 36, 24, 0.45);
          color: #3a2418;
        }
        .sv-cam-modal { max-width: 500px; }
        .sv-modal::before {
          content: '';
          position: absolute; left: 0; right: 0; top: 0; height: 4px;
          background: linear-gradient(90deg, #5a3e1b 0 55%, #c8102e 55% 70%, #c8733a 70%);
        }
        .sv-modal-head {
          display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
          margin-bottom: 16px;
        }
        .sv-eyebrow {
          display: block; font-size: 10.5px; font-weight: 700;
          letter-spacing: 0.14em; text-transform: uppercase; color: #b0472a;
        }
        .sv-modal-head h3 {
          margin: 3px 0 0; font-family: 'Zilla Slab', Georgia, serif; font-size: 22px; color: #5c1a1f;
        }
        .sv-x {
          background: none; border: none; color: #7a655a; font-size: 24px;
          line-height: 1; cursor: pointer; padding: 2px 6px;
        }
        .sv-grid {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px;
        }
        .sv-field { display: flex; flex-direction: column; gap: 5px; }
        .sv-field span {
          font-size: 11px; font-weight: 700; letter-spacing: 0.08em;
          text-transform: uppercase; color: #7a655a;
        }
        .sv-field input, .sv-field select, .sv-field textarea {
          width: 100%; box-sizing: border-box; padding: 10px 12px;
          border: 1.5px solid rgba(90, 62, 27, 0.18); border-radius: 10px;
          background: #fdfaf5; color: #3a2418; font-family: inherit; font-size: 14px;
          outline: none;
        }
        .sv-field input:focus, .sv-field select:focus, .sv-field textarea:focus {
          border-color: #b0472a; background: #ffffff;
        }
        .sv-date { color-scheme: light; }

        .sv-section-box {
          margin-top: 14px; padding: 12px; border-radius: 12px;
          background: #fdfaf5; border: 1px solid rgba(90, 62, 27, 0.14);
        }
        .sv-section-head {
          display: flex; align-items: center; justify-content: space-between;
          gap: 8px; flex-wrap: wrap; margin-bottom: 8px;
        }
        .sv-section-head > span {
          font-size: 11px; font-weight: 700; letter-spacing: 0.08em;
          text-transform: uppercase; color: #7a655a;
        }
        .sv-gps-chip {
          margin-top: 8px; display: flex; align-items: center; justify-content: space-between;
          gap: 10px; flex-wrap: wrap; padding: 8px 10px; border-radius: 9px;
          background: rgba(46, 125, 50, 0.08); border: 1px solid rgba(46, 125, 50, 0.22);
          font-size: 12px; font-weight: 600; color: #246b3b;
        }
        .sv-gps-acts { display: flex; align-items: center; gap: 10px; }
        .sv-gps-acts a { color: #5c1a1f; text-decoration: underline; font-weight: 700; }
        .sv-gps-acts button {
          border: none; background: none; color: #b02a2a; font: 600 12px/1 inherit; cursor: pointer;
        }
        .sv-thumb-grid {
          display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;
        }
        .sv-thumb {
          position: relative; width: 72px; height: 72px; border-radius: 10px; overflow: hidden;
          border: 1px solid rgba(90, 62, 27, 0.18);
        }
        .sv-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .sv-thumb-rm {
          position: absolute; top: 3px; right: 3px; width: 20px; height: 20px;
          border: none; border-radius: 50%; background: rgba(58, 36, 24, 0.85); color: #fff;
          font-size: 14px; line-height: 1; cursor: pointer; display: grid; place-items: center;
        }

        .sv-cam-view {
          position: relative; border-radius: 14px; overflow: hidden;
          background: #1a120d; aspect-ratio: 4 / 3;
        }
        .sv-cam-view video {
          width: 100%; height: 100%; object-fit: cover; display: block;
        }
        .sv-cam-wait {
          position: absolute; inset: 0; display: grid; place-items: center;
          color: #f8efe0; font-size: 13px;
        }
        .sv-cam-fallback {
          padding: 20px 14px; text-align: center; border-radius: 12px;
          background: #fdfaf5; border: 1px dashed rgba(90, 62, 27, 0.25);
        }
        .sv-cam-fallback p { margin: 0 0 14px; font-size: 13.5px; color: #7a655a; }

        .sv-err {
          margin-top: 12px; font-size: 12.5px; font-weight: 600; color: #c8102e;
        }
        .sv-modal-actions {
          display: flex; gap: 10px; margin-top: 18px; flex-wrap: wrap;
        }

        /* Gallery */
        .sv-gal-bar {
          display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 14px;
        }
        .sv-select {
          min-height: 44px; padding: 0 12px; border-radius: 12px;
          border: 1px solid rgba(90, 62, 27, 0.18); background: #ffffff; color: #3a2418;
          font-family: inherit; font-size: 13.5px; font-weight: 600; outline: none;
        }
        .sv-progress {
          height: 6px; border-radius: 999px; background: rgba(90, 62, 27, 0.12);
          overflow: hidden; margin-bottom: 14px;
        }
        .sv-progress > div {
          height: 100%; background: #b0472a; transition: width 150ms linear;
        }
        .sv-gal-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 16px;
        }
        .sv-photo-card {
          border: 1px solid rgba(90, 62, 27, 0.14); border-radius: 16px; overflow: hidden;
          background: #ffffff; display: flex; flex-direction: column;
          box-shadow: 0 14px 32px -26px rgba(90, 62, 27, 0.45);
        }
        .sv-photo-img {
          aspect-ratio: 4 / 3; width: 100%; object-fit: cover; display: block;
          cursor: pointer; background: #f3e5cf;
        }
        .sv-photo-foot {
          display: flex; align-items: center; justify-content: space-between;
          gap: 8px; padding: 10px 12px;
        }
        .sv-photo-meta { min-width: 0; }
        .sv-photo-meta strong {
          display: block; font-size: 12.5px; color: #3a2418;
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .sv-photo-meta span {
          display: block; margin-top: 2px; font-size: 11px; color: #7a655a;
        }
        .sv-photo-loc {
          display: inline-flex; align-items: center; gap: 4px; margin-top: 4px;
          font-size: 11px; font-weight: 600; color: #b0472a; text-decoration: none;
        }
        .sv-lightbox {
          position: fixed; inset: 0; z-index: 90; background: rgba(32, 18, 12, 0.88);
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          padding: 20px;
        }
        .sv-lightbox img {
          max-width: 92vw; max-height: 80vh; border-radius: 14px; object-fit: contain;
        }
        .sv-lightbox-cap {
          margin-top: 12px; font-size: 13px; color: #f8efe0;
          display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
        }
        .sv-lightbox-cap a { color: #f0a060; font-weight: 600; }
      `}</style>

      <div className="sv-subnav" role="tablist" aria-label="Site visit sections">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'visits'}
          className={`sv-subtab${subTab === 'visits' ? ' is-on' : ''}`}
          onClick={() => setSubTab('visits')}
        >
          <DocIcon width={15} height={15} />
          Visit Log ({visits.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'gallery'}
          className={`sv-subtab${subTab === 'gallery' ? ' is-on' : ''}`}
          onClick={() => setSubTab('gallery')}
        >
          <CameraIcon width={15} height={15} />
          Site Photos
        </button>
      </div>

      {subTab === 'visits' ? (
        <>
          <div className="tabpane-controls">
            <div className="sv-top-row">
              <div style={{ flex: 1, minWidth: 220 }}>
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  placeholder="Search visitor, mobile, project, location or plot"
                />
              </div>
              {canEdit && (
                <button
                  type="button"
                  className="sv-btn sv-btn--primary"
                  onClick={() => setFormTarget('new')}
                >
                  + Log site visit
                </button>
              )}
            </div>

            <div className="chiprow">
              {[
                ['all', 'All'],
                ['scheduled', 'Scheduled'],
                ['completed', 'Completed'],
                ['cancelled', 'Cancelled'],
              ].map(([val, label]) => (
                <FilterChip
                  key={val}
                  label={label}
                  value={val}
                  count={counts[val]}
                  selected={statusFilter}
                  onSelect={setStatusFilter}
                />
              ))}
            </div>
          </div>

          {visitsError ? (
            <EmptyState title="Site visits didn’t load" body={visitsError} />
          ) : visitsLoading ? (
            <div className="spinner" role="status" aria-label="Loading" />
          ) : filteredVisits.length === 0 ? (
            <EmptyState
              searching={!!search || statusFilter !== 'all'}
              title={search || statusFilter !== 'all' ? 'No matching site visits' : 'No site visits yet'}
              body={search || statusFilter !== 'all'
                ? 'Try clearing your search or status filter.'
                : 'Schedule or log customer site visits with photos and GPS location here.'}
              action={canEdit && !search && statusFilter === 'all' ? (
                <button
                  type="button"
                  className="sv-btn sv-btn--primary"
                  style={{ marginTop: 10 }}
                  onClick={() => setFormTarget('new')}
                >
                  + Log first site visit
                </button>
              ) : null}
            />
          ) : (
            <div className="cardgrid">
              {filteredVisits.map((v) => {
                const st = STATUS_META[v.status] || STATUS_META.scheduled;
                const locText = v.locationLabel || fmtCoords(v.location);
                const mapHref = mapsLink(v.location);
                return (
                  <article key={v.id} className="sv-card">
                    <div className="sv-card-top">
                      <div>
                        <h4 className="sv-card-name">{v.visitorName || 'Unnamed visitor'}</h4>
                        <div className="sv-card-sub">
                          {v.projectName || 'Project not specified'}
                          {v.plotNumber ? ` · Plot ${v.plotNumber}` : ''}
                        </div>
                      </div>
                      <span
                        className="sv-badge"
                        style={{ color: st.color, background: st.bg }}
                      >
                        {st.label}
                      </span>
                    </div>

                    <div className="sv-meta-row">
                      <span className="sv-pill">
                        {shortDate.format(v.visitDate)}
                        {v.visitTime ? ` · ${v.visitTime}` : ''}
                      </span>
                      {v.mobileNumber && (
                        <span className="sv-pill">
                          <a href={`tel:${v.mobileNumber.replace(/\s+/g, '')}`}>{v.mobileNumber}</a>
                        </span>
                      )}
                      {(locText || mapHref) && (
                        <span className="sv-pill">
                          <PinIcon size={13} />
                          <span>{locText || 'Pinned'}</span>
                          {mapHref && (
                            <a href={mapHref} target="_blank" rel="noopener noreferrer">
                              · Map
                            </a>
                          )}
                        </span>
                      )}
                    </div>

                    {v.photos?.length > 0 && (
                      <div className="sv-card-photos">
                        {v.photos.map((p) => (
                          <img
                            key={p.url}
                            className="sv-card-thumb"
                            src={p.url}
                            alt={p.name || 'Site visit photo'}
                            loading="lazy"
                            onClick={() => setLightbox({ ...p, location: v.location })}
                          />
                        ))}
                      </div>
                    )}

                    {v.notes && <p className="sv-notes">{v.notes}</p>}

                    <div className="sv-card-foot">
                      <span className="sv-card-by">
                        {v.createdByName ? `By ${v.createdByName}` : ''}
                      </span>
                      {canEdit && (
                        <div className="sv-card-acts">
                          {v.status !== 'completed' && (
                            <button
                              type="button"
                              className="sv-mini-btn sv-mini-btn--ok"
                              onClick={() => markStatus(v, 'completed')}
                            >
                              Complete
                            </button>
                          )}
                          <button
                            type="button"
                            className="sv-mini-btn"
                            onClick={() => setFormTarget(v)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="sv-mini-btn sv-mini-btn--danger"
                            onClick={() => (
                              confirmDeleteId === v.id ? removeVisit(v) : setConfirmDeleteId(v.id)
                            )}
                          >
                            {confirmDeleteId === v.id ? 'Confirm' : 'Delete'}
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="sv-gal-bar">
            <select
              className="sv-select"
              value={selectedMapId}
              onChange={(e) => setSelectedMapId(e.target.value)}
              aria-label="Select layout map"
            >
              {maps.length === 0 && <option value="">No layouts available</option>}
              {maps.map((m) => (
                <option key={m.id} value={m.id}>{m.name || m.id}</option>
              ))}
            </select>

            {canEdit && selectedMapId && (
              <>
                <button
                  type="button"
                  className="sv-btn sv-btn--primary"
                  disabled={uploadPct !== null}
                  onClick={() => setGalCamOpen(true)}
                >
                  <CameraIcon width={16} height={16} />
                  Capture photo
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={onUploadFiles}
                />
                <button
                  type="button"
                  className="sv-btn sv-btn--ghost"
                  disabled={uploadPct !== null}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadPct !== null ? `Uploading ${uploadPct}%` : '+ Upload photos'}
                </button>
                <button
                  type="button"
                  className="sv-btn sv-btn--ghost"
                  disabled={galLocBusy}
                  onClick={captureGalleryLocation}
                >
                  <PinIcon size={15} />
                  {galLocBusy
                    ? 'Locating…'
                    : galLocation
                      ? `GPS: ${fmtCoords(galLocation)}`
                      : 'Tag GPS location'}
                </button>
                {galLocation && (
                  <button
                    type="button"
                    className="sv-mini-btn sv-mini-btn--danger"
                    onClick={() => setGalLocation(null)}
                  >
                    Clear GPS
                  </button>
                )}
              </>
            )}
          </div>

          {uploadPct !== null && (
            <div className="sv-progress" role="progressbar" aria-valuenow={uploadPct} aria-valuemin={0} aria-valuemax={100}>
              <div style={{ width: `${uploadPct}%` }} />
            </div>
          )}

          {photosError ? (
            <EmptyState title="Photos didn’t load" body={photosError} />
          ) : photosLoading ? (
            <div className="spinner" role="status" aria-label="Loading" />
          ) : photos.length === 0 ? (
            <EmptyState
              title="No site photos yet"
              body="Capture or upload site visit photos for this layout."
            />
          ) : (
            <div className="sv-gal-grid">
              {photos.map((img) => {
                const imgMapHref = mapsLink(img.location);
                return (
                  <div key={img.id} className="sv-photo-card">
                    <img
                      className="sv-photo-img"
                      src={img.url}
                      alt={img.name || 'Site photo'}
                      loading="lazy"
                      onClick={() => setLightbox(img)}
                    />
                    <div className="sv-photo-foot">
                      <div className="sv-photo-meta">
                        <strong title={img.name}>{img.name || 'Site photo'}</strong>
                        <span>
                          {img.uploadedAt ? shortDate.format(img.uploadedAt) : 'Just now'}
                          {img.uploadedBy ? ` · ${img.uploadedBy}` : ''}
                        </span>
                        {imgMapHref && (
                          <a
                            className="sv-photo-loc"
                            href={imgMapHref}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <PinIcon size={12} />
                            {fmtCoords(img.location)}
                          </a>
                        )}
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          className="sv-mini-btn sv-mini-btn--danger"
                          onClick={() => onDeletePhoto(img)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {formTarget && (
        <VisitFormModal
          initial={formTarget === 'new' ? null : formTarget}
          maps={maps}
          user={user}
          onClose={() => setFormTarget(null)}
          onSaved={() => {
            const wasEdit = formTarget !== 'new';
            setFormTarget(null);
            toast.show(wasEdit ? 'Site visit updated' : 'Site visit saved', 'success');
          }}
        />
      )}

      {galCamOpen && (
        <CameraCaptureModal
          onCapture={(file) => {
            setGalCamOpen(false);
            uploadFilesToGallery([file]);
          }}
          onClose={() => setGalCamOpen(false)}
        />
      )}

      {lightbox && (
        <div className="sv-lightbox" onClick={() => setLightbox(null)} role="presentation">
          <img src={lightbox.url} alt={lightbox.name || 'Site photo'} onClick={(e) => e.stopPropagation()} />
          <div className="sv-lightbox-cap" onClick={(e) => e.stopPropagation()}>
            <span>{lightbox.name || 'Site photo'}</span>
            {mapsLink(lightbox.location) && (
              <a
                href={mapsLink(lightbox.location)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open GPS Location ({fmtCoords(lightbox.location)})
              </a>
            )}
            <button type="button" className="sv-mini-btn" onClick={() => setLightbox(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
