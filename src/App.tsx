import { useMemo, useState } from 'react';
import {
  ClipboardList,
  MapPin,
  Menu,
  Package,
  Pencil,
  Plus,
  Printer,
  X,
} from 'lucide-react';
import {
  addAssetToStore,
  addLocationToStore,
  deleteAssetFromStore,
  FleetStoreState,
  loadFleetStore,
  markAssetOffRoadInStore,
  restoreAssetToRoadInStore,
  updateAssetInStore,
  updateLocationInStore,
} from './services/localFleetStore';
import {
  AssetCategory,
  FleetAsset,
  FleetLocation,
  PeriodPreset,
} from './types/fleet';
import {
  computeCategoryStats,
  computeLocationMatrix,
  filterOffRoadEvents,
  getPeriodDateRange,
  getTodayIso,
} from './utils/dateAndStats';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SummaryCardsAndMatrix } from './components/SummaryCardsAndMatrix';
import { RegisterTable } from './components/RegisterTable';
import { OffRoadListsSection } from './components/OffRoadListsSection';
import { AssetFormModal, AssetModalMode } from './components/AssetFormModal';
import { LocationModal } from './components/LocationModal';
import { PWAInstallButton, StorePackagingModal } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

function FleetWorkspace() {
  const [store, setStore] = useState<FleetStoreState>(() => loadFleetStore());
  const [selectedScope, setSelectedScope] = useState<string | 'all'>('all');
  const [activeCategory, setActiveCategory] = useState<AssetCategory>('vehicle');
  const [asOnDate, setAsOnDate] = useState<string>(getTodayIso);

  const [includeRestored, setIncludeRestored] = useState(false);
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('custom');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [assetModal, setAssetModal] = useState<AssetModalMode | null>(null);
  const [locationModal, setLocationModal] = useState<
    { type: 'add'; nextOrder: number } | { type: 'edit'; location: FleetLocation } | null
  >(null);
  const [pendingDeleteAsset, setPendingDeleteAsset] = useState<FleetAsset | null>(null);
  const [storeModalOpen, setStoreModalOpen] = useState(false);

  const { locations, assets, offRoadEvents } = store;

  const locationsById = useMemo(() => {
    const map: Record<string, FleetLocation> = {};
    locations.forEach((loc) => {
      map[loc.id] = loc;
    });
    return map;
  }, [locations]);

  const scopedAssets = useMemo(() => {
    if (selectedScope === 'all') return assets;
    return assets.filter((a) => a.locationId === selectedScope);
  }, [assets, selectedScope]);

  const vehicleStats = useMemo(
    () => computeCategoryStats(scopedAssets.filter((a) => a.category === 'vehicle')),
    [scopedAssets],
  );
  const equipmentStats = useMemo(
    () => computeCategoryStats(scopedAssets.filter((a) => a.category === 'equipment')),
    [scopedAssets],
  );
  const plantStats = useMemo(
    () => computeCategoryStats(scopedAssets.filter((a) => a.category === 'plant')),
    [scopedAssets],
  );

  const matrixRows = useMemo(
    () => computeLocationMatrix(locations, assets),
    [locations, assets],
  );

  const groupedOffRoadEvents = useMemo(
    () =>
      filterOffRoadEvents(offRoadEvents, {
        selectedLocationId: selectedScope,
        includeRestored,
        fromDate,
        toDate,
      }),
    [offRoadEvents, selectedScope, includeRestored, fromDate, toDate],
  );

  const activeCategoryStats =
    activeCategory === 'vehicle'
      ? vehicleStats
      : activeCategory === 'equipment'
      ? equipmentStats
      : plantStats;

  const handlePeriodPreset = (preset: PeriodPreset) => {
    setPeriodPreset(preset);
    const range = getPeriodDateRange(preset, asOnDate);
    setFromDate(range.fromDate);
    setToDate(range.toDate);
  };

  const currentLocName =
    selectedScope === 'all'
      ? 'all locations'
      : locationsById[selectedScope]?.name || 'Location';

  const registerTitle =
    selectedScope === 'all'
      ? 'Compiled register – all locations'
      : `${currentLocName} register`;

  const scopeLabel =
    selectedScope === 'all' ? 'Compiled total' : `${currentLocName} total`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-8 no-print">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle locations menu"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-2 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            MT Fleet Register
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600">
          <a
            href="#register-top"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Compiled
          </a>
          <a
            href="#register-section"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Registers
          </a>
          <a
            href="#off-road-section"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Off-Road
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Print
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton />
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Mobile sidebar backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden no-print"
          />
        )}

        {/* Sidebar Navigation */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 no-print ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-4 space-y-2 overflow-y-auto flex-1">
            <div className="flex items-center justify-between lg:hidden pb-2 border-b border-slate-100">
              <span className="text-xs font-semibold text-slate-700">Locations</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedScope('all');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                selectedScope === 'all'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                Compiled (all locations)
              </span>
              <span className="font-mono-tabular text-[11px] opacity-80">{assets.length}</span>
            </button>

            <div className="pt-2 space-y-1">
              {locations.map((loc) => {
                const locCount = assets.filter((a) => a.locationId === loc.id).length;
                const locOff = assets.filter(
                  (a) => a.locationId === loc.id && a.status === 'off_road',
                ).length;
                const active = selectedScope === loc.id;
                return (
                  <div key={loc.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedScope(loc.id);
                        setSidebarOpen(false);
                      }}
                      className={`flex-1 flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer min-w-0 ${
                        active
                          ? 'bg-blue-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="truncate">{loc.name}</span>
                      </span>
                      <span className="font-mono-tabular text-[11px] shrink-0 ml-2">
                        {locCount}
                        {locOff > 0 && (
                          <span className={active ? 'text-red-200 ml-1' : 'text-red-700 ml-1'}>
                            ({locOff})
                          </span>
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLocationModal({ type: 'edit', location: loc })}
                      title={`Rename ${loc.name}`}
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-slate-800 rounded transition-opacity cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <button
                type="button"
                onClick={() =>
                  setLocationModal({ type: 'add', nextOrder: locations.length + 1 })
                }
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add location
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  setStoreModalOpen(true);
                }}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Package className="w-3.5 h-3.5" />
                App Store &amp; Play Store
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  window.print();
                }}
                className="w-full md:hidden min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Report
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main id="register-top" className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-8">
          <SummaryCardsAndMatrix
            title={registerTitle}
            asOnDate={asOnDate}
            onAsOnDateChange={setAsOnDate}
            showMatrix={selectedScope === 'all'}
            vehicleStats={vehicleStats}
            equipmentStats={equipmentStats}
            plantStats={plantStats}
            matrixRows={matrixRows}
            onSelectLocation={(locId) => setSelectedScope(locId)}
          />

          <div id="register-section">
            <RegisterTable
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              assets={scopedAssets}
              locationsById={locationsById}
              asOnDate={asOnDate}
              scopeLabel={scopeLabel}
              categoryStats={activeCategoryStats}
              onAddAsset={(category) =>
                setAssetModal({
                  type: 'add',
                  category,
                  defaultLocationId:
                    selectedScope === 'all' ? locations[0]?.id || '' : selectedScope,
                })
              }
              onEditAsset={(asset) => setAssetModal({ type: 'edit', asset })}
              onToggleOffRoad={(asset) => setAssetModal({ type: 'toggle_status', asset })}
              onDeleteAsset={(asset) => setPendingDeleteAsset(asset)}
            />
          </div>

          <OffRoadListsSection
            scopeTitle={currentLocName}
            asOnDate={asOnDate}
            includeRestored={includeRestored}
            onIncludeRestoredChange={setIncludeRestored}
            activePreset={periodPreset}
            onPresetChange={handlePeriodPreset}
            fromDate={fromDate}
            toDate={toDate}
            onFromDateChange={(val) => {
              setPeriodPreset('custom');
              setFromDate(val);
            }}
            onToDateChange={(val) => {
              setPeriodPreset('custom');
              setToDate(val);
            }}
            onClearDates={() => {
              setPeriodPreset('custom');
              setFromDate('');
              setToDate('');
            }}
            groupedEvents={groupedOffRoadEvents}
            locationsById={locationsById}
          />
        </main>
      </div>

      {/* Modals */}
      {assetModal && (
        <AssetFormModal
          mode={assetModal}
          locations={locations}
          onClose={() => setAssetModal(null)}
          onSaveNew={async (data) => {
            setStore((prev) => addAssetToStore(prev, data));
          }}
          onSaveEdit={async (asset, data) => {
            setStore((prev) => updateAssetInStore(prev, asset.id, data));
          }}
          onToggleStatus={async (asset, nextStatus, dateVal, remarks) => {
            if (nextStatus === 'off_road') {
              setStore((prev) => markAssetOffRoadInStore(prev, asset, dateVal, remarks));
            } else {
              setStore((prev) => restoreAssetToRoadInStore(prev, asset, dateVal, remarks));
            }
          }}
        />
      )}

      {locationModal && (
        <LocationModal
          mode={locationModal}
          onClose={() => setLocationModal(null)}
          onAdd={async (name, code, order) => {
            setStore((prev) => addLocationToStore(prev, name, code, order));
          }}
          onEdit={async (loc, name, code) => {
            setStore((prev) => updateLocationInStore(prev, loc.id, { name, code }));
          }}
        />
      )}

      {pendingDeleteAsset && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-sm w-full p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Delete register entry
            </h3>
            <p className="text-xs text-slate-600">
              Remove{' '}
              <span className="font-mono-tabular font-semibold">
                {pendingDeleteAsset.baEmNo}
              </span>{' '}
              ({pendingDeleteAsset.makeType}) from the register? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteAsset(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setStore((prev) => deleteAssetFromStore(prev, pendingDeleteAsset.id));
                  setPendingDeleteAsset(null);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {storeModalOpen && (
        <StorePackagingModal
          isIOS={/iphone|ipad|ipod/i.test(navigator.userAgent)}
          initialTab="stores"
          onClose={() => setStoreModalOpen(false)}
        />
      )}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FleetWorkspace />
    </ErrorBoundary>
  );
}
