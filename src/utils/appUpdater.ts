import { APP_VERSION_CODE, APP_VERSION_NAME, DEFAULT_GITHUB_REPO } from '../config/appVersion';

export interface AppVersionInfo {
  versionCode: number;
  versionName: string;
  isNativeAndroid: boolean;
}

export interface UpdateCheckResult {
  hasUpdate: boolean;
  latestVersionName: string;
  latestVersionCode: number;
  apkUrl: string;
  releaseNotes: string;
  publishedAt?: string;
  htmlUrl?: string;
  sourceType: 'github' | 'manifest';
  error?: string;
}

export interface UpdateProgressEvent {
  percent: number;
  status: 'idle' | 'downloading' | 'installing' | 'error';
  message: string;
}

const STORAGE_SOURCE_KEY = 'resona_update_source';
const STORAGE_TOKEN_KEY = 'resona_update_github_token';
const STORAGE_AUTO_CHECK_KEY = 'resona_auto_check_update';

export function getSavedUpdateSource(): string {
  if (typeof window === 'undefined') return DEFAULT_GITHUB_REPO;
  try {
    const saved = localStorage.getItem(STORAGE_SOURCE_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {}
  return DEFAULT_GITHUB_REPO;
}

export function saveUpdateSource(source: string): void {
  try {
    localStorage.setItem(STORAGE_SOURCE_KEY, source.trim());
  } catch {}
}

export function getSavedGithubToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(STORAGE_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function saveGithubToken(token: string): void {
  try {
    const trimmed = token.trim();
    if (trimmed) {
      localStorage.setItem(STORAGE_TOKEN_KEY, trimmed);
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
    }
  } catch {}
}

export function getAutoCheckUpdate(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem(STORAGE_AUTO_CHECK_KEY);
    if (saved === '0') return false;
  } catch {}
  return true;
}

export function setAutoCheckUpdate(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_AUTO_CHECK_KEY, enabled ? '1' : '0');
  } catch {}
}

export function getInstalledAppVersion(): AppVersionInfo {
  const native = typeof window !== 'undefined' ? (window as any).ResonaNative : null;
  if (native && typeof native.getAppVersionInfo === 'function') {
    try {
      const raw = native.getAppVersionInfo();
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (parsed && typeof parsed.versionName === 'string') {
        return {
          versionCode: Number(parsed.versionCode) || APP_VERSION_CODE,
          versionName: parsed.versionName || APP_VERSION_NAME,
          isNativeAndroid: true,
        };
      }
    } catch {}
  }

  return {
    versionCode: APP_VERSION_CODE,
    versionName: APP_VERSION_NAME,
    isNativeAndroid: Boolean(native && typeof native.isNative === 'function' && native.isNative()),
  };
}

function parseSemver(v: string): [number, number, number] {
  const cleaned = String(v || '')
    .trim()
    .replace(/^v/i, '')
    .split(/[-+]/)[0];
  const parts = cleaned.split('.').map((n) => parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

export function isNewerVersion(
  remoteVersionName: string,
  remoteVersionCode: number | undefined,
  localVersionName: string,
  localVersionCode: number
): boolean {
  if (remoteVersionCode && remoteVersionCode > localVersionCode) {
    return true;
  }
  const [rMaj, rMin, rPat] = parseSemver(remoteVersionName);
  const [lMaj, lMin, lPat] = parseSemver(localVersionName);
  if (rMaj !== lMaj) return rMaj > lMaj;
  if (rMin !== lMin) return rMin > lMin;
  return rPat > lPat;
}

export function normalizeUpdateSource(input: string): {
  type: 'github' | 'manifest';
  fetchUrl: string;
  displayLabel: string;
} | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;

  if (/^https?:\/\/.+\.json(\?.*)?$/i.test(trimmed)) {
    return {
      type: 'manifest',
      fetchUrl: trimmed,
      displayLabel: trimmed,
    };
  }

  const ghUrlMatch = trimmed.match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (ghUrlMatch) {
    const owner = ghUrlMatch[1];
    const repo = ghUrlMatch[2].replace(/\.git$/i, '');
    return {
      type: 'github',
      fetchUrl: `https://api.github.com/repos/${owner}/${repo}/releases/latest`,
      displayLabel: `${owner}/${repo}`,
    };
  }

  const shortMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (shortMatch) {
    const owner = shortMatch[1];
    const repo = shortMatch[2];
    return {
      type: 'github',
      fetchUrl: `https://api.github.com/repos/${owner}/${repo}/releases/latest`,
      displayLabel: `${owner}/${repo}`,
    };
  }

  return null;
}

async function fetchJsonCrossPlatform(url: string, authToken?: string): Promise<any> {
  const token = (authToken || '').trim();
  const native = typeof window !== 'undefined' ? (window as any).ResonaNative : null;
  if (native && typeof native.checkAppUpdateWithToken === 'function') {
    const raw = native.checkAppUpdateWithToken(url, token);
    const parsed = JSON.parse(raw || '{}');
    if (parsed && parsed.__error) {
      const err: any = new Error(parsed.__error);
      err.status = parsed.__status;
      throw err;
    }
    return parsed;
  }
  if (native && typeof native.checkAppUpdate === 'function') {
    const raw = native.checkAppUpdate(url);
    const parsed = JSON.parse(raw || '{}');
    if (parsed && parsed.__error) {
      throw new Error(parsed.__error);
    }
    return parsed;
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json, application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    headers['X-GitHub-Api-Version'] = '2022-11-28';
  }
  const res = await fetch(url, { headers, cache: 'no-store' });
  if (!res.ok) {
    const err: any = new Error(`HTTP ${res.status} (${res.statusText || '取得エラー'})`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function checkForAppUpdate(sourceInput: string, tokenInput?: string): Promise<UpdateCheckResult> {
  const normalized = normalizeUpdateSource(sourceInput);
  const local = getInstalledAppVersion();
  const token = (tokenInput !== undefined ? tokenInput : getSavedGithubToken()).trim();

  if (!normalized) {
    return {
      hasUpdate: false,
      latestVersionName: local.versionName,
      latestVersionCode: local.versionCode,
      apkUrl: '',
      releaseNotes: '',
      sourceType: 'github',
      error: 'GitHubリポジトリ（例: username/Resona-Music）または version.json のURLを入力してください。',
    };
  }

  try {
    const data = await fetchJsonCrossPlatform(normalized.fetchUrl, token);

    if (normalized.type === 'github') {
      const tagName = String(data?.tag_name || data?.name || '').trim();
      const assets = Array.isArray(data?.assets) ? data.assets : [];
      const apkAsset = assets.find((a: any) => typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.apk'));
      // For private GitHub repos, downloading via API asset URL (`asset.url`) with Bearer token + octet-stream is required.
      const apkUrl = token && apkAsset?.url
        ? String(apkAsset.url)
        : String(apkAsset?.browser_download_url || '');
      const releaseNotes = String(data?.body || '');

      if (!tagName) {
        throw new Error('GitHub Releases に公開済みリリースが見つかりませんでした。');
      }

      const [maj, min, pat] = parseSemver(tagName);
      const inferredCode = maj * 100 + min * 10 + pat;
      const hasUpdate = isNewerVersion(tagName, inferredCode, local.versionName, local.versionCode);

      return {
        hasUpdate,
        latestVersionName: tagName.replace(/^v/i, ''),
        latestVersionCode: inferredCode,
        apkUrl,
        releaseNotes,
        publishedAt: data?.published_at,
        htmlUrl: data?.html_url,
        sourceType: 'github',
        error: hasUpdate && !apkUrl ? '最新リリースに .apk ファイルが添付されていません。' : undefined,
      };
    }

    const latestVersionName = String(data?.versionName || data?.version || '').trim();
    const latestVersionCode = Number(data?.versionCode) || 0;
    const apkUrl = String(data?.apkUrl || data?.downloadUrl || '').trim();
    const releaseNotes = String(data?.releaseNotes || data?.notes || '');

    if (!latestVersionName && !latestVersionCode) {
      throw new Error('version.json に versionName または versionCode が含まれていません。');
    }

    const hasUpdate = isNewerVersion(
      latestVersionName || `${latestVersionCode}`,
      latestVersionCode || undefined,
      local.versionName,
      local.versionCode
    );

    return {
      hasUpdate,
      latestVersionName: latestVersionName || `${latestVersionCode}`,
      latestVersionCode,
      apkUrl,
      releaseNotes,
      publishedAt: data?.updatedAt,
      sourceType: 'manifest',
      error: hasUpdate && !apkUrl ? 'version.json に apkUrl が設定されていません。' : undefined,
    };
  } catch (err: any) {
    let msg = err?.message || 'アップデート情報の取得に失敗しました。';
    if (normalized.type === 'github' && (err?.status === 404 || msg.includes('HTTP 404'))) {
      msg = token
        ? 'リポジトリまたは公開済みリリースが見つかりません（トークンの Contents: Read-only 権限とリリース有無を確認してください）。'
        : 'リポジトリが見つかりません。非公開（Private）リポジトリの場合は、下の「GitHubアクセストークン」を入力してください。';
    } else if (normalized.type === 'github' && (err?.status === 401 || msg.includes('HTTP 401'))) {
      msg = 'GitHubアクセストークンが無効または期限切れです。正しいトークンを入力してください。';
    }
    return {
      hasUpdate: false,
      latestVersionName: local.versionName,
      latestVersionCode: local.versionCode,
      apkUrl: '',
      releaseNotes: '',
      sourceType: normalized.type,
      error: msg,
    };
  }
}

export function canInstallNativePackages(): boolean {
  const native = typeof window !== 'undefined' ? (window as any).ResonaNative : null;
  if (native && typeof native.canInstallPackages === 'function') {
    try {
      return Boolean(native.canInstallPackages());
    } catch {
      return true;
    }
  }
  return true;
}

export function openNativeInstallPermissionSettings(): void {
  const native = typeof window !== 'undefined' ? (window as any).ResonaNative : null;
  if (native && typeof native.openInstallPermissionSettings === 'function') {
    native.openInstallPermissionSettings();
  }
}

export async function startAppUpdateInstall(
  apkUrl: string,
  versionName: string,
  tokenInput?: string
): Promise<{ started: boolean; needsPermission?: boolean; error?: string }> {
  const token = (tokenInput !== undefined ? tokenInput : getSavedGithubToken()).trim();
  const native = typeof window !== 'undefined' ? (window as any).ResonaNative : null;
  if (native && typeof native.downloadAndInstallUpdateWithToken === 'function') {
    if (!canInstallNativePackages()) {
      return { started: false, needsPermission: true };
    }
    native.downloadAndInstallUpdateWithToken(apkUrl, versionName, token);
    return { started: true };
  }
  if (native && typeof native.downloadAndInstallUpdate === 'function') {
    if (!canInstallNativePackages()) {
      return { started: false, needsPermission: true };
    }
    native.downloadAndInstallUpdate(apkUrl, versionName);
    return { started: true };
  }

  // Web fallback: support authenticated Private GitHub Release asset download via Blob
  if (token && apkUrl.includes('api.github.com')) {
    try {
      const res = await fetch(apkUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/octet-stream',
          'X-GitHub-Api-Version': '2022-11-28',
        },
      });
      if (!res.ok) {
        return { started: false, error: `APKのダウンロードに失敗しました (HTTP ${res.status})` };
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `Resona-Music-v${versionName}.apk`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      return { started: true };
    } catch (err: any) {
      return { started: false, error: err?.message || 'ダウンロードに失敗しました' };
    }
  }

  const a = document.createElement('a');
  a.href = apkUrl;
  a.download = `Resona-Music-v${versionName}.apk`;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return { started: true };
}
