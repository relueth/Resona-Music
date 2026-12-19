import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFile, exec } from 'child_process';
import { Readable } from 'stream';
import fs from 'fs';
import { searchNovelsServer, fetchNovelWorkServer, fetchNovelChapterServer } from './server/novelApi';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory stream URL cache (TTL: 2 hours)
interface CachedAudioStream {
  url: string;
  expiresAt: number;
}
const streamUrlCache = new Map<string, CachedAudioStream>();

// Helper to resolve direct audio stream URL via yt-dlp
function getAudioStreamUrl(videoId: string): Promise<string | null> {
  const cached = streamUrlCache.get(videoId);
  if (cached && Date.now() < cached.expiresAt) {
    return Promise.resolve(cached.url);
  }

  return new Promise((resolve) => {
    const binPath = path.resolve(__dirname, 'bin/yt-dlp');
    if (!fs.existsSync(binPath)) {
      console.warn('bin/yt-dlp not found at:', binPath);
      return resolve(null);
    }

    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    execFile(
      binPath,
      ['-g', '-f', 'ba/b', '--no-warnings', '--no-check-certificates', videoUrl],
      { timeout: 12000 },
      (err, stdout) => {
        if (err || !stdout) {
          return resolve(null);
        }
        const lines = stdout.trim().split('\n').filter(Boolean);
        const streamUrl = lines[0]?.trim();
        if (streamUrl && streamUrl.startsWith('http')) {
          streamUrlCache.set(videoId, {
            url: streamUrl,
            expiresAt: Date.now() + 2 * 60 * 60 * 1000, // 2 hours
          });
          resolve(streamUrl);
        } else {
          resolve(null);
        }
      }
    );
  });
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // YouTube Real-Time Search API
  app.get('/api/youtube/search', async (req, res) => {
    const query = ((req.query.q as string) || '').trim();
    if (!query) {
      return res.json({ results: [] });
    }

    const liveOnly = String(req.query.live || '') === '1' || String(req.query.live || '') === 'true';
    const sortBy = String(req.query.sort || '').toLowerCase();

    try {
      const ytBody: any = {
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20240101.00.00',
            hl: 'ja',
            gl: 'JP',
          },
        },
        query,
      };
      if (liveOnly) {
        // YouTube search filter parameter for currently live streams
        ytBody.params = 'EgJAAQ==';
      } else if (sortBy === 'date') {
        // YouTube search sort parameter for upload date (newest first)
        ytBody.params = 'CAI=';
      }

      const response = await fetch('https://www.youtube.com/youtubei/v1/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
        body: JSON.stringify(ytBody),
      });

      if (!response.ok) {
        throw new Error(`YouTube API returned status ${response.status}`);
      }

      const data = await response.json();
      const sections =
        data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];

      const results: any[] = [];
      for (const section of sections) {
        const items = section.itemSectionRenderer?.contents || [];
        for (const item of items) {
          const vr = item.videoRenderer;
          if (vr && vr.videoId) {
            const title =
              vr.title?.runs?.map((r: any) => r.text).join('') ||
              vr.title?.simpleText ||
              'Unknown Track';
            const artist =
              vr.ownerText?.runs?.map((r: any) => r.text).join('') ||
              vr.longBylineText?.runs?.map((r: any) => r.text).join('') ||
              'YouTube Artist';

            const rawDurationText = vr.lengthText?.simpleText || '';
            const viewCountText =
              vr.viewCountText?.simpleText ||
              vr.viewCountText?.runs?.map((r: any) => r.text).join('') ||
              '';
            const hasLiveBadge =
              Array.isArray(vr.badges) &&
              vr.badges.some(
                (b: any) =>
                  b?.metadataBadgeRenderer?.style === 'BADGE_STYLE_TYPE_LIVE_NOW' ||
                  /^(LIVE|ライブ)$/i.test(String(b?.metadataBadgeRenderer?.label || '').trim())
              );
            const hasLiveOverlay =
              Array.isArray(vr.thumbnailOverlays) &&
              vr.thumbnailOverlays.some(
                (o: any) => o?.thumbnailOverlayTimeStatusRenderer?.style === 'LIVE'
              );
            const isLive =
              liveOnly ||
              hasLiveBadge ||
              hasLiveOverlay ||
              (!rawDurationText && /(視聴中|watching)/i.test(viewCountText));

            const durationText = isLive ? 'LIVE' : rawDurationText;
            let durationSeconds = isLive ? 0 : 210;
            if (!isLive && rawDurationText) {
              const parts = rawDurationText.split(':').map(Number);
              if (parts.length === 2) {
                durationSeconds = parts[0] * 60 + parts[1];
              } else if (parts.length === 3) {
                durationSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
              }
            }

            const thumbnails = vr.thumbnail?.thumbnails || [];
            const thumbnail =
              thumbnails[thumbnails.length - 1]?.url ||
              `https://img.youtube.com/vi/${vr.videoId}/hqdefault.jpg`;

            const publishedTimeText = vr.publishedTimeText?.simpleText || '';
            const isLiveArchive =
              !isLive &&
              (/配信済み|Streamed/i.test(publishedTimeText) ||
                (durationSeconds >= 1200 &&
                  /(ライブ|live|歌枠|生放送|配信|アーカイブ|ツアー|concert|tour|stream)/i.test(title)));

            results.push({
              id: `yt-${vr.videoId}`,
              youtubeId: vr.videoId,
              title,
              artist,
              album: isLive ? 'YouTube Live' : isLiveArchive ? 'YouTube Live Archive' : 'YouTube Stream',
              duration: durationSeconds,
              durationText,
              thumbnail,
              genre: isLive || isLiveArchive ? 'YouTube Live' : 'YouTube Music',
              moodTags: ['chill', 'focus', 'motivate'],
              energy: 'mid',
              audioBitrate: isLive
                ? 'YouTube Live Stream'
                : isLiveArchive
                  ? 'YouTube Live Archive'
                  : '256kbps (Direct Master)',
              viewCountText,
              publishedTimeText,
              isLive,
              isLiveArchive,
            });
          }
        }
      }

      return res.json({ results });
    } catch (error) {
      console.error('Error fetching YouTube search:', error);
      return res.status(500).json({ error: 'Failed to search YouTube', results: [] });
    }
  });

  // YouTube Autocomplete Suggestions API
  app.get('/api/youtube/suggest', async (req, res) => {
    const query = ((req.query.q as string) || '').trim();
    if (!query) {
      return res.json({ suggestions: [] });
    }

    try {
      const resp = await fetch(
        `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(query)}`
      );
      if (resp.ok) {
        const data = await resp.json();
        const suggestions = Array.isArray(data[1]) ? data[1] : [];
        return res.json({ suggestions });
      }
      return res.json({ suggestions: [] });
    } catch (error) {
      return res.json({ suggestions: [] });
    }
  });

  // Web Novel (Narou / Kakuyomu) Audiobook APIs
  app.get('/api/novel/search', async (req, res) => {
    try {
      const q = ((req.query.q as string) || '').trim();
      const source = ((req.query.source as string) || 'all') as
        | 'all'
        | 'narou'
        | 'kakuyomu'
        | 'alphapolis'
        | 'estar';
      const results = await searchNovelsServer(q, source);
      return res.json({ results });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Novel search failed', results: [] });
    }
  });

  app.get('/api/novel/work', async (req, res) => {
    try {
      const url = ((req.query.url as string) || '').trim();
      const page = Number(req.query.page || '1') || 1;
      if (!url) return res.status(400).json({ error: 'Missing url' });
      const work = await fetchNovelWorkServer(url, page);
      return res.json({ work });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Failed to load novel' });
    }
  });

  app.get('/api/novel/chapter', async (req, res) => {
    try {
      const url = ((req.query.url as string) || '').trim();
      if (!url) return res.status(400).json({ error: 'Missing url' });
      const chapter = await fetchNovelChapterServer(url);
      return res.json({ chapter });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Failed to load chapter' });
    }
  });

  // Check if Native Background Audio Stream is available
  app.get('/api/youtube/audio-info', async (req, res) => {
    const videoId = ((req.query.v as string) || '').trim();
    if (!videoId) {
      return res.status(400).json({ available: false, error: 'Missing videoId' });
    }

    try {
      const url = await getAudioStreamUrl(videoId);
      return res.json({
        available: Boolean(url),
        streamUrl: url ? `/api/youtube/stream?v=${encodeURIComponent(videoId)}` : null,
      });
    } catch (err) {
      return res.json({ available: false });
    }
  });

  // Direct Audio Stream Proxy for Native HTML5 Audio Background Playback
  app.get('/api/youtube/stream', async (req, res) => {
    const videoId = ((req.query.v as string) || '').trim();
    if (!videoId) {
      return res.status(400).send('Missing videoId parameter');
    }

    try {
      const streamUrl = await getAudioStreamUrl(videoId);
      if (!streamUrl) {
        return res.status(404).send('Audio stream not extractable for this video ID');
      }

      const headers: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      };
      if (req.headers.range) {
        headers['Range'] = req.headers.range;
      }

      const streamResponse = await fetch(streamUrl, {
        headers,
      });

      if (!streamResponse.ok && streamResponse.status !== 206) {
        return res.status(streamResponse.status).send('Upstream streaming error');
      }

      // Propagate critical streaming headers
      res.status(streamResponse.status);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Type', streamResponse.headers.get('content-type') || 'audio/webm');

      const contentRange = streamResponse.headers.get('content-range');
      if (contentRange) {
        res.setHeader('Content-Range', contentRange);
      }

      const contentLength = streamResponse.headers.get('content-length');
      if (contentLength) {
        res.setHeader('Content-Length', contentLength);
      }

      if (streamResponse.body) {
        Readable.fromWeb(streamResponse.body as any).pipe(res);
      } else {
        res.end();
      }
    } catch (err) {
      console.error('Audio streaming proxy error:', err);
      if (!res.headersSent) {
        res.status(500).send('Streaming error');
      }
    }
  });

  // Direct Android APK Download Endpoint
  app.get('/api/android/download-apk', (_req, res) => {
    const apkPath = path.resolve(__dirname, 'public/downloads/Resona-Music-v1.0.apk');
    if (!fs.existsSync(apkPath)) {
      return res.status(404).send('APK file not found');
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="Resona-Music-v1.0.apk"');
    res.setHeader('Content-Length', fs.statSync(apkPath).size.toString());
    fs.createReadStream(apkPath).pipe(res);
  });

  // Download entire Android Kotlin project as a tar.gz bundle
  app.get('/api/android/download-bundle', (_req, res) => {
    try {
      const archiveCmd = 'tar -czf - android/ .github/ README.md';
      res.setHeader('Content-Type', 'application/gzip');
      res.setHeader('Content-Disposition', 'attachment; filename="resona-android-project.tar.gz"');

      const tarProc = exec(archiveCmd, { cwd: __dirname });
      tarProc.stdout?.pipe(res);
      tarProc.stderr?.on('data', (err) => console.warn('Tar stderr:', err));
    } catch (e) {
      console.error('Archive error:', e);
      res.status(500).send('Failed to create archive bundle');
    }
  });

  // Environment mode handling
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Resona YouTube Music Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
