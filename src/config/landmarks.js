/* =====================================================================
   NEARBY LANDMARKS — Washim

   Shown on the map as always-pulsing markers; the name appears on hover
   (desktop) or tap (phone). Coordinates are from Google Maps' own place
   listings. To move one, open the place in Google Maps, copy its
   coordinates and paste them here.

   type: 'temple' | 'office' | 'school'  → icon and colour of the marker

   Keep this array a module constant: LandmarkLayer rebuilds its markers
   whenever it receives a new array.
   ===================================================================== */
export const LANDMARKS = [
  {
    id: 'shankar-baba',
    name: 'Shri Shankar Baba Sansthan',
    type: 'temple',
    lat: 20.0975418,
    lng: 77.1180256,
  },
  {
    id: 'nagtirtheshwar',
    name: 'Nagtirtheshwar Mandir',
    type: 'temple',
    lat: 20.0997764,
    lng: 77.1198243,
  },
  {
    /* Google lists three Gajanan Maharaj temples in Washim. This is the
       "Shri Sant Gajanan Maharaj Mandir" in Lakhala. The other two:
         IUDP Colony          20.1134167, 77.1451291
         Deopeth, Shukrawar   20.1035153, 77.1288480 */
    id: 'gajanan-maharaj',
    name: 'Sant Gajanan Maharaj Mandir',
    type: 'temple',
    lat: 20.1018487,
    lng: 77.1146731,
  },
  {
    /* listed on Google as "Lakhaleshwar Temple", Datta Nagar, Lakhala */
    id: 'lakholeshwar',
    name: 'Lakholeshwar Mandir',
    type: 'temple',
    lat: 20.1020487,
    lng: 77.1104873,
  },
  {
    /* "New RTO Office Washim" */
    id: 'rto',
    name: 'RTO Office, Washim',
    type: 'office',
    lat: 20.1257197,
    lng: 77.1321421,
  },
  {
    id: 'iti',
    name: 'ITI, Washim',
    type: 'school',
    lat: 20.1119139,
    lng: 77.1314659,
  },
  {
    /* "Shri Swami Samarth Kendra, Washim", Valki Road, Nimjga.
       Not to be confused with "Shri Swami Samarth Adhyayan Kendra"
       at 20.1018823, 77.1339191. */
    id: 'swami-samarth',
    name: 'Swami Samarth Kendra',
    type: 'temple',
    lat: 20.0947997,
    lng: 77.1259543,
  },
  {
    /* listed on Google as "Rameswaram Mahadev Mandir", Gondeshwar */
    id: 'rameshwar',
    name: 'Rameshwar Mahadev Mandir',
    type: 'temple',
    lat: 20.1017698,
    lng: 77.1251533,
  },
];

export default LANDMARKS;

/* ── PARBHANI (आनंदवन and आनंदवन विहार) ─────────────────────────────
   lat / lng are empty until placed: open a map with ?pick=1 at the end
   of its link, click each place, press "Copy" and paste the result over
   this list. A landmark without a position is not drawn.
   `path` (optional): [{ lat, lng }, …] points along the road, from the
   layout towards the landmark. Without it the line is straight. */
export const PARBHANI_LANDMARKS = [
  { id: 'carnival', name: 'Hotel Carnival', type: 'hotel', color: '#B4232A', lat: 19.3019573, lng: 76.7487282 },
  { id: 'anand-vihar', name: 'आनंद विहार', type: 'home', color: '#2E7D32', lat: 19.3075175, lng: 76.7470782, below: true },
  { id: 'sai-vihar', name: 'साईं विहार', type: 'flag', color: '#C2620A', lat: 19.3079279, lng: 76.7471157 },
  { id: 'water-plant', name: 'जल शुद्धिकरण केंद्र', type: 'water', color: '#0277BD', lat: 19.3073761, lng: 76.7525573 },
  { id: 'shri-hari', name: 'श्री हरी मंगल कार्यालय & लॉन', type: 'hall', color: '#8E2A7A', lat: 19.3036293, lng: 76.7467529 },
];

const BY_MAP = {
  jpq982Jm0Ra98OBhBCTd: PARBHANI_LANDMARKS,
  dtGHSuIBRVEUpnJDoow4: PARBHANI_LANDMARKS,
};

export const landmarksFor = (mapId) => BY_MAP[mapId] || LANDMARKS;
