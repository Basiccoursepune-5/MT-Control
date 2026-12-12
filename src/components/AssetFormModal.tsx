import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AssetCategory, AssetStatus, FleetAsset, FleetLocation, SCHEMA_LIMITS } from '../types/fleet';
import { getTodayIso } from '../utils/dateAndStats';

export type AssetModalMode =
  | { type: 'add'; category: AssetCategory; defaultLocationId: string }
  | { type: 'edit'; asset: FleetAsset }
  | { type: 'toggle_status'; asset: FleetAsset };

interface AssetFormModalProps {
  mode: AssetModalMode;
  locations: FleetLocation[];
  onClose: () => void;
  onSaveNew: (data: {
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
  }) => Promise<void>;
  onSaveEdit: (
    asset: FleetAsset,
    data: {
      locationId: string;
      baEmNo: string;
      makeType: string;
      previousKms: number;
      periodKms: number;
      lastOilChangeKms: number;
      oilChangeFreqKms: number;
      remarks: string;
    },
  ) => Promise<void>;
  onToggleStatus: (
    asset: FleetAsset,
    nextStatus: AssetStatus,
    dateValue: string,
    remarks: string,
  ) => Promise<void>;
}

const CATEGORY_TITLES: Record<AssetCategory, string> = {
  vehicle: 'vehicle',
  equipment: 'equipment',
  plant: 'plant',
};

export const AssetFormModal: React.FC<AssetFormModalProps> = ({
  mode,
  locations,
  onClose,
  onSaveNew,
  onSaveEdit,
  onToggleStatus,
}) => {
  const today = getTodayIso();
  const initialCategory: AssetCategory =
    mode.type === 'add' ? mode.category : mode.asset.category;

  const [locationId, setLocationId] = useState(
    mode.type === 'add'
      ? mode.defaultLocationId || locations[0]?.id || ''
      : mode.asset.locationId,
  );
  const [baEmNo, setBaEmNo] = useState(mode.type === 'add' ? '' : mode.asset.baEmNo);
  const [makeType, setMakeType] = useState(mode.type === 'add' ? '' : mode.asset.makeType);
  const [previousKms, setPreviousKms] = useState(
    mode.type === 'add' ? '0' : String(mode.asset.previousKms),
  );
  const [periodKms, setPeriodKms] = useState(
    mode.type === 'add' ? '0' : String(mode.asset.periodKms),
  );
  const [lastOilChangeKms, setLastOilChangeKms] = useState(
    mode.type === 'add' ? '0' : String(mode.asset.lastOilChangeKms),
  );
  const [oilChangeFreqKms, setOilChangeFreqKms] = useState(
    mode.type === 'add' ? '5000' : String(mode.asset.oilChangeFreqKms),
  );
  const [status, setStatus] = useState<AssetStatus>(
    mode.type === 'add'
      ? 'on_road'
      : mode.type === 'toggle_status'
      ? mode.asset.status === 'on_road'
        ? 'off_road'
        : 'on_road'
      : mode.asset.status,
  );
  const [dateOffRoad, setDateOffRoad] = useState(
    mode.type === 'add' ? today : mode.asset.dateOffRoad || today,
  );
  const [dateOnRoad, setDateOnRoad] = useState(
    mode.type === 'add' ? '' : today,
  );
  const [remarks, setRemarks] = useState(
    mode.type === 'add' ? '' : mode.asset.remarks,
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalKmsPreview = (Number(previousKms) || 0) + (Number(periodKms) || 0);
  const nextOilDuePreview =
    (Number(lastOilChangeKms) || 0) + Math.max(1, Number(oilChangeFreqKms) || 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      if (mode.type === 'toggle_status') {
        const targetStatus = mode.asset.status === 'on_road' ? 'off_road' : 'on_road';
        const chosenDate = targetStatus === 'off_road' ? dateOffRoad : dateOnRoad;
        if (!SCHEMA_LIMITS.REQUIRED_DATE_PATTERN.test(chosenDate)) {
          throw new Error('Please choose a valid date.');
        }
        await onToggleStatus(mode.asset, targetStatus, chosenDate, remarks);
        onClose();
        return;
      }

      if (!locationId) throw new Error('Please select a location.');
      if (!baEmNo.trim()) throw new Error('BA/EM No is required.');
      if (!makeType.trim()) throw new Error('Make & type is required.');

      const prev = Math.max(0, Number(previousKms) || 0);
      const period = Math.max(0, Number(periodKms) || 0);
      const lastOil = Math.max(0, Number(lastOilChangeKms) || 0);
      const oilFreq = Math.max(1, Number(oilChangeFreqKms) || 5000);

      if (mode.type === 'add') {
        await onSaveNew({
          category: mode.category,
          locationId,
          baEmNo,
          makeType,
          previousKms: prev,
          periodKms: period,
          lastOilChangeKms: lastOil,
          oilChangeFreqKms: oilFreq,
          status,
          dateOffRoad: status === 'off_road' ? dateOffRoad : '',
          dateOnRoad: status === 'on_road' ? '' : '',
          remarks,
        });
      } else {
        await onSaveEdit(mode.asset, {
          locationId,
          baEmNo,
          makeType,
          previousKms: prev,
          periodKms: period,
          lastOilChangeKms: lastOil,
          oilChangeFreqKms: oilFreq,
          remarks,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSaving(false);
    }
  };

  if (mode.type === 'toggle_status') {
    const goingOffRoad = mode.asset.status === 'on_road';
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-semibold text-slate-900">
              {goingOffRoad ? 'Mark Off Road' : 'Restore to Road'} —{' '}
              <span className="font-mono-tabular">{mode.asset.baEmNo}</span>
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-xs text-slate-600">
              {mode.asset.makeType}
            </div>

            {goingOffRoad ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date off road
                </label>
                <input
                  type="date"
                  required
                  value={dateOffRoad}
                  onChange={(e) => setDateOffRoad(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date restored on road
                </label>
                <input
                  type="date"
                  required
                  value={dateOnRoad}
                  onChange={(e) => setDateOnRoad(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Action taken / spares demand / present status
              </label>
              <textarea
                rows={3}
                maxLength={SCHEMA_LIMITS.REMARKS_MAX}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder={
                  goingOffRoad
                    ? 'Enter defect details, spares demand, workshop reference...'
                    : 'Enter repair completion remarks...'
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            {error && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`px-4 py-2 text-xs font-medium text-white rounded-md transition-colors cursor-pointer disabled:opacity-60 ${
                  goingOffRoad
                    ? 'bg-red-700 hover:bg-red-800'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {saving ? 'Saving...' : goingOffRoad ? 'Confirm Off Road' : 'Confirm Restore'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full p-6 space-y-5 my-8">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-display text-base font-semibold text-slate-900">
            {mode.type === 'add'
              ? `Add ${CATEGORY_TITLES[initialCategory]}`
              : `Edit ${CATEGORY_TITLES[initialCategory]} — ${mode.asset.baEmNo}`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">BA/EM No</label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.BA_EM_NO_MAX}
                value={baEmNo}
                onChange={(e) => setBaEmNo(e.target.value)}
                placeholder="e.g. BA-14D-02918"
                className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Make &amp; type</label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.MAKE_TYPE_MAX}
                value={makeType}
                onChange={(e) => setMakeType(e.target.value)}
                placeholder="e.g. Tata LPTA 715 4x4"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Previous kms run
              </label>
              <input
                type="number"
                min={0}
                value={previousKms}
                onChange={(e) => setPreviousKms(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                kms run during period
              </label>
              <input
                type="number"
                min={0}
                value={periodKms}
                onChange={(e) => setPeriodKms(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Total kms run (auto)
              </label>
              <div className="w-full px-3 py-2 text-xs font-mono-tabular bg-slate-50 border border-slate-200 rounded-md text-slate-900 font-semibold">
                {totalKmsPreview.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Last oil change at (kms)
              </label>
              <input
                type="number"
                min={0}
                value={lastOilChangeKms}
                onChange={(e) => setLastOilChangeKms(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Frequency of change
              </label>
              <input
                type="number"
                min={1}
                value={oilChangeFreqKms}
                onChange={(e) => setOilChangeFreqKms(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Next oil change due (auto)
              </label>
              <div className="w-full px-3 py-2 text-xs font-mono-tabular bg-slate-50 border border-slate-200 rounded-md text-slate-900 font-semibold">
                {nextOilDuePreview.toLocaleString()}
              </div>
            </div>
          </div>

          {mode.type === 'add' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Initial status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AssetStatus)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  <option value="on_road">On road</option>
                  <option value="off_road">Off road</option>
                </select>
              </div>

              {status === 'off_road' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Date off road
                  </label>
                  <input
                    type="date"
                    required
                    value={dateOffRoad}
                    onChange={(e) => setDateOffRoad(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Remarks (action taken / spares demand / present status)
            </label>
            <textarea
              rows={2}
              maxLength={SCHEMA_LIMITS.REMARKS_MAX}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional remarks..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          {error && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : mode.type === 'add' ? 'Add to register' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
