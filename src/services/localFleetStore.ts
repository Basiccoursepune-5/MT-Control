import {
  AssetCategory,
  FleetAsset,
  FleetLocation,
  OffRoadEvent,
  SCHEMA_LIMITS,
} from '../types/fleet';
import { sanitizeIdSegment } from '../utils/dateAndStats';

const STORAGE_KEY = 'mt_fleet_register_v1';

export interface FleetStoreState {
  locations: FleetLocation[];
  assets: FleetAsset[];
  offRoadEvents: OffRoadEvent[];
}

function createDefaultLocations(): FleetLocation[] {
  const list: FleetLocation[] = [];
  for (let i = 1; i <= 10; i += 1) {
    list.push({
      id: `loc_${i}`,
      name: `Location ${i}`,
      code: `LOC-${String(i).padStart(2, '0')}`,
      order: i,
    });
  }
  return list;
}

export function loadFleetStore(): FleetStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial: FleetStoreState = {
        locations: createDefaultLocations(),
        assets: [],
        offRoadEvents: [],
      };
      saveFleetStore(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<FleetStoreState>;
    return {
      locations: Array.isArray(parsed.locations) && parsed.locations.length > 0
        ? [...parsed.locations].sort((a, b) => a.order - b.order)
        : createDefaultLocations(),
      assets: Array.isArray(parsed.assets) ? parsed.assets : [],
      offRoadEvents: Array.isArray(parsed.offRoadEvents) ? parsed.offRoadEvents : [],
    };
  } catch {
    return {
      locations: createDefaultLocations(),
      assets: [],
      offRoadEvents: [],
    };
  }
}

export function saveFleetStore(state: FleetStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Unable to save fleet register to localStorage:', error);
  }
}

function makeId(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  return `${prefix}_${rand}`;
}

export function addLocationToStore(
  state: FleetStoreState,
  name: string,
  code: string,
  order: number,
): FleetStoreState {
  const cleanName = name.trim().slice(0, SCHEMA_LIMITS.LOCATION_NAME_MAX);
  if (!cleanName) throw new Error('Location name is required.');
  const cleanCode = (code || cleanName.toUpperCase().replace(/\s+/g, '-'))
    .trim()
    .slice(0, SCHEMA_LIMITS.LOCATION_CODE_MAX);
  const id = `${sanitizeIdSegment(cleanName)}_${Date.now().toString(36).slice(-4)}`;

  const next: FleetStoreState = {
    ...state,
    locations: [
      ...state.locations,
      {
        id,
        name: cleanName,
        code: cleanCode,
        order: Math.max(0, Math.floor(order)),
      },
    ].sort((a, b) => a.order - b.order),
  };
  saveFleetStore(next);
  return next;
}

export function updateLocationInStore(
  state: FleetStoreState,
  locationId: string,
  updates: { name: string; code: string },
): FleetStoreState {
  const cleanName = updates.name.trim().slice(0, SCHEMA_LIMITS.LOCATION_NAME_MAX);
  const cleanCode = updates.code.trim().slice(0, SCHEMA_LIMITS.LOCATION_CODE_MAX);
  if (!cleanName || !cleanCode) throw new Error('Location name and code are required.');

  const next: FleetStoreState = {
    ...state,
    locations: state.locations.map((loc) =>
      loc.id === locationId ? { ...loc, name: cleanName, code: cleanCode } : loc,
    ),
  };
  saveFleetStore(next);
  return next;
}

export function addAssetToStore(
  state: FleetStoreState,
  input: {
    category: AssetCategory;
    locationId: string;
    baEmNo: string;
    makeType: string;
    previousKms: number;
    periodKms: number;
    lastOilChangeKms: number;
    oilChangeFreqKms: number;
    status: 'on_road' | 'off_road';
    dateOffRoad: string;
    dateOnRoad: string;
    remarks: string;
  },
): FleetStoreState {
  const baEmNo = input.baEmNo.trim().slice(0, SCHEMA_LIMITS.BA_EM_NO_MAX);
  const makeType = input.makeType.trim().slice(0, SCHEMA_LIMITS.MAKE_TYPE_MAX);
  if (!baEmNo || !makeType) throw new Error('BA/EM No and Make & Type are required.');
  if (input.status === 'off_road' && !SCHEMA_LIMITS.REQUIRED_DATE_PATTERN.test(input.dateOffRoad)) {
    throw new Error('Off-road date is required when status is Off road.');
  }

  const assetId = makeId('ast');
  const remarks = input.remarks.trim().slice(0, SCHEMA_LIMITS.REMARKS_MAX);
  const dateOffRoad = input.status === 'off_road' ? input.dateOffRoad : '';

  const newAsset: FleetAsset = {
    id: assetId,
    category: input.category,
    locationId: input.locationId,
    baEmNo,
    makeType,
    previousKms: Math.max(0, input.previousKms),
    periodKms: Math.max(0, input.periodKms),
    lastOilChangeKms: Math.max(0, input.lastOilChangeKms),
    oilChangeFreqKms: Math.max(1, input.oilChangeFreqKms),
    status: input.status,
    dateOffRoad,
    dateOnRoad: '',
    remarks,
  };

  const nextEvents = [...state.offRoadEvents];
  if (input.status === 'off_road') {
    nextEvents.push({
      id: makeId('evt'),
      assetId,
      category: input.category,
      locationId: input.locationId,
      baEmNo,
      makeType,
      dateOffRoad,
      dateOnRoad: '',
      remarks,
      status: 'off_road',
    });
  }

  const next: FleetStoreState = {
    ...state,
    assets: [...state.assets, newAsset],
    offRoadEvents: nextEvents,
  };
  saveFleetStore(next);
  return next;
}

export function updateAssetInStore(
  state: FleetStoreState,
  assetId: string,
  updates: {
    locationId: string;
    baEmNo: string;
    makeType: string;
    previousKms: number;
    periodKms: number;
    lastOilChangeKms: number;
    oilChangeFreqKms: number;
    remarks: string;
  },
): FleetStoreState {
  const baEmNo = updates.baEmNo.trim().slice(0, SCHEMA_LIMITS.BA_EM_NO_MAX);
  const makeType = updates.makeType.trim().slice(0, SCHEMA_LIMITS.MAKE_TYPE_MAX);
  if (!baEmNo || !makeType) throw new Error('BA/EM No and Make & Type are required.');

  const remarks = updates.remarks.trim().slice(0, SCHEMA_LIMITS.REMARKS_MAX);

  const next: FleetStoreState = {
    ...state,
    assets: state.assets.map((a) =>
      a.id === assetId
        ? {
            ...a,
            locationId: updates.locationId,
            baEmNo,
            makeType,
            previousKms: Math.max(0, updates.previousKms),
            periodKms: Math.max(0, updates.periodKms),
            lastOilChangeKms: Math.max(0, updates.lastOilChangeKms),
            oilChangeFreqKms: Math.max(1, updates.oilChangeFreqKms),
            remarks,
          }
        : a,
    ),
    offRoadEvents: state.offRoadEvents.map((ev) =>
      ev.assetId === assetId && ev.status === 'off_road'
        ? { ...ev, locationId: updates.locationId, baEmNo, makeType, remarks }
        : ev,
    ),
  };
  saveFleetStore(next);
  return next;
}

export function markAssetOffRoadInStore(
  state: FleetStoreState,
  asset: FleetAsset,
  dateOffRoad: string,
  remarks: string,
): FleetStoreState {
  if (!SCHEMA_LIMITS.REQUIRED_DATE_PATTERN.test(dateOffRoad)) {
    throw new Error('Valid off-road date (YYYY-MM-DD) is required.');
  }
  const cleanRemarks = remarks.trim().slice(0, SCHEMA_LIMITS.REMARKS_MAX);

  const next: FleetStoreState = {
    ...state,
    assets: state.assets.map((a) =>
      a.id === asset.id
        ? {
            ...a,
            status: 'off_road',
            dateOffRoad,
            dateOnRoad: '',
            remarks: cleanRemarks,
          }
        : a,
    ),
    offRoadEvents: [
      ...state.offRoadEvents,
      {
        id: makeId('evt'),
        assetId: asset.id,
        category: asset.category,
        locationId: asset.locationId,
        baEmNo: asset.baEmNo,
        makeType: asset.makeType,
        dateOffRoad,
        dateOnRoad: '',
        remarks: cleanRemarks,
        status: 'off_road',
      },
    ],
  };
  saveFleetStore(next);
  return next;
}

export function restoreAssetToRoadInStore(
  state: FleetStoreState,
  asset: FleetAsset,
  dateOnRoad: string,
  remarks: string,
): FleetStoreState {
  if (!SCHEMA_LIMITS.REQUIRED_DATE_PATTERN.test(dateOnRoad)) {
    throw new Error('Valid date on road (YYYY-MM-DD) is required.');
  }
  const cleanRemarks = remarks.trim().slice(0, SCHEMA_LIMITS.REMARKS_MAX);

  const next: FleetStoreState = {
    ...state,
    assets: state.assets.map((a) =>
      a.id === asset.id
        ? {
            ...a,
            status: 'on_road',
            dateOnRoad,
            remarks: cleanRemarks,
          }
        : a,
    ),
    offRoadEvents: state.offRoadEvents.map((ev) =>
      ev.assetId === asset.id && ev.status === 'off_road'
        ? {
            ...ev,
            status: 'restored',
            dateOnRoad,
            remarks: cleanRemarks,
          }
        : ev,
    ),
  };
  saveFleetStore(next);
  return next;
}

export function deleteAssetFromStore(
  state: FleetStoreState,
  assetId: string,
): FleetStoreState {
  const next: FleetStoreState = {
    ...state,
    assets: state.assets.filter((a) => a.id !== assetId),
    offRoadEvents: state.offRoadEvents.filter((ev) => ev.assetId !== assetId),
  };
  saveFleetStore(next);
  return next;
}
