import React, { useState, useEffect } from 'react';
import {
  X,
  RefreshCw,
  Download,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  ExternalLink,
  Smartphone,
  Sparkles,
  Settings,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  getInstalledAppVersion,
  getSavedUpdateSource,
  saveUpdateSource,
  getSavedGithubToken,
  saveGithubToken,
  getAutoCheckUpdate,
  setAutoCheckUpdate,
  checkForAppUpdate,
  canInstallNativePackages,
  openNativeInstallPermissionSettings,
  startAppUpdateInstall,
  UpdateCheckResult,
  UpdateProgressEvent,
} from '../utils/appUpdater';

interface AppUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialResult?: UpdateCheckResult | null;
  autoStartInstall?: boolean;
  onUpdateFoundChange?: (hasUpdate: boolean) => void;
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  isOpen,
  onClose,
  initialResult = null,
  autoStartInstall = false,
  onUpdateFoundChange,
}) => {
  const versionInfo = getInstalledAppVersion();
  const [sourceInput, setSourceInput] = useState<string>(() => getSavedUpdateSource());
  const [tokenInput, setTokenInput] = useState<string>(() => getSavedGithubToken());
  const [showToken, setShowToken] = useState(false);
  const [autoCheck, setAutoCheck] = useState<boolean>(() => getAutoCheckUpdate());
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<UpdateCheckResult | null>(initialResult);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [progress, setProgress] = useState<UpdateProgressEvent>({
    percent: 0,
    status: 'idle',
    message: '',
  });
  const autoStartedRef = React.useRef(false);

  useEffect(() => {
    if (initialResult) {
      setResult(initialResult);
    }
  }, [initialResult]);

  useEffect(() => {
    if (!isOpen) {
      autoStartedRef.current = false;
      return;
    }
    if (autoStartInstall && !autoStartedRef.current && initialResult?.hasUpdate && initialResult.apkUrl) {
      autoStartedRef.current = true;
      (async () => {
        const outcome = await startAppUpdateInstall(
          initialResult.apkUrl,
          initialResult.latestVersionName,
          getSavedGithubToken()
        );
        if (outcome.needsPermission) {
          setNeedsPermission(true);
        } else if (outcome.error) {
          setProgress({ percent: -1, status: 'error', message: outcome.error });
        } else if (!versionInfo.isNativeAndroid) {
          setProgress({
            percent: 100,
            status: 'installing',
            message: 'APKのダウンロードを開始しました。ダウンロード後に端末でインストールしてください。',
          });
        }
      })();
    }
  }, [isOpen, autoStartInstall, initialResult, versionInfo.isNativeAndroid]);

  useEffect(() => {
    if (!isOpen) return;
    (window as any).onResonaUpdateProgress = (percent: number, status: string, message: string) => {
      const normalizedStatus: UpdateProgressEvent['status'] =
        status === 'downloading' || status === 'installing' || status === 'error' ? status : 'idle';
      setProgress({
        percent: Number.isFinite(percent) ? percent : 0,
        status: normalizedStatus,
        message: message || '',
      });
    };
    return () => {
      delete (window as any).onResonaUpdateProgress;
    };
  }, [isOpen]);

  // Re-check install permission when returning from Android Settings
  useEffect(() => {
    if (!isOpen || !needsPermission) return;
    const handleFocus = () => {
      if (canInstallNativePackages()) {
        setNeedsPermission(false);
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [isOpen, needsPermission]);

  if (!isOpen) return null;

  const handleCheckUpdate = async () => {
    const trimmed = sourceInput.trim();
    const trimmedToken = tokenInput.trim();
    saveUpdateSource(trimmed);
    saveGithubToken(trimmedToken);
    setIsChecking(true);
    setProgress({ percent: 0, status: 'idle', message: '' });
    setNeedsPermission(false);
    try {
      const res = await checkForAppUpdate(trimmed, trimmedToken);
      setResult(res);
      onUpdateFoundChange?.(Boolean(res.hasUpdate && !res.error));
    } finally {
      setIsChecking(false);
    }
  };

  const handleInstall = async () => {
    if (!result?.apkUrl) return;
    const trimmedToken = tokenInput.trim();
    saveGithubToken(trimmedToken);
    const outcome = await startAppUpdateInstall(result.apkUrl, result.latestVersionName, trimmedToken);
    if (outcome.needsPermission) {
      setNeedsPermission(true);
    } else if (outcome.error) {
      setProgress({
        percent: -1,
        status: 'error',
        message: outcome.error,
      });
    } else if (!versionInfo.isNativeAndroid) {
      setProgress({
        percent: 100,
        status: 'installing',
        message: 'APKのダウンロードを開始しました。ダウンロード後に端末でインストールしてください。',
      });
    }
  };

  const handleToggleAutoCheck = () => {
    const next = !autoCheck;
    setAutoCheck(next);
    setAutoCheckUpdate(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto no-scrollbar rounded-2xl bg-[#181818] border border-white/[0.1] shadow-2xl p-5 sm:p-6 text-white animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff0033] to-rose-600 flex items-center justify-center shrink-0">
              <RefreshCw className={`w-5 h-5 text-white ${isChecking ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">アプリ内アップデート</h3>
              <p className="text-xs text-neutral-400">
                現在のバージョン: <span className="text-white font-semibold">v{versionInfo.versionName}</span> (build {versionInfo.versionCode}) •{' '}
                {versionInfo.isNativeAndroid ? 'Androidアプリ版' : 'Web版'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-neutral-400 hover:text-white active:scale-90 transition-transform cursor-pointer"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Update Source Input */}
          <div className="p-4 rounded-xl bg-[#212121] border border-white/[0.08] space-y-3">
            <div>
              <label className="text-xs font-bold text-neutral-200 block mb-1.5">
                更新元の GitHub リポジトリ または version.json URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sourceInput}
                  onChange={(e) => setSourceInput(e.target.value)}
                  placeholder="例: username/Resona-Music"
                  className="flex-1 bg-black/40 border border-white/15 rounded-lg px-3 py-2 text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white/35"
                />
                <button
                  onClick={handleCheckUpdate}
                  disabled={isChecking || !sourceInput.trim()}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-neutral-200 disabled:opacity-40 text-black text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                  {isChecking ? '確認中...' : '確認'}
                </button>
              </div>
            </div>

            {/* Private Repo Read-Only Token (Option A) */}
            <div>
              <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5 mb-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                GitHub アクセストークン（非公開リポジトリ用・読み取り専用）
              </label>
              <div className="relative flex items-center">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="github_pat_...（公開リポジトリなら空欄OK）"
                  className="w-full bg-black/40 border border-white/15 rounded-lg pl-3 pr-10 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white/35 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  className="absolute right-2 w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
                  aria-label={showToken ? 'トークンを隠す' : 'トークンを表示'}
                >
                  {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-[10px] text-neutral-400 mt-1 leading-relaxed">
                非公開リポジトリのまま更新する場合、GitHub の Fine-grained PAT（対象リポジトリの <code className="text-neutral-200">Contents: Read-only</code> のみ）を貼り付けると端末内に安全に保存されます。
              </p>
            </div>

            {/* Auto-check toggle */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-neutral-300">起動時に自動で最新バージョンを確認する</span>
              <button
                type="button"
                onClick={handleToggleAutoCheck}
                className={`w-10 h-5 rounded-full transition-colors relative p-0.5 cursor-pointer ${
                  autoCheck ? 'bg-[#ff0033]' : 'bg-neutral-700'
                }`}
                aria-label="自動チェック"
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    autoCheck ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Result Card */}
          {result && (
            <div
              className={`p-4 rounded-xl border space-y-3 animate-fade-in ${
                result.error
                  ? 'bg-red-500/10 border-red-500/30'
                  : result.hasUpdate
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-white/[0.04] border-white/[0.08]'
              }`}
            >
              {result.error ? (
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-red-200 leading-relaxed">{result.error}</div>
                </div>
              ) : result.hasUpdate ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-white">
                          新しいバージョン v{result.latestVersionName} が利用可能です
                        </div>
                        <div className="text-[11px] text-emerald-300">
                          v{versionInfo.versionName} → v{result.latestVersionName}
                        </div>
                      </div>
                    </div>
                    {result.htmlUrl && (
                      <a
                        href={result.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-neutral-300 hover:text-white flex items-center gap-1 shrink-0"
                      >
                        詳細
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {result.releaseNotes && (
                    <div className="p-3 rounded-lg bg-black/35 text-xs text-neutral-200 whitespace-pre-wrap max-h-36 overflow-y-auto leading-relaxed">
                      {result.releaseNotes}
                    </div>
                  )}

                  {/* Permission Prompt for Android 8+ */}
                  {needsPermission && (
                    <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/35 space-y-2">
                      <div className="flex items-start gap-2 text-xs text-amber-200">
                        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>
                          初回のみ Android の設定で「この提供元のアプリを許可」を ON にする必要があります。許可後に戻って「今すぐ更新」を押してください。
                        </span>
                      </div>
                      <button
                        onClick={openNativeInstallPermissionSettings}
                        className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        Android のインストール権限設定を開く
                      </button>
                    </div>
                  )}

                  {/* Download Progress Bar */}
                  {progress.status !== 'idle' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className={progress.status === 'error' ? 'text-red-300' : 'text-emerald-200'}>
                          {progress.message}
                        </span>
                        {progress.percent >= 0 && progress.status === 'downloading' && (
                          <span className="font-mono text-white">{progress.percent}%</span>
                        )}
                      </div>
                      {progress.status !== 'error' && (
                        <div className="w-full h-2 rounded-full bg-black/50 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400 transition-[width] duration-200 rounded-full"
                            style={{ width: `${Math.max(4, progress.percent)}%` }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    onClick={handleInstall}
                    disabled={progress.status === 'downloading'}
                    className="w-full py-2.5 rounded-xl bg-white hover:bg-neutral-200 disabled:opacity-50 text-black text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {progress.status === 'downloading'
                      ? `ダウンロード中 (${progress.percent}%)`
                      : versionInfo.isNativeAndroid
                      ? '今すぐダウンロードして更新'
                      : '最新APKをダウンロード'}
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-white">最新バージョンです</div>
                    <div className="text-xs text-neutral-400">
                      現在インストール済みの v{versionInfo.versionName} が最新です。
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Setup Guide */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-2">
            <div className="text-xs font-bold text-neutral-200 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-[#ff0033]" />
              Antigravity の更新をスマホへ配信する手順（GitHub Releases）
            </div>
            <ol className="text-[11px] text-neutral-400 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                GitHub にリポジトリを作成し、上の入力欄へ <code className="text-neutral-200">ユーザー名/リポジトリ名</code> を保存します。
              </li>
              <li>
                Antigravity で更新＆APKビルド後、GitHub の「Releases → Draft a new release」で新しいタグ（例: <code className="text-neutral-200">v1.2.0</code>）を作成し、生成された <code className="text-neutral-200">.apk</code> を添付して公開します。
              </li>
              <li>
                スマホ版アプリでこの画面の「確認」を押すと、自動で最新APKをダウンロードして上書き更新できます。
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
