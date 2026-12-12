import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { AssetCategory, CategoryStats, FleetAsset, FleetLocation } from '../types/fleet';
import { calcOffRoadDays, downloadCsv, formatDisplayDate, formatPct } from '../utils/dateAndStats';

interface RegisterTableProps {
  activeCategory: AssetCategory;
  onCategoryChange: (cat: AssetCategory) => void;
  assets: FleetAsset[];
  locationsById: Record<string, FleetLocation>;
  asOnDate: string;
  scopeLabel: string;
  categoryStats: CategoryStats;
  onAddAsset: (category: AssetCategory) => void;
  onEditAsset: (asset: FleetAsset) => void;
  onToggleOffRoad: (asset: FleetAsset) => void;
  onDeleteAsset: (asset: FleetAsset) => void;
}

const CATEGORY_META: Record<
  AssetCategory,
  { tabLabel: string; singular: string; plural: string; addLabel: string }
> = {
  vehicle: {
    tabLabel: 'Vehicle register',
    singular: 'Vehicle',
    plural: 'vehicles',
    addLabel: 'Add vehicle',
  },
  equipment: {
    tabLabel: 'Equipment register',
    singular: 'Equipment',
    plural: 'equipments',
    addLabel: 'Add equipment',
  },
  plant: {
    tabLabel: 'Plant register',
    singular: 'Plant',
    plural: 'plants',
    addLabel: 'Add plant',
  },
};

export const RegisterTable: React.FC<RegisterTableProps> = ({
  activeCategory,
  onCategoryChange,
  assets,
  locationsById,
  asOnDate,
  scopeLabel,
  categoryStats,
  onAddAsset,
  onEditAsset,
  onToggleOffRoad,
  onDeleteAsset,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'on_road' | 'off_road'>('all');

  const meta = CATEGORY_META[activeCategory];

  const filteredAssets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return assets
      .filter((a) => a.category === activeCategory)
      .filter((a) => (statusFilter === 'all' ? true : a.status === statusFilter))
      .filter((a) => {
        if (!q) return true;
        const locName = locationsById[a.locationId]?.name?.toLowerCase() || '';
        return (
          a.baEmNo.toLowerCase().includes(q) ||
          a.makeType.toLowerCase().includes(q) ||
          a.remarks.toLowerCase().includes(q) ||
          locName.includes(q)
        );
      })
      .sort((a, b) => {
        const orderA = locationsById[a.locationId]?.order ?? 9999;
        const orderB = locationsById[b.locationId]?.order ?? 9999;
        if (orderA !== orderB) return orderA - orderB;
        return a.baEmNo.localeCompare(b.baEmNo);
      });
  }, [assets, activeCategory, statusFilter, searchTerm, locationsById]);

  const handleExportCsv = () => {
    const headers = [
      'S.No',
      'Location',
      'BA/EM No',
      'Make & type',
      'Previous kms run',
      'kms run during period',
      'Total kms run',
      'Last oil change at (kms)',
      'Frequency of change',
      'Next oil change due',
      'Date off rd',
      'Date on rd',
      'Total off rd days',
      'Status',
      'Remarks',
    ];
    const rows = filteredAssets.map((a, idx) => {
      const totalKms = a.previousKms + a.periodKms;
      const nextDue = a.lastOilChangeKms + a.oilChangeFreqKms;
      const offDays = calcOffRoadDays(a.dateOffRoad, a.dateOnRoad, asOnDate);
      return [
        idx + 1,
        locationsById[a.locationId]?.name || a.locationId,
        a.baEmNo,
        a.makeType,
        a.previousKms,
        a.periodKms,
        totalKms,
        a.lastOilChangeKms,
        a.oilChangeFreqKms,
        nextDue,
        formatDisplayDate(a.dateOffRoad),
        formatDisplayDate(a.dateOnRoad),
        offDays === null ? '–' : offDays,
        a.status === 'on_road' ? 'On road' : 'Off road',
        a.remarks,
      ];
    });
    downloadCsv(`${activeCategory}-register-${asOnDate}.csv`, headers, rows);
  };

  return (
    <section className="space-y-4">
      {/* Register tabs and toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit no-print">
          {(['vehicle', 'equipment', 'plant'] as AssetCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {CATEGORY_META[cat].tabLabel}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search BA/EM No, make, location..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md w-56 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-md">
            {(['all', 'on_road', 'off_road'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all' ? 'All' : st === 'on_road' ? 'On road' : 'Off road'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredAssets.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => onAddAsset(activeCategory)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {meta.addLabel}
          </button>
        </div>
      </div>

      {/* Main register table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                <th className="py-2.5 px-3 whitespace-nowrap">S.No</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Location</th>
                <th className="py-2.5 px-3 whitespace-nowrap">BA/EM No</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Make &amp; type</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Previous kms run</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">kms run during period</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Total kms run</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Last oil change at (kms)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Frequency of change</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Next oil change due</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Date off rd</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Date on rd</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Total off rd days</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 min-w-[180px]">Remarks</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan={16} className="py-8 px-4 text-center text-slate-500">
                    {assets.filter((a) => a.category === activeCategory).length === 0 ? (
                      <span>
                        No {meta.plural} here yet. Use &ldquo;{meta.addLabel}&rdquo;.
                      </span>
                    ) : (
                      <span>No matching {meta.plural} found for the active filters.</span>
                    )}
                  </td>
                </tr>
              ) : (
                filteredAssets.map((asset, index) => {
                  const totalKms = asset.previousKms + asset.periodKms;
                  const nextOilDue = asset.lastOilChangeKms + asset.oilChangeFreqKms;
                  const oilRemaining = nextOilDue - totalKms;
                  const isOilOverdue = oilRemaining <= 0;
                  const isOilDueSoon = !isOilOverdue && oilRemaining <= Math.max(250, asset.oilChangeFreqKms * 0.1);
                  const offDays = calcOffRoadDays(asset.dateOffRoad, asset.dateOnRoad, asOnDate);
                  const locName = locationsById[asset.locationId]?.name || asset.locationId;

                  return (
                    <tr key={asset.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-600">{index + 1}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">{locName}</td>
                      <td className="py-2.5 px-3 font-mono-tabular font-medium text-slate-900 whitespace-nowrap">
                        {asset.baEmNo}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">{asset.makeType}</td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                        {asset.previousKms.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                        {asset.periodKms.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-slate-900">
                        {totalKms.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                        {asset.lastOilChangeKms.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                        {asset.oilChangeFreqKms.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular whitespace-nowrap">
                        <span
                          className={
                            isOilOverdue
                              ? 'text-red-700 font-semibold'
                              : isOilDueSoon
                              ? 'text-amber-700 font-semibold'
                              : 'text-slate-700'
                          }
                        >
                          {nextOilDue.toLocaleString()}
                        </span>
                        {isOilOverdue && (
                          <span className="ml-1.5 text-[11px] font-sans font-medium text-red-700">
                            (Overdue)
                          </span>
                        )}
                        {isOilDueSoon && (
                          <span className="ml-1.5 text-[11px] font-sans font-medium text-amber-700">
                            (Due soon)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-700 whitespace-nowrap">
                        {formatDisplayDate(asset.dateOffRoad)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-700 whitespace-nowrap">
                        {formatDisplayDate(asset.dateOnRoad)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                        {offDays === null ? '–' : offDays}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {asset.status === 'on_road' ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            On road
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-red-700">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            Off road
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 max-w-[260px] truncate" title={asset.remarks}>
                        {asset.remarks || '–'}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap no-print">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditAsset(asset)}
                            title="Edit details & kms"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleOffRoad(asset)}
                            title={asset.status === 'on_road' ? 'Mark Off Road' : 'Restore to Road'}
                            className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                              asset.status === 'on_road'
                                ? 'text-red-700 hover:bg-red-50'
                                : 'text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1">
                              <Wrench className="w-3 h-3" />
                              {asset.status === 'on_road' ? 'Off rd' : 'Restore'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAsset(asset)}
                            title="Delete entry"
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-700 font-medium flex flex-wrap items-center justify-between gap-2">
          <span>
            {scopeLabel} – {meta.singular}: Held{' '}
            <span className="font-mono-tabular font-semibold">{categoryStats.held}</span> · On road{' '}
            <span className="font-mono-tabular font-semibold text-emerald-700">
              {categoryStats.onRoad}
            </span>{' '}
            · Off road{' '}
            <span className="font-mono-tabular font-semibold text-red-700">
              {categoryStats.offRoad}
            </span>{' '}
            · Availability{' '}
            <span className="font-mono-tabular font-semibold">
              {formatPct(categoryStats.availabilityPct)}
            </span>
          </span>
        </div>
      </div>
    </section>
  );
};
