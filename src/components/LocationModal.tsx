import React, { useState } from 'react';
import { X } from 'lucide-react';
import { FleetLocation, SCHEMA_LIMITS } from '../types/fleet';

interface LocationModalProps {
  mode: { type: 'add'; nextOrder: number } | { type: 'edit'; location: FleetLocation };
  onClose: () => void;
  onAdd: (name: string, code: string, order: number) => Promise<void>;
  onEdit: (location: FleetLocation, name: string, code: string) => Promise<void>;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  mode,
  onClose,
  onAdd,
  onEdit,
}) => {
  const [name, setName] = useState(
    mode.type === 'add' ? `Location ${mode.nextOrder}` : mode.location.name,
  );
  const [code, setCode] = useState(
    mode.type === 'add'
      ? `LOC-${String(mode.nextOrder).padStart(2, '0')}`
      : mode.location.code,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (!name.trim()) throw new Error('Location name is required.');
      if (mode.type === 'add') {
        await onAdd(name, code, mode.nextOrder);
      } else {
        await onEdit(mode.location, name, code);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save location.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-display text-base font-semibold text-slate-900">
            {mode.type === 'add' ? 'Add location' : `Rename ${mode.location.name}`}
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
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Location name
            </label>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.LOCATION_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Location 11 or Workshop Detachment"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Unit code
            </label>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.LOCATION_CODE_MAX}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. LOC-11"
              className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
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
              className="px-4 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : mode.type === 'add' ? 'Add location' : 'Save location'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
