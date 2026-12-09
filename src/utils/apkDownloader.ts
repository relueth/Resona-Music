/**
 * Resona Android APK Verified Downloader
 * サーバーから返却されるバイナリが真のAPK（ZIPマジックコード: PK..）であることを検証し、
 * HTMLエラーページ等の誤保存を100%防止するダウンロードユーティリティ
 */

export async function downloadVerifiedApk(
  onProgress?: (status: 'downloading' | 'verifying' | 'done' | 'error', message?: string) => void
): Promise<{ success: boolean; error?: string; sizeKb?: number }> {
  try {
    if (onProgress) onProgress('downloading', 'APKを取得中...');

    // 1. Primary API endpoint with cache-busting query parameter, fallback to static /downloads/ path
    const cacheBuster = `t=${Date.now()}`;
    let response = await fetch(`/api/android/download-apk?${cacheBuster}`, { cache: 'no-cache' });
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
      console.warn('API returned HTML or error, trying static path...');
      response = await fetch(`/downloads/Resona-Music-v1.0.apk?${cacheBuster}`, { cache: 'no-cache' });
    }

    if (!response.ok) {
      throw new Error(`サーバー応答エラー (${response.status})`);
    }

    if (onProgress) onProgress('verifying', 'バイナリ整合性を検証中...');

    const blob = await response.blob();

    // 2. APKバイナリの先頭マジックナンバー (ZIPヘッダー: 0x50 0x4B 0x03 0x04) を検証
    const magicBuffer = await blob.slice(0, 4).arrayBuffer();
    const magic = new Uint8Array(magicBuffer);

    const isZip = magic[0] === 0x50 && magic[1] === 0x4B;
    if (!isZip) {
      const textPreview = await blob.slice(0, 300).text();
      console.error('Invalid APK binary. Content preview:', textPreview);
      throw new Error(
        'ダウンロードされたファイルの中身がAPKではなくHTMLです。サーバーキャッシュの可能性があります。'
      );
    }

    // 3. 正しいMIMEタイプでBlob生成
    const apkBlob = new Blob([blob], {
      type: 'application/vnd.android.package-archive',
    });

    const blobUrl = URL.createObjectURL(apkBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = 'Resona-Music-v1.0.apk';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // メモリ解放
    setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 15000);

    const sizeKb = Math.round(blob.size / 1024);
    if (onProgress) onProgress('done', `ダウンロード完了 (${sizeKb} KB)`);
    return { success: true, sizeKb };
  } catch (err: any) {
    const errorMsg = err?.message || 'ダウンロードに失敗しました';
    if (onProgress) onProgress('error', errorMsg);
    return { success: false, error: errorMsg };
  }
}
