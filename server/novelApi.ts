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

export async function searchNovelsServer(query: string, source: 'all' | 'narou' | 'kakuyomu' = 'all') {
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

  throw new Error('対応していないURLです（小説家になろう または カクヨムのURLを入力してください）');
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

  throw new Error('対応していないエピソードURLです');
}
