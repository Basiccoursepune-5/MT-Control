import React, { useState } from 'react';
import { Download, Package, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.setAttribute('download', filename);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface StorePackagingModalProps {
  isIOS: boolean;
  initialTab?: 'mobile' | 'stores';
  onClose: () => void;
}

export const StorePackagingModal: React.FC<StorePackagingModalProps> = ({
  isIOS,
  initialTab = 'mobile',
  onClose,
}) => {
  const [tab, setTab] = useState<'mobile' | 'stores'>(initialTab);
  const [packageId, setPackageId] = useState('com.mtfleet.register');
  const [sha256, setSha256] = useState('');

  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const hostOnly = originUrl.replace(/^https?:\/\//, '');

  const handleDownloadAssetLinks = () => {
    downloadJsonFile('assetlinks.json', [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: packageId.trim() || 'com.mtfleet.register',
          sha256_cert_fingerprints: [
            sha256.trim() || 'REPLACE_WITH_GOOGLE_PLAY_APP_SIGNING_SHA256_FINGERPRINT',
          ],
        },
      },
    ]);
  };

  const handleDownloadTwaManifest = () => {
    downloadJsonFile('twa-manifest.json', {
      packageId: packageId.trim() || 'com.mtfleet.register',
      host: hostOnly,
      name: 'MT Fleet Register',
      launcherName: 'MT Fleet',
      display: 'standalone',
      themeColor: '#1E3A8A',
      backgroundColor: '#F8FAFC',
      startUrl: '/',
      iconUrl: `${originUrl}/pwa-512x512.png`,
      maskableIconUrl: `${originUrl}/pwa-maskable-512x512.png`,
      webManifestUrl: `${originUrl}/manifest.webmanifest`,
      appVersionCode: 1,
      appVersionName: '1.0.0',
      generatorApp: 'bubblewrap-cli',
      minSdkVersion: 21,
    });
  };

  const handleDownloadCapacitorConfig = () => {
    downloadJsonFile('capacitor.config.json', {
      appId: packageId.trim() || 'com.mtfleet.register',
      appName: 'MT Fleet Register',
      webDir: 'dist',
      bundledWebRuntime: false,
      ios: { contentInset: 'automatic' },
      android: { allowMixedContent: false },
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full p-6 space-y-5 my-8">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-blue-900" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Mobile Install &amp; App Store Packaging
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
          <button
            type="button"
            onClick={() => setTab('mobile')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
              tab === 'mobile'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Direct Mobile Install
          </button>
          <button
            type="button"
            onClick={() => setTab('stores')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
              tab === 'stores'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            App Store &amp; Google Play
          </button>
        </div>

        {tab === 'mobile' ? (
          isIOS ? (
            <ol className="space-y-2.5 text-xs text-slate-700 list-decimal list-inside">
              <li>
                Open this page in <strong>Safari</strong> (not an in-app browser).
              </li>
              <li>
                Tap the <strong>Share</strong> icon in the Safari toolbar.
              </li>
              <li>
                Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                <strong>Add</strong>.
              </li>
            </ol>
          ) : (
            <div className="space-y-3 text-xs text-slate-700">
              <p>
                Install this register directly on Android, iOS, or desktop with full offline
                support:
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1">
                <div className="font-semibold text-slate-900">Android (Chrome / Edge)</div>
                <p className="text-slate-600">
                  Open this URL in Chrome, tap the menu (<strong>⋮</strong>), and choose{' '}
                  <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1">
                <div className="font-semibold text-slate-900">iPhone / iPad (Safari)</div>
                <p className="text-slate-600">
                  Open in Safari, tap <strong>Share</strong>, and choose{' '}
                  <strong>Add to Home Screen</strong>.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1">
                <div className="font-semibold text-slate-900">Desktop (Chrome / Edge)</div>
                <p className="text-slate-600">
                  Click the <strong>Install</strong> icon in the right side of the browser address
                  bar.
                </p>
              </div>
            </div>
          )
        ) : (
          <div className="space-y-4 text-xs text-slate-700">
            <p className="text-slate-600">
              Your project is pre-configured with a Web App Manifest, icons, screenshots,{' '}
              <code className="font-mono-tabular bg-slate-100 px-1 rounded">twa-manifest.json</code>
              , <code className="font-mono-tabular bg-slate-100 px-1 rounded">capacitor.config.json</code>, and{' '}
              <code className="font-mono-tabular bg-slate-100 px-1 rounded">/.well-known/assetlinks.json</code>.
              Store submissions require your own Google Play Console and Apple Developer accounts.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Package / Bundle ID
                </label>
                <input
                  type="text"
                  value={packageId}
                  onChange={(e) => setPackageId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Play App Signing SHA-256 (optional)
                </label>
                <input
                  type="text"
                  value={sha256}
                  onChange={(e) => setSha256(e.target.value)}
                  placeholder="AA:BB:CC:..."
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadTwaManifest}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download twa-manifest.json
              </button>
              <button
                type="button"
                onClick={handleDownloadAssetLinks}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download assetlinks.json
              </button>
              <button
                type="button"
                onClick={handleDownloadCapacitorConfig}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download capacitor.config.json
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2">
              <div className="font-semibold text-slate-900">
                1. Google Play Store (.aab via Bubblewrap TWA or PWABuilder)
              </div>
              <pre className="font-mono-tabular text-[11px] bg-white border border-slate-200 rounded p-2.5 overflow-x-auto text-slate-800">
{`npx @bubblewrap/cli update
npx @bubblewrap/cli build`}
              </pre>
              <p className="text-[11px] text-slate-600">
                Upload the generated <code className="font-mono-tabular">app-release-bundle.aab</code>{' '}
                to Google Play Console, then copy its App Signing SHA-256 into{' '}
                <code className="font-mono-tabular">public/.well-known/assetlinks.json</code>.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2">
              <div className="font-semibold text-slate-900">
                2. Apple App Store (.ipa via Capacitor &amp; Xcode on macOS)
              </div>
              <pre className="font-mono-tabular text-[11px] bg-white border border-slate-200 rounded p-2.5 overflow-x-auto text-slate-800">
{`npm run build
npm i @capacitor/core @capacitor/cli @capacitor/ios
npx cap add ios && npx cap sync ios && npx cap open ios`}
              </pre>
              <p className="text-[11px] text-slate-600">
                In Xcode, select your Apple Developer Team, choose{' '}
                <strong>Product &rarr; Archive</strong>, and upload to App Store Connect.
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        Install App
      </button>

      {showGuide && (
        <StorePackagingModal isIOS={isIOS} onClose={() => setShowGuide(false)} />
      )}
    </>
  );
};
