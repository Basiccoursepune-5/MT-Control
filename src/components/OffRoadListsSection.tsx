import React from 'react';
import { Download } from 'lucide-react';
import { AssetCategory, FleetLocation, OffRoadEvent, PeriodPreset } from '../types/fleet';
import { calcOffRoadDays, downloadCsv, formatDisplayDate } from '../utils/dateAndStats';

interface OffRoadListsSectionProps {
  scopeTitle: string;
  asOnDate: string;
  includeRestored: boolean;
  onIncludeRestoredChange: (val: boolean) => void;
  activePreset: PeriodPreset;
  onPresetChange: (preset: PeriodPreset) => void;
  fromDate: string;
  toDate: string;
  onFromDateChange: (val: string) => void;
  onToDateChange: (val: string) => void;
  onClearDates: () => void;
  groupedEvents: Record<AssetCategory, OffRoadEvent[]>;
  locationsById: Record<string, FleetLocation>;
}

const PERIOD_BUTTONS: { id: PeriodPreset; label: string }[] = [
  { id: 'previous', label: 'Previous period' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'quarterly', label: 'Quarterly' },
  { id: 'yearly', label: 'Yearly' },
];

const OffRoadCategoryTable: React.FC<{
  title: string;
  events: OffRoadEvent[];
  locationsById: Record<string, FleetLocation>;
  asOnDate: string;
}> = ({ title, events, locationsById, asOnDate }) => {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-900">
        {title} (<span className="font-mono-tabular">{events.length}</span>)
      </h3>
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                <th className="py-2.5 px-3 whitespace-nowrap">S.No</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Location</th>
                <th className="py-2.5 px-3 whitespace-nowrap">BA/EM No</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Make &amp; type</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Date off rd</th>
                <th className="py-2.5 px-3 min-w-[260px]">
                  Action taken / spares demand / present status
                </th>
                <th className="py-2.5 px-3 whitespace-nowrap">Date on rd</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Total off rd days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-4 px-3 text-slate-500 font-medium">
                    Nil
                  </td>
                </tr>
              ) : (
                events.map((ev, index) => {
                  const days = calcOffRoadDays(ev.dateOffRoad, ev.dateOnRoad, asOnDate);
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-600">{index + 1}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                        {locationsById[ev.locationId]?.name || ev.locationId}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular font-medium text-slate-900 whitespace-nowrap">
                        {ev.baEmNo}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">{ev.makeType}</td>
                      <td className="py-2.5 px-3 font-mono-tabular text-red-700 whitespace-nowrap">
                        {formatDisplayDate(ev.dateOffRoad)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{ev.remarks || '–'}</td>
                      <td className="py-2.5 px-3 font-mono-tabular text-emerald-700 whitespace-nowrap">
                        {formatDisplayDate(ev.dateOnRoad)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-slate-900">
                        {days === null ? '–' : days}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const OffRoadListsSection: React.FC<OffRoadListsSectionProps> = ({
  scopeTitle,
  asOnDate,
  includeRestored,
  onIncludeRestoredChange,
  activePreset,
  onPresetChange,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onClearDates,
  groupedEvents,
  locationsById,
}) => {
  const totalCount =
    groupedEvents.vehicle.length + groupedEvents.equipment.length + groupedEvents.plant.length;

  const handleExportOffRoad = () => {
    const headers = [
      'Category',
      'S.No',
      'Location',
      'BA/EM No',
      'Make & type',
      'Date off rd',
      'Action taken / spares demand / present status',
      'Date on rd',
      'Total off rd days',
    ];
    const rows: (string | number)[][] = [];
    (['vehicle', 'equipment', 'plant'] as AssetCategory[]).forEach((cat) => {
      groupedEvents[cat].forEach((ev, idx) => {
        const days = calcOffRoadDays(ev.dateOffRoad, ev.dateOnRoad, asOnDate);
        rows.push([
          cat.charAt(0).toUpperCase() + cat.slice(1),
          idx + 1,
          locationsById[ev.locationId]?.name || ev.locationId,
          ev.baEmNo,
          ev.makeType,
          formatDisplayDate(ev.dateOffRoad),
          ev.remarks,
          formatDisplayDate(ev.dateOnRoad),
          days === null ? '–' : days,
        ]);
      });
    });
    downloadCsv(`off-road-list-${asOnDate}.csv`, headers, rows);
  };

  return (
    <section id="off-road-section" className="space-y-5 pt-4 border-t border-slate-200">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
          Off-road lists – {scopeTitle}
        </h2>
        <button
          type="button"
          onClick={handleExportOffRoad}
          disabled={totalCount === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors w-fit no-print cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export Off-Road CSV
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={includeRestored}
              onChange={(e) => onIncludeRestoredChange(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-900 focus:ring-blue-700"
            />
            Include vehicles already restored to road
          </label>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {PERIOD_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => onPresetChange(btn.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePreset === btn.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <label htmlFor="offroad-from" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              From date
            </label>
            <input
              id="offroad-from"
              type="date"
              value={fromDate}
              onChange={(e) => onFromDateChange(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            {fromDate && (
              <span className="text-[11px] font-mono-tabular text-slate-500">
                ({formatDisplayDate(fromDate)})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="offroad-to" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              To date
            </label>
            <input
              id="offroad-to"
              type="date"
              value={toDate}
              onChange={(e) => onToDateChange(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            {toDate && (
              <span className="text-[11px] font-mono-tabular text-slate-500">
                ({formatDisplayDate(toDate)})
              </span>
            )}
          </div>

          {(fromDate || toDate || activePreset !== 'custom') && (
            <button
              type="button"
              onClick={onClearDates}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear dates
            </button>
          )}
        </div>
      </div>

      <div className="space-y-5">
        <OffRoadCategoryTable
          title="Vehicles off road"
          events={groupedEvents.vehicle}
          locationsById={locationsById}
          asOnDate={asOnDate}
        />
        <OffRoadCategoryTable
          title="Equipments off road"
          events={groupedEvents.equipment}
          locationsById={locationsById}
          asOnDate={asOnDate}
        />
        <OffRoadCategoryTable
          title="Plants off road"
          events={groupedEvents.plant}
          locationsById={locationsById}
          asOnDate={asOnDate}
        />
      </div>
    </section>
  );
};
