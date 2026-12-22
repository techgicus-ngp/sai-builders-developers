import { collection, doc } from 'firebase/firestore';
import { db } from './config';
import { MAP_ID } from '../config/site';
import { COLLECTIONS } from '../config/collections';

/*  maps/{mapId}                     the layout document
    maps/{mapId}/<plots>/{id}        PlotData docs — subcollection name is
                                     resolved at runtime, see mapRepo.js
    maps/{mapId}/quotations/{id}     quotations saved from this viewer   */

export const mapDoc = (id = MAP_ID) => doc(db, COLLECTIONS.maps, id);
export const mapSubcollection = (name, id = MAP_ID) => collection(db, COLLECTIONS.maps, id, name);
export const quotationsCol = (id = MAP_ID) => collection(db, COLLECTIONS.maps, id, COLLECTIONS.mapQuotations);
export const docAtPath = (path) => doc(db, path);
