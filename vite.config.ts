import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, Plugin} from 'vite';
import { searchNovelsServer, fetchNovelWorkServer, fetchNovelChapterServer } from './server/novelApi';

function youtubeApiPlugin(): Plugin {
  const handleApiRequest = async (req: any, res: any, next: () => void) => {
    const urlStr = req.url || '';
    if (urlStr.startsWith('/api/youtube/search')) {
      try {
        const parsedUrl = new URL(urlStr, 'http://localhost');
        const query = (parsedUrl.searchParams.get('q') || '').trim();
        const liveOnly = parsedUrl.searchParams.get('live') === '1' || parsedUrl.searchParams.get('live') === 'true';
        const sortBy = (parsedUrl.searchParams.get('sort') || '').toLowerCase();
        if (!query) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ results: [] }));
          return;
        }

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
          ytBody.params = 'EgJAAQ==';
        } else if (sortBy === 'date') {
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

        const data: any = await response.json();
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

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ results }));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Search failed', results: [] }));
      }
      return;
    }

    if (urlStr.startsWith('/api/youtube/suggest')) {
      try {
        const parsedUrl = new URL(urlStr, 'http://localhost');
        const query = (parsedUrl.searchParams.get('q') || '').trim();
        if (!query) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ suggestions: [] }));
          return;
        }
        const resp = await fetch(
          `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(query)}`
        );
        const data: any = resp.ok ? await resp.json() : [];
        const suggestions = Array.isArray(data[1]) ? data[1] : [];
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ suggestions }));
      } catch {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ suggestions: [] }));
      }
      return;
    }

    if (urlStr.startsWith('/api/novel/search')) {
      try {
        const parsedUrl = new URL(urlStr, 'http://localhost');
        const q = (parsedUrl.searchParams.get('q') || '').trim();
        const source = (parsedUrl.searchParams.get('source') || 'all') as
          | 'all'
          | 'narou'
          | 'kakuyomu'
          | 'alphapolis'
          | 'estar';
        const results = await searchNovelsServer(q, source);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ results }));
      } catch (err: any) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: err?.message || 'Novel search failed', results: [] }));
      }
      return;
    }

    if (urlStr.startsWith('/api/novel/work')) {
      try {
        const parsedUrl = new URL(urlStr, 'http://localhost');
        const url = (parsedUrl.searchParams.get('url') || '').trim();
        const page = Number(parsedUrl.searchParams.get('page') || '1') || 1;
        const work = await fetchNovelWorkServer(url, page);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ work }));
      } catch (err: any) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: err?.message || 'Novel load failed' }));
      }
      return;
    }

    if (urlStr.startsWith('/api/novel/chapter')) {
      try {
        const parsedUrl = new URL(urlStr, 'http://localhost');
        const url = (parsedUrl.searchParams.get('url') || '').trim();
        const chapter = await fetchNovelChapterServer(url);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ chapter }));
      } catch (err: any) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: err?.message || 'Chapter load failed' }));
      }
      return;
    }

    next();
  };

  return {
    name: 'youtube-api-plugin',
    configureServer(server) {
      server.middlewares.use(handleApiRequest);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleApiRequest);
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react(), tailwindcss(), youtubeApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
