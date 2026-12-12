export type AssetCategory = 'vehicle' | 'equipment' | 'plant';
export type AssetStatus = 'on_road' | 'off_road';
export type OffRoadEventStatus = 'off_road' | 'restored';
export type PeriodPreset = 'previous' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';

export const SCHEMA_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  LOCATION_NAME_MAX: 80,
  LOCATION_CODE_MAX: 24,
  BA_EM_NO_MAX: 40,
  MAKE_TYPE_MAX: 100,
  REMARKS_MAX: 500,
  DATE_PATTERN: /^(|\d{4}-\d{2}-\d{2})$/,
  REQUIRED_DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export interface FleetLocation {
  id: string;
  name: string;
  code: string;
  order: number;
}

export interface FleetAsset {
  id: string;
  category: AssetCategory;
  locationId: string;
  baEmNo: string;
  makeType: string;
  previousKms: number;
  periodKms: number;
  lastOilChangeKms: number;
  oilChangeFreqKms: number;
  status: AssetStatus;
  dateOffRoad: string;
  dateOnRoad: string;
  remarks: string;
}

export interface OffRoadEvent {
  id: string;
  assetId: string;
  category: AssetCategory;
  locationId: string;
  baEmNo: string;
  makeType: string;
  dateOffRoad: string;
  dateOnRoad: string;
  remarks: string;
  status: OffRoadEventStatus;
}

export interface CategoryStats {
  held: number;
  onRoad: number;
  offRoad: number;
  availabilityPct: number | null;
}

export interface LocationMatrixRow {
  location: FleetLocation;
  vehicle: CategoryStats;
  equipment: CategoryStats;
  plant: CategoryStats;
}
