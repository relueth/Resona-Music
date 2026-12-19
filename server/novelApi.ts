const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const COVER_GRADIENTS = [
  'from-rose-700 via-red-900 to-neutral-950',
  'from-indigo-600 via-slate-900 to-neutral-950',
  'from-amber-600 via-orange-950 to-neutral-950',
  'from-emerald-600 via-teal-950 to-neutral-950',
  'from-purple-600 via-fuchsia-950 to-neutral-950',
  'from-sky-600 via-blue-950 to-neutral-950',
];

function pickCoverGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return COVER_GRADIENTS[hash % COVER_GRADIENTS.length];
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&ldquo;/gi, '“')
    .replace(/&rdquo;/gi, '”')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function stripTagsAndRuby(html: string): string {
  const withoutRuby = html
    .replace(/<rp>[\s\S]*?<\/rp>/gi, '')
    .replace(/<rt>[\s\S]*?<\/rt>/gi, '');
  return decodeHtmlEntities(withoutRuby.replace(/<[^>]+>/g, '')).trim();
}

function extractParagraphsFromBodyHtml(bodyHtml: string): string[] {
  const withoutRuby = bodyHtml
    .replace(/<rp>[\s\S]*?<\/rp>/gi, '')
    .replace(/<rt>[\s\S]*?<\/rt>/gi, '');

  const pMatches = [...withoutRuby.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)];
  const rawLines: string[] = [];

  if (pMatches.length > 0) {
    for (const m of pMatches) {
      const inner = m[1].replace(/<br\s*\/?>/gi, '\n');
      for (const part of inner.split('\n')) {
        const clean = decodeHtmlEntities(part.replace(/<[^>]+>/g, '')).replace(/\u3000+/g, ' ').trim();
        if (clean.length > 0) rawLines.push(clean);
      }
    }
  } else {
    const normalized = withoutRuby
      .replace(/<\/div>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n');
    for (const part of normalized.split('\n')) {
      const clean = decodeHtmlEntities(part.replace(/<[^>]+>/g, '')).replace(/\u3000+/g, ' ').trim();
      if (clean.length > 0) rawLines.push(clean);
    }
  }

  return rawLines;
}

function extractPlainParagraphs(rawText: string): string[] {
  if (!rawText) return [];
  const cleaned = rawText
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/<rp>[\s\S]*?<\/rp>/gi, '')
    .replace(/<rt>[\s\S]*?<\/rt>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  const lines: string[] = [];
  for (const part of decodeHtmlEntities(cleaned).split(/\r?\n/)) {
    const line = part.replace(/\u3000+/g, ' ').trim();
    if (line.length > 0) lines.push(line);
  }
  return lines;
}

function parseNuxtDevalueData(html: string): any {
  const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return null;
  const arr = JSON.parse(m[1]);
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const memo = new Map<number, any>();
  const resolveIdx = (idx: number): any => {
    if (memo.has(idx)) return memo.get(idx);
    const raw = arr[idx];
    if (Array.isArray(raw)) {
      if (
        raw.length === 2 &&
        typeof raw[0] === 'string' &&
        (raw[0].startsWith('Model') ||
          raw[0] === 'ShallowReactive' ||
          raw[0] === 'Reactive' ||
          raw[0] === 'Ref' ||
          raw[0] === 'EmptyRef') &&
        typeof raw[1] === 'number'
      ) {
        const val = resolveIdx(raw[1]);
        memo.set(idx, val);
        return val;
      }
      const out: any[] = [];
      memo.set(idx, out);
      for (const item of raw) {
        out.push(typeof item === 'number' ? resolveIdx(item) : item);
      }
      return out;
    }
    if (raw && typeof raw === 'object') {
      const out: Record<string, any> = {};
      memo.set(idx, out);
      for (const [k, v] of Object.entries(raw)) {
        out[k] = typeof v === 'number' ? resolveIdx(v) : v;
      }
      return out;
    }
    memo.set(idx, raw);
    return raw;
  };
  const root = resolveIdx(0);
  return root?.data || null;
}

export async function searchNovelsServer(
  query: string,
  source: 'all' | 'narou' | 'kakuyomu' | 'alphapolis' | 'estar' = 'all'
) {
  const q = (query || '').trim();
  const results: any[] = [];

  const tasks: Promise<void>[] = [];

  if (source === 'all' || source === 'narou') {
    tasks.push(
      (async () => {
        try {
          const url = q
            ? `https://api.syosetu.com/novelapi/api/?out=json&lim=12&order=hyoka&word=${encodeURIComponent(q)}`
            : `https://api.syosetu.com/novelapi/api/?out=json&lim=12&order=daily`;
          const res = await fetch(url, {
            headers: { 'User-Agent': BROWSER_UA },
            signal: AbortSignal.timeout(7000),
          });
          if (!res.ok) return;
          const data: any = await res.json();
          if (!Array.isArray(data)) return;
          for (const item of data) {
            if (!item || !item.ncode) continue;
            const ncode = String(item.ncode).toLowerCase();
            results.push({
              id: `narou-${ncode}`,
              source: 'narou',
              workId: ncode,
              title: String(item.title || ''),
              author: String(item.writer || '作者不明'),
              synopsis: String(item.story || ''),
              url: `https://ncode.syosetu.com/${ncode}/`,
              coverGradient: pickCoverGradient(`narou-${ncode}`),
              totalChapters: Number(item.general_all_no) || 1,
              chapters: [],
            });
          }
        } catch (err) {
          console.warn('Narou search error:', err);
        }
      })()
    );
  }

  if (source === 'all' || source === 'kakuyomu') {
    tasks.push(
      (async () => {
        try {
          const url = q
            ? `https://kakuyomu.jp/search?q=${encodeURIComponent(q)}`
            : `https://kakuyomu.jp/rankings/all/daily`;
          const res = await fetch(url, {
            headers: { 'User-Agent': BROWSER_UA },
            signal: AbortSignal.timeout(7000),
          });
          if (!res.ok) return;
          const html = await res.text();
          const marker = html.indexOf('__NEXT_DATA__');
          if (marker === -1) return;
          const start = html.indexOf('>', marker) + 1;
          const end = html.indexOf('</script>', start);
          if (start <= 0 || end <= start) return;
          const nextJson = JSON.parse(html.slice(start, end));
          const apollo = nextJson?.props?.pageProps?.__APOLLO_STATE__ || {};
          let added = 0;
          for (const key of Object.keys(apollo)) {
            if (!key.startsWith('Work:')) continue;
            const w = apollo[key];
            if (!w || !w.id || !w.title) continue;
            const authorRef = w.author?.__ref;
            const authorObj = authorRef ? apollo[authorRef] : null;
            const authorName = authorObj?.activityName || authorObj?.name || 'カクヨム作家';
            results.push({
              id: `kakuyomu-${w.id}`,
              source: 'kakuyomu',
              workId: String(w.id),
              title: String(w.title),
              author: String(authorName),
              synopsis: String(w.introduction || w.catchphrase || ''),
              url: `https://kakuyomu.jp/works/${w.id}`,
              coverGradient: pickCoverGradient(`kakuyomu-${w.id}`),
              totalChapters: Number(w.publicEpisodeCount) || 1,
              chapters: [],
            });
            added++;
            if (added >= 12) break;
          }
        } catch (err) {
          console.warn('Kakuyomu search error:', err);
        }
      })()
    );
  }

  if (source === 'alphapolis') {
    tasks.push(
      (async () => {
        try {
          const url = q
            ? `https://www.alphapolis.co.jp/novel/index?word=${encodeURIComponent(q)}`
            : `https://www.alphapolis.co.jp/novel/ranking/annual`;
          const res = await fetch(url, {
            headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'ja' },
            signal: AbortSignal.timeout(8000),
          });
          if (!res.ok) return;
          const html = await res.text();
          const seen = new Set<string>();
          // Split by content card blocks to cleanly extract title/author/abstract per card
          const cards = html.split(/class="c-content__main"/i).slice(1);
          for (const card of cards) {
            const linkM = card.match(/href="(?:https:\/\/www\.alphapolis\.co\.jp)?(\/novel\/(\d+)\/(\d+))"/i);
            if (!linkM) continue;
            const workKey = `${linkM[2]}/${linkM[3]}`;
            if (seen.has(workKey)) continue;
            seen.add(workKey);

            const titleM =
              card.match(/<h2[^>]*class="[^"]*c-content__title[^"]*"[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i) ||
              card.match(/<img[^>]*alt="([^"]+)"/i);
            const authorM =
              card.match(/\/author\/detail\/\d+[^>]*>([\s\S]*?)<\/a>/i) ||
              card.match(/class="[^"]*author[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
            const abstractM = card.match(/class="[^"]*c-content__abstract[^"]*"[^>]*>([\s\S]*?)<\/div>/i);

            const title = titleM ? stripTagsAndRuby(titleM[1]) : `アルファポリス作品 (${linkM[3]})`;
            const author = authorM ? stripTagsAndRuby(authorM[1]) : 'アルファポリス作家';
            const synopsis = abstractM ? stripTagsAndRuby(abstractM[1]) : '';
            if (!title) continue;

            results.push({
              id: `alphapolis-${linkM[2]}-${linkM[3]}`,
              source: 'alphapolis',
              workId: workKey,
              title,
              author: author || 'アルファポリス作家',
              synopsis,
              url: `https://www.alphapolis.co.jp/novel/${workKey}`,
              coverGradient: pickCoverGradient(`alphapolis-${workKey}`),
              totalChapters: 1,
              chapters: [],
            });
            if (results.length >= 16) break;
          }
        } catch (err) {
          console.warn('AlphaPolis search error:', err);
        }
      })()
    );
  }

  if (source === 'estar') {
    tasks.push(
      (async () => {
        try {
          const url = q
            ? `https://estar.jp/novels?keyword=${encodeURIComponent(q)}`
            : `https://estar.jp/novels/ranking`;
          const res = await fetch(url, {
            headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'ja' },
            signal: AbortSignal.timeout(8000),
          });
          if (!res.ok) return;
          const html = await res.text();
          const data = parseNuxtDevalueData(html);
          if (!data) return;
          const nodes =
            data?.novels?.novels?.nodes ||
            data?.novels_ranking?.novels?.nodes ||
            [];
          const seen = new Set<string>();
          for (const n of nodes) {
            const workId = String(n?.workId || '');
            const title = String(n?.title || '').trim();
            if (!workId || !title || seen.has(workId)) continue;
            seen.add(workId);
            const author = String(n?.user?.nickname || 'エブリスタ作家');
            const synopsis = String(n?.description || n?.catchphrase || '').trim();
            const totalChapters = Number(n?.episodeCount) || Math.max(1, Math.ceil((Number(n?.publishedPageCount) || 1) / 10));
            results.push({
              id: `estar-${workId}`,
              source: 'estar',
              workId,
              title,
              author,
              synopsis,
              url: `https://estar.jp/novels/${workId}`,
              coverGradient: pickCoverGradient(`estar-${workId}`),
              totalChapters,
              chapters: [],
            });
            if (results.length >= 16) break;
          }
        } catch (err) {
          console.warn('Everystar search error:', err);
        }
      })()
    );
  }

  await Promise.all(tasks);
  return results;
}

export async function fetchNovelWorkServer(targetUrl: string, page = 1) {
  const cleanUrl = (targetUrl || '').trim();

  // Check if Narou URL or ncode
  const narouMatch = cleanUrl.match(/ncode\.syosetu\.com\/(n[a-z0-9]+)/i) || cleanUrl.match(/^(n[a-z0-9]{4,})$/i);
  if (narouMatch) {
    const ncode = narouMatch[1].toLowerCase();
    const tocUrl = `https://ncode.syosetu.com/${ncode}/?p=${Math.max(1, page)}`;
    const [tocRes, metaRes] = await Promise.all([
      fetch(tocUrl, { headers: { 'User-Agent': BROWSER_UA }, signal: AbortSignal.timeout(8000) }),
      fetch(`https://api.syosetu.com/novelapi/api/?out=json&ncode=${encodeURIComponent(ncode)}`, {
        headers: { 'User-Agent': BROWSER_UA },
        signal: AbortSignal.timeout(5000),
      }).catch(() => null),
    ]);

    if (!tocRes.ok) {
      throw new Error(`Narou fetch failed: ${tocRes.status}`);
    }
    const html = await tocRes.text();

    let apiMeta: any = null;
    if (metaRes && metaRes.ok) {
      try {
        const arr: any = await metaRes.json();
        if (Array.isArray(arr) && arr[1]?.ncode) apiMeta = arr[1];
      } catch {}
    }

    const titleMatch = html.match(/<h1[^>]*class="[^"]*p-novel__title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i);
    const authorMatch = html.match(/class="p-novel__author"[^>]*>([\s\S]*?)<\/div>/i);
    const synopsisMatch = html.match(/<div[^>]*id="novel_ex"[^>]*>([\s\S]*?)<\/div>/i);

    const title = apiMeta?.title || (titleMatch ? stripTagsAndRuby(titleMatch[1]) : ncode);
    const rawAuthor = apiMeta?.writer || (authorMatch ? stripTagsAndRuby(authorMatch[1]).replace(/^作者[：:]\s*/, '') : '作者不明');
    const synopsis = apiMeta?.story || (synopsisMatch ? stripTagsAndRuby(synopsisMatch[1]) : '');

    // Extract episodes on current TOC page
    const chapters: any[] = [];
    const seenEp = new Set<string>();
    const epRegex = new RegExp(`<a[^>]*href="(\\/${ncode}\\/(\\d+)\\/?)"[^>]*>([\\s\\S]*?)<\\/a>`, 'gi');
    let m: RegExpExecArray | null;
    while ((m = epRegex.exec(html)) !== null) {
      const epNum = m[2];
      if (seenEp.has(epNum)) continue;
      seenEp.add(epNum);
      const epTitle = stripTagsAndRuby(m[3]) || `第${epNum}話`;
      chapters.push({
        index: Number(epNum) - 1,
        numberLabel: `第${epNum}話`,
        title: epTitle,
        url: `https://ncode.syosetu.com/${ncode}/${epNum}/`,
      });
    }

    // Handle short stories (短編) that have direct text on main page without sub-episodes
    const totalChapters = Number(apiMeta?.general_all_no) || Math.max(1, chapters.length);
    if (chapters.length === 0) {
      chapters.push({
        index: 0,
        numberLabel: '短編',
        title: title,
        url: `https://ncode.syosetu.com/${ncode}/`,
      });
    }

    const totalPages = Math.max(1, Math.ceil(totalChapters / 100));

    return {
      id: `narou-${ncode}`,
      source: 'narou',
      workId: ncode,
      title,
      author: rawAuthor,
      synopsis,
      url: `https://ncode.syosetu.com/${ncode}/`,
      coverGradient: pickCoverGradient(`narou-${ncode}`),
      totalChapters,
      totalPages,
      currentPage: page,
      chapters,
    };
  }

  // Check if Kakuyomu URL
  const kakuMatch = cleanUrl.match(/kakuyomu\.jp\/works\/(\d+)/i);
  if (kakuMatch) {
    const workId = kakuMatch[1];
    const workUrl = `https://kakuyomu.jp/works/${workId}`;
    const res = await fetch(workUrl, {
      headers: { 'User-Agent': BROWSER_UA },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error(`Kakuyomu fetch failed: ${res.status}`);
    }
    const html = await res.text();
    const marker = html.indexOf('__NEXT_DATA__');
    if (marker === -1) {
      throw new Error('Could not parse Kakuyomu work metadata');
    }
    const start = html.indexOf('>', marker) + 1;
    const end = html.indexOf('</script>', start);
    const nextJson = JSON.parse(html.slice(start, end));
    const apollo = nextJson?.props?.pageProps?.__APOLLO_STATE__ || {};

    const workObj = apollo[`Work:${workId}`] || {};
    const authorRef = workObj.author?.__ref;
    const authorObj = authorRef ? apollo[authorRef] : null;
    const authorName = authorObj?.activityName || authorObj?.name || 'カクヨム作家';

    const chapters: any[] = [];
    const seenEp = new Set<string>();

    // Collect episodes in TOC order if TableOfContentsChapter exists, else iterate Episode:* keys
    const tocRefs: string[] = [];
    for (const key of Object.keys(apollo)) {
      if (key.startsWith('TableOfContentsChapter:')) {
        const ch = apollo[key];
        if (Array.isArray(ch?.episodeUnions)) {
          for (const ref of ch.episodeUnions) {
            if (ref?.__ref) tocRefs.push(ref.__ref);
          }
        }
      }
    }

    const orderedEpKeys =
      tocRefs.length > 0 ? tocRefs : Object.keys(apollo).filter((k) => k.startsWith('Episode:'));

    orderedEpKeys.forEach((k) => {
      const ep = apollo[k];
      if (!ep || !ep.id || seenEp.has(ep.id)) return;
      seenEp.add(ep.id);
      const idx = chapters.length;
      chapters.push({
        index: idx,
        numberLabel: `第${idx + 1}話`,
        title: String(ep.title || `第${idx + 1}話`),
        url: `https://kakuyomu.jp/works/${workId}/episodes/${ep.id}`,
        publishedAt: ep.publishedAt ? String(ep.publishedAt).slice(0, 10) : undefined,
      });
    });

    return {
      id: `kakuyomu-${workId}`,
      source: 'kakuyomu',
      workId,
      title: String(workObj.title || `カクヨム作品 (${workId})`),
      author: String(authorName),
      synopsis: String(workObj.introduction || workObj.catchphrase || ''),
      url: workUrl,
      coverGradient: pickCoverGradient(`kakuyomu-${workId}`),
      totalChapters: Number(workObj.publicEpisodeCount) || chapters.length,
      totalPages: 1,
      currentPage: 1,
      chapters,
    };
  }

  // Check if AlphaPolis URL
  const alphaMatch = cleanUrl.match(/alphapolis\.co\.jp\/novel\/(\d+)\/(\d+)/i);
  if (alphaMatch) {
    const authorId = alphaMatch[1];
    const novelId = alphaMatch[2];
    const workKey = `${authorId}/${novelId}`;
    const workUrl = `https://www.alphapolis.co.jp/novel/${workKey}`;
    const res = await fetch(workUrl, {
      headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'ja' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error(`AlphaPolis fetch failed: ${res.status}`);
    }
    const html = await res.text();
    const coverDataMatch = html.match(/<script[^>]*id="app-cover-data"[^>]*>([\s\S]*?)<\/script>/i);
    if (!coverDataMatch) {
      throw new Error('アルファポリスの作品データを読み込めませんでした');
    }
    const coverData = JSON.parse(coverDataMatch[1]);
    const content = coverData?.content || {};
    const title = String(content.title || `アルファポリス作品 (${novelId})`).trim();

    const authorHtmlM = html.match(/class="[^"]*p-content-info__author[^"]*"[^>]*>([\s\S]*?)<\/a>/i);
    const author =
      String(content?.user?.name || '').trim() ||
      (authorHtmlM ? stripTagsAndRuby(authorHtmlM[1]) : 'アルファポリス作家');

    const abstractM = html.match(/<div[^>]*class="[^"]*p-content-info__abstract[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const synopsis = abstractM ? stripTagsAndRuby(abstractM[1]) : '';

    const chapters: any[] = [];
    const seenEp = new Set<string>();
    const groups = Array.isArray(coverData?.chapterEpisodes) ? coverData.chapterEpisodes : [];
    for (const grp of groups) {
      if (grp?.isRental) continue;
      const eps = Array.isArray(grp?.episodes) ? grp.episodes : [];
      for (const ep of eps) {
        if (!ep || ep.isPublic === false || !ep.url) continue;
        const epUrl = ep.url.startsWith('http') ? ep.url : `https://www.alphapolis.co.jp${ep.url}`;
        if (seenEp.has(epUrl)) continue;
        seenEp.add(epUrl);
        const idx = chapters.length;
        chapters.push({
          index: idx,
          numberLabel: `第${idx + 1}話`,
          title: String(ep.mainTitle || ep.title || `第${idx + 1}話`).trim(),
          url: epUrl,
        });
      }
    }

    if (chapters.length === 0) {
      throw new Error('無料公開されているエピソードが見つかりませんでした（レンタル専用作品の可能性があります）');
    }

    return {
      id: `alphapolis-${authorId}-${novelId}`,
      source: 'alphapolis',
      workId: workKey,
      title,
      author,
      synopsis,
      url: workUrl,
      coverGradient: pickCoverGradient(`alphapolis-${workKey}`),
      totalChapters: chapters.length,
      totalPages: 1,
      currentPage: 1,
      chapters,
    };
  }

  // Check if Everystar URL
  const estarMatch = cleanUrl.match(/estar\.jp\/novels\/(\d+)/i);
  if (estarMatch) {
    const workId = estarMatch[1];
    const workUrl = `https://estar.jp/novels/${workId}`;
    const [workRes, epRes] = await Promise.all([
      fetch(workUrl, {
        headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'ja' },
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`${workUrl}/episodes`, {
        headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'ja' },
        signal: AbortSignal.timeout(8000),
      }).catch(() => null),
    ]);
    if (!workRes.ok) {
      throw new Error(`Everystar fetch failed: ${workRes.status}`);
    }
    const workHtml = await workRes.text();
    const workData = parseNuxtDevalueData(workHtml);
    const workNovel = workData?.[`novel_${workId}`]?.novel || {};
    const title = String(workNovel.title || `エブリスタ作品 (${workId})`).trim();
    const author = String(workNovel?.user?.nickname || 'エブリスタ作家').trim();
    const synopsis = String(workNovel.description || workNovel.catchphrase || '').trim();
    const totalPageCount = Number(workNovel.publishedPageCount) || 1;

    let epNodes: any[] = [];
    if (epRes && epRes.ok) {
      try {
        const epHtml = await epRes.text();
        const epData = parseNuxtDevalueData(epHtml);
        epNodes = epData?.[`novel_episode_${workId}`]?.novel?.episodes?.nodes || [];
      } catch {}
    }
    if (epNodes.length === 0) {
      epNodes = workNovel?.episodes?.nodes || [];
    }

    const chapters: any[] = [];
    if (epNodes.length > 0) {
      for (const ep of epNodes) {
        if (!ep || ep.payRequired) continue;
        const pageNo = Number(ep.pageNo) || 1;
        const epNo = Number(ep.episodeNo) || chapters.length + 1;
        const idx = chapters.length;
        chapters.push({
          index: idx,
          numberLabel: `第${idx + 1}話`,
          title: String(ep.title || `第${idx + 1}話`).trim(),
          url: `https://estar.jp/novels/${workId}/viewer?page=${pageNo}&ep=${epNo}`,
        });
      }
    }

    if (chapters.length === 0) {
      // Fallback for page-only novels without episode divisions (10 pages per chapter)
      const step = 10;
      for (let p = 1; p <= Math.min(totalPageCount, 500); p += step) {
        const endP = Math.min(totalPageCount, p + step - 1);
        const idx = chapters.length;
        chapters.push({
          index: idx,
          numberLabel: `P.${p}-${endP}`,
          title: `${p}〜${endP}ページ`,
          url: `https://estar.jp/novels/${workId}/viewer?page=${p}`,
        });
      }
    }

    return {
      id: `estar-${workId}`,
      source: 'estar',
      workId,
      title,
      author,
      synopsis,
      url: workUrl,
      coverGradient: pickCoverGradient(`estar-${workId}`),
      totalChapters: chapters.length,
      totalPages: 1,
      currentPage: 1,
      chapters,
    };
  }

  throw new Error('対応していないURLです（なろう・カクヨム・アルファポリス・エブリスタのURLを入力してください）');
}

export async function fetchNovelChapterServer(chapterUrl: string) {
  const cleanUrl = (chapterUrl || '').trim();
  const res = await fetch(cleanUrl, {
    headers: { 'User-Agent': BROWSER_UA },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Chapter fetch failed: ${res.status}`);
  }
  const html = await res.text();

  // Narou episode
  const narouMatch = cleanUrl.match(/ncode\.syosetu\.com\/(n[a-z0-9]+)(?:\/(\d+))?/i);
  if (narouMatch) {
    const ncode = narouMatch[1].toLowerCase();
    const epNum = narouMatch[2] ? Number(narouMatch[2]) : 1;

    const titleMatch =
      html.match(/<h1[^>]*class="[^"]*p-novel__title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i) ||
      html.match(/<p[^>]*class="[^"]*novel_subtitle[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
    const title = titleMatch ? stripTagsAndRuby(titleMatch[1]) : `第${epNum}話`;

    // Match main novel body div (new p-novel__text without preface/afterword, or fallback to novel_honbun)
    let bodyHtml = '';
    const textBlocks = [...html.matchAll(/<div[^>]*class="([^"]*js-novel-text[^"]*)"[^>]*>([\s\S]*?)<\/div>/gi)];
    if (textBlocks.length > 0) {
      const mainBlocks = textBlocks.filter(
        (b) => !b[1].includes('--preface') && !b[1].includes('--afterword')
      );
      bodyHtml = (mainBlocks.length > 0 ? mainBlocks : textBlocks).map((b) => b[2]).join('\n');
    } else {
      const legacyHonbun = html.match(/<div[^>]*id="novel_honbun"[^>]*>([\s\S]*?)<\/div>/i);
      if (legacyHonbun) bodyHtml = legacyHonbun[1];
    }

    const paragraphs = extractParagraphsFromBodyHtml(bodyHtml);

    return {
      workId: ncode,
      source: 'narou',
      chapterIdx: epNum - 1,
      title,
      paragraphs,
      url: cleanUrl,
    };
  }

  // Kakuyomu episode
  const kakuMatch = cleanUrl.match(/kakuyomu\.jp\/works\/(\d+)\/episodes\/(\d+)/i);
  if (kakuMatch) {
    const workId = kakuMatch[1];
    const epTitleMatch = html.match(/<p[^>]*class="[^"]*widget-episodeTitle[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
    const epBodyMatch = html.match(/<div[^>]*class="[^"]*widget-episodeBody[^"]*"[^>]*>([\s\S]*?)<\/div>/i);

    const title = epTitleMatch ? stripTagsAndRuby(epTitleMatch[1]) : 'エピソード';
    const paragraphs = epBodyMatch ? extractParagraphsFromBodyHtml(epBodyMatch[1]) : [];

    return {
      workId,
      source: 'kakuyomu',
      chapterIdx: 0,
      title,
      paragraphs,
      url: cleanUrl,
    };
  }

  // AlphaPolis episode
  const alphaEpMatch = cleanUrl.match(/alphapolis\.co\.jp\/novel\/(\d+)\/(\d+)\/episode\/(\d+)/i);
  if (alphaEpMatch) {
    const workKey = `${alphaEpMatch[1]}/${alphaEpMatch[2]}`;
    const titleM =
      html.match(/<h2[^>]*class="[^"]*episode-title[^"]*"[^>]*>([\s\S]*?)<\/h2>/i) ||
      html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const title = titleM ? stripTagsAndRuby(titleM[1]) : 'エピソード';

    // Extract AJAX body token + Laravel XSRF-TOKEN cookie from initial GET response
    const tokM = html.match(/['"]episode['"]\s*:\s*(\d+)\s*,\s*['"]token['"]\s*:\s*['"]([a-f0-9]+)['"]/i);
    let bodyHtml = '';
    if (tokM) {
      const setCookies: string[] =
        typeof (res.headers as any).getSetCookie === 'function'
          ? (res.headers as any).getSetCookie()
          : (res.headers.get('set-cookie') || '').split(/,(?=[^;]+=[^;]+)/);
      const cookiePairs: string[] = [];
      let xsrfToken = '';
      for (const sc of setCookies) {
        const pair = sc.split(';')[0]?.trim();
        if (!pair) continue;
        cookiePairs.push(pair);
        if (pair.startsWith('XSRF-TOKEN=')) {
          try {
            xsrfToken = decodeURIComponent(pair.slice('XSRF-TOKEN='.length));
          } catch {
            xsrfToken = pair.slice('XSRF-TOKEN='.length);
          }
        }
      }
      const postHeaders: Record<string, string> = {
        'User-Agent': BROWSER_UA,
        'Accept-Language': 'ja',
        Referer: cleanUrl,
        Origin: 'https://www.alphapolis.co.jp',
        'X-Requested-With': 'XMLHttpRequest',
        'Content-Type': 'application/x-www-form-urlencoded',
      };
      if (cookiePairs.length > 0) postHeaders.Cookie = cookiePairs.join('; ');
      if (xsrfToken) postHeaders['X-XSRF-TOKEN'] = xsrfToken;

      const bodyRes = await fetch('https://www.alphapolis.co.jp/novel/episode_body', {
        method: 'POST',
        headers: postHeaders,
        body: new URLSearchParams({ episode: tokM[1], token: tokM[2] }).toString(),
        signal: AbortSignal.timeout(8000),
      });
      if (bodyRes.ok) {
        bodyHtml = await bodyRes.text();
      }
    }
    if (!bodyHtml) {
      const inlineM = html.match(/<div[^>]*id="novelBody"[^>]*>([\s\S]*?)<\/div>/i);
      if (inlineM) bodyHtml = inlineM[1];
    }

    const paragraphs = extractParagraphsFromBodyHtml(bodyHtml);
    return {
      workId: workKey,
      source: 'alphapolis',
      chapterIdx: 0,
      title,
      paragraphs,
      url: cleanUrl,
    };
  }

  // Everystar viewer episode / pages
  const estarViewerMatch = cleanUrl.match(/estar\.jp\/novels\/(\d+)\/viewer/i);
  if (estarViewerMatch) {
    const workId = estarViewerMatch[1];
    const parsed = new URL(cleanUrl);
    const startPage = Math.max(1, Number(parsed.searchParams.get('page')) || 1);
    const targetEp = parsed.searchParams.get('ep') ? Number(parsed.searchParams.get('ep')) : null;

    const collectPages = (pageHtml: string) => {
      const d = parseNuxtDevalueData(pageHtml);
      return (d?.novel_viewer?.novel?.pages?.nodes || []) as any[];
    };

    const collected: any[] = [];
    const seenPageNo = new Set<number>();
    let title = `ページ ${startPage}`;
    let curHtml = html;
    let curStart = startPage;

    for (let windowIdx = 0; windowIdx < 3; windowIdx++) {
      if (windowIdx > 0) {
        const nextRes = await fetch(`https://estar.jp/novels/${workId}/viewer?page=${curStart}`, {
          headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'ja' },
          signal: AbortSignal.timeout(8000),
        });
        if (!nextRes.ok) break;
        curHtml = await nextRes.text();
      }
      const nodes = collectPages(curHtml);
      if (nodes.length === 0) break;

      let reachedEndOfEp = false;
      let maxPageInWindow = curStart;
      for (const p of nodes) {
        const pNo = Number(p?.pageNo) || 0;
        if (pNo > maxPageInWindow) maxPageInWindow = pNo;
        if (pNo < startPage || seenPageNo.has(pNo)) continue;
        if (targetEp !== null) {
          const pEp = Number(p?.episodeNo) || 0;
          if (pEp > targetEp) {
            reachedEndOfEp = true;
            break;
          }
          if (pEp !== targetEp) continue;
        } else if (collected.length >= 10) {
          reachedEndOfEp = true;
          break;
        }
        seenPageNo.add(pNo);
        if (p?.title && title === `ページ ${startPage}`) {
          title = String(p.title).trim();
        }
        collected.push(p);
      }

      if (reachedEndOfEp || targetEp === null || maxPageInWindow <= curStart) break;
      curStart = maxPageInWindow + 1;
    }

    const paragraphs: string[] = [];
    for (const p of collected) {
      const raw = String(p?.body || p?.bodyParsed || '');
      for (const line of extractPlainParagraphs(raw)) {
        paragraphs.push(line);
      }
    }

    return {
      workId,
      source: 'estar',
      chapterIdx: 0,
      title,
      paragraphs,
      url: cleanUrl,
    };
  }

  throw new Error('対応していないエピソードURLです');
}
