/* ═══════════════════════════════════════════════════════════════
   Project information card on the map — in Marathi, one entry per map.

   The key is the map id: the last part of the link
       https://…/maps/<MAP ID>      or      https://…/share/maps/<MAP ID>
   (also the document id under `maps` in Firestore). A map with no
   entry here simply shows no card.

   To add a project: copy a block, paste it below, change the id and
   the values.

   A field left empty ('' or []) is NOT shown — the row only appears
   once there is something to put in it.

   Fields
     layoutName  लेआउटचे नाव
     plots       प्लॉट संख्या           e.g. '२१ प्लॉट'
     mauza       मौजे
     gat         गट नं.
     area        क्षेत्रफळ
     owner       जमीन मालकाचे नाव
     developer   जमीन डेव्हलपर्सचे नाव
     contact     बुकींगसाठी संपर्क      [{ name, phone }, …]
                 phone is dialled on tap; name is optional
   ═══════════════════════════════════════════════════════════════ */

/* The labels printed on the card. */
export const INFO_LABELS = {
  title: 'प्रकल्प माहिती',
  plots: 'प्लॉट संख्या',
  mauza: 'मौजे',
  gat: 'गट नं.',
  area: 'क्षेत्रफळ',
  owner: 'जमीन मालकाचे नाव',
  developer: 'जमीन डेव्हलपर्सचे नाव',
  contact: 'बुकींगसाठी संपर्क',
};

export const PROJECT_INFO = {
  /* ① आनंदवन — 21 plots.
     The key is the map id. mZMnCFJ7crzKPYsW1IWs is the id already used in
     this project (localhost:5173/maps/mZMnCFJ7crzKPYsW1IWs), so this card
     shows up there straight away. Swap in the real id of the आनंदवन map.
     owner / developer / contact below are DUMMY — replace before going live. */
  jpq982Jm0Ra98OBhBCTd: {
    layoutName: 'आनंदवन',
    plots: '२१ प्लॉट',
    mauza: 'धर्मापुरी',
    gat: '33 (पार्ट)',
    area: '5500.00 चौ.मी.',
    owner: [
  'खान मुशीरअली जुनैद गफूर अली खान',
  'श्री.स्वप्नील चंद्रकांत बोकन',

],
    developer: 'श्री.स्वप्नील चंद्रकांत बोकन',
    contact: [
      // { name: 'स्वप्नील सर', phone: '90000 00001' },
      {  phone: '8429292966' },
      // { name: 'कार्यालय', phone: '90000 00002' },
    ],
  },

  /* ② आनंदवन विहार — 93 plots.
     PASTE_ANANDVAN_VIHAR_MAP_ID is a stand-in: replace this key with the
     real map id (the last part of that map's link). All values are DUMMY
     except the name, plot count and area, which come from the notebook. */
  dtGHSuIBRVEUpnJDoow4: {
    layoutName: 'आनंदवन विहार',
    plots: '९३ प्लॉट',
    mauza: 'धर्मापुरी',
    gat: '33 (पार्ट)',
    area: '27860 चौ.मी.',
    owner: [
  'खान फहाद अली मेराज अली खान',
  'वाहज अली खान',
],
    developer: 'श्री.स्वप्नील चंद्रकांत बोकन',
    contact: [
      // { name: 'स्वप्नील सर', phone: '90000 00003' },
       {  phone: '8788375505' },
    ],
  },
};

export const projectInfoFor = (mapId) => (mapId && PROJECT_INFO[mapId]) || null;

// const rowsFor = (info, keys) => keys
//   .map((key) => ({ key, label: INFO_LABELS[key], value: String(info?.[key] ?? '').trim() }))
//   .filter((r) => r.value);
const rowsFor = (info, keys) => keys
  .map((key) => ({
    key,
    label: INFO_LABELS[key],
    value: [info?.[key]].flat().map((v) => String(v ?? '').trim()).filter(Boolean).join('\n'),
  }))
  .filter((r) => r.value);
/* Land details, shown in the header beside the project name. */
export const headerRows = (info) => rowsFor(info, ['mauza', 'gat', 'area']);

/* People, shown in the card at the bottom-left of the map. */
export const infoRows = (info) => rowsFor(info, ['owner', 'developer']);

export const infoContacts = (info) => (info?.contact || [])
  .filter((c) => c && String(c.phone ?? '').trim());
