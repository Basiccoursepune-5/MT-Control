import {
  AssetCategory,
  CategoryStats,
  FleetAsset,
  FleetLocation,
  LocationMatrixRow,
  OffRoadEvent,
  PeriodPreset,
} from '../types/fleet';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '–';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function parseIsoDate(isoDate: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calcOffRoadDays(
  dateOffRoad: string,
  dateOnRoad: string,
  referenceDateIso: string,
): number | null {
  if (!dateOffRoad) return null;
  const start = parseIsoDate(dateOffRoad);
  const end = parseIsoDate(dateOnRoad || referenceDateIso);
  if (!start || !end) return null;
  const diffMs = end.getTime() - start.getTime();
  if (diffMs < 0) return 0;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
}

export function getPeriodDateRange(
  preset: PeriodPreset,
  anchorIso: string,
): { fromDate: string; toDate: string } {
  const anchor = parseIsoDate(anchorIso) ?? new Date();
  const to = new Date(anchor);
  const from = new Date(anchor);

  switch (preset) {
    case 'daily':
      return { fromDate: toIsoDate(anchor), toDate: toIsoDate(anchor) };
    case 'weekly': {
      from.setDate(anchor.getDate() - 6);
      return { fromDate: toIsoDate(from), toDate: toIsoDate(to) };
    }
    case 'monthly': {
      const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
      return { fromDate: toIsoDate(start), toDate: toIsoDate(to) };
    }
    case 'quarterly': {
      const qMonth = Math.floor(anchor.getMonth() / 3) * 3;
      const start = new Date(anchor.getFullYear(), qMonth, 1);
      return { fromDate: toIsoDate(start), toDate: toIsoDate(to) };
    }
    case 'yearly': {
      const start = new Date(anchor.getFullYear(), 0, 1);
      return { fromDate: toIsoDate(start), toDate: toIsoDate(to) };
    }
    case 'previous': {
      const prevEnd = new Date(anchor.getFullYear(), anchor.getMonth(), 0);
      const prevStart = new Date(prevEnd.getFullYear(), prevEnd.getMonth(), 1);
      return { fromDate: toIsoDate(prevStart), toDate: toIsoDate(prevEnd) };
    }
    case 'custom':
    default:
      return { fromDate: '', toDate: '' };
  }
}

export function computeCategoryStats(assets: FleetAsset[]): CategoryStats {
  const held = assets.length;
  const offRoad = assets.filter((a) => a.status === 'off_road').length;
  const onRoad = held - offRoad;
  const availabilityPct = held > 0 ? Math.round((onRoad / held) * 1000) / 10 : null;
  return { held, onRoad, offRoad, availabilityPct };
}

export function formatPct(pct: number | null): string {
  if (pct === null) return '–';
  return `${pct.toFixed(1)}%`;
}

export function computeLocationMatrix(
  locations: FleetLocation[],
  assets: FleetAsset[],
): LocationMatrixRow[] {
  return locations.map((loc) => {
    const locAssets = assets.filter((a) => a.locationId === loc.id);
    return {
      location: loc,
      vehicle: computeCategoryStats(locAssets.filter((a) => a.category === 'vehicle')),
      equipment: computeCategoryStats(locAssets.filter((a) => a.category === 'equipment')),
      plant: computeCategoryStats(locAssets.filter((a) => a.category === 'plant')),
    };
  });
}

export function filterOffRoadEvents(
  events: OffRoadEvent[],
  options: {
    selectedLocationId: string | 'all';
    includeRestored: boolean;
    fromDate: string;
    toDate: string;
  },
): Record<AssetCategory, OffRoadEvent[]> {
  const filtered = events.filter((ev) => {
    if (options.selectedLocationId !== 'all' && ev.locationId !== options.selectedLocationId) {
      return false;
    }
    if (!options.includeRestored && ev.status === 'restored') {
      return false;
    }
    if (options.fromDate) {
      const endBound = ev.dateOnRoad || '9999-12-31';
      if (endBound < options.fromDate) return false;
    }
    if (options.toDate) {
      if (ev.dateOffRoad > options.toDate) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => b.dateOffRoad.localeCompare(a.dateOffRoad));

  return {
    vehicle: sorted.filter((e) => e.category === 'vehicle'),
    equipment: sorted.filter((e) => e.category === 'equipment'),
    plant: sorted.filter((e) => e.category === 'plant'),
  };
}

export function sanitizeIdSegment(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.slice(0, 64) || `loc_${Date.now()}`;
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
