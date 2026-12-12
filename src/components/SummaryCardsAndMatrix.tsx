import React from 'react';
import { CategoryStats, LocationMatrixRow } from '../types/fleet';
import { formatPct } from '../utils/dateAndStats';

interface SummaryCardsAndMatrixProps {
  title: string;
  asOnDate: string;
  onAsOnDateChange: (date: string) => void;
  showMatrix: boolean;
  vehicleStats: CategoryStats;
  equipmentStats: CategoryStats;
  plantStats: CategoryStats;
  matrixRows: LocationMatrixRow[];
  onSelectLocation: (locationId: string) => void;
}

const StatCard: React.FC<{ label: string; stats: CategoryStats }> = ({ label, stats }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="text-sm font-semibold text-slate-900 mb-4">{label}</div>
      <div className="grid grid-cols-4 gap-3">
        <div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900">
            {stats.held}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Held</div>
        </div>
        <div>
          <div className="font-mono-tabular text-2xl font-semibold text-emerald-700">
            {stats.onRoad}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">On road</div>
        </div>
        <div>
          <div
            className={`font-mono-tabular text-2xl font-semibold ${
              stats.offRoad > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {stats.offRoad}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Off road</div>
        </div>
        <div>
          <div className="font-mono-tabular text-2xl font-semibold text-blue-900">
            {formatPct(stats.availabilityPct)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">% Avail</div>
        </div>
      </div>
    </div>
  );
};

export const SummaryCardsAndMatrix: React.FC<SummaryCardsAndMatrixProps> = ({
  title,
  asOnDate,
  onAsOnDateChange,
  showMatrix,
  vehicleStats,
  equipmentStats,
  plantStats,
  matrixRows,
  onSelectLocation,
}) => {
  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight text-balance">
          {title} – availability as on <span className="font-mono-tabular">{asOnDate}</span>
        </h1>
        <div className="flex items-center gap-2 shrink-0 no-print">
          <label htmlFor="as-on-date" className="text-xs font-medium text-slate-600 whitespace-nowrap">
            As on date
          </label>
          <input
            id="as-on-date"
            type="date"
            value={asOnDate}
            onChange={(e) => onAsOnDateChange(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Vehicles" stats={vehicleStats} />
        <StatCard label="Equipments" stats={equipmentStats} />
        <StatCard label="Plants" stats={plantStats} />
      </div>

      {showMatrix && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                  <th rowSpan={2} className="py-2.5 px-3 border-r border-slate-200 align-middle whitespace-nowrap">
                    Location
                  </th>
                  <th colSpan={4} className="py-2 px-3 text-center border-r border-slate-200 border-b border-slate-200">
                    Vehicle
                  </th>
                  <th colSpan={4} className="py-2 px-3 text-center border-r border-slate-200 border-b border-slate-200">
                    Equipment
                  </th>
                  <th colSpan={4} className="py-2 px-3 text-center border-b border-slate-200">
                    Plant
                  </th>
                </tr>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Held</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">On rd</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Off rd</th>
                  <th className="py-2 px-2.5 text-right border-r border-slate-200 whitespace-nowrap">% Avail</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Held</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">On rd</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Off rd</th>
                  <th className="py-2 px-2.5 text-right border-r border-slate-200 whitespace-nowrap">% Avail</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Held</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">On rd</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Off rd</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">% Avail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matrixRows.map((row) => (
                  <tr
                    key={row.location.id}
                    onClick={() => onSelectLocation(row.location.id)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-medium text-slate-900 border-r border-slate-100 whitespace-nowrap">
                      {row.location.name}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono-tabular text-slate-800">{row.vehicle.held}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono-tabular text-emerald-700">{row.vehicle.onRoad}</td>
                    <td className={`py-2.5 px-2.5 text-right font-mono-tabular ${row.vehicle.offRoad > 0 ? 'text-red-700 font-semibold' : 'text-slate-600'}`}>
                      {row.vehicle.offRoad}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono-tabular text-slate-700 border-r border-slate-100">
                      {formatPct(row.vehicle.availabilityPct)}
                    </td>

                    <td className="py-2.5 px-2.5 text-right font-mono-tabular text-slate-800">{row.equipment.held}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono-tabular text-emerald-700">{row.equipment.onRoad}</td>
                    <td className={`py-2.5 px-2.5 text-right font-mono-tabular ${row.equipment.offRoad > 0 ? 'text-red-700 font-semibold' : 'text-slate-600'}`}>
                      {row.equipment.offRoad}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono-tabular text-slate-700 border-r border-slate-100">
                      {formatPct(row.equipment.availabilityPct)}
                    </td>

                    <td className="py-2.5 px-2.5 text-right font-mono-tabular text-slate-800">{row.plant.held}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono-tabular text-emerald-700">{row.plant.onRoad}</td>
                    <td className={`py-2.5 px-2.5 text-right font-mono-tabular ${row.plant.offRoad > 0 ? 'text-red-700 font-semibold' : 'text-slate-600'}`}>
                      {row.plant.offRoad}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono-tabular text-slate-700">
                      {formatPct(row.plant.availabilityPct)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                  <td className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap">Compiled Total</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular">{vehicleStats.held}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular text-emerald-700">{vehicleStats.onRoad}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular text-red-700">{vehicleStats.offRoad}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular border-r border-slate-200">{formatPct(vehicleStats.availabilityPct)}</td>

                  <td className="py-2.5 px-2.5 text-right font-mono-tabular">{equipmentStats.held}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular text-emerald-700">{equipmentStats.onRoad}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular text-red-700">{equipmentStats.offRoad}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular border-r border-slate-200">{formatPct(equipmentStats.availabilityPct)}</td>

                  <td className="py-2.5 px-2.5 text-right font-mono-tabular">{plantStats.held}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular text-emerald-700">{plantStats.onRoad}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular text-red-700">{plantStats.offRoad}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono-tabular">{formatPct(plantStats.availabilityPct)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
