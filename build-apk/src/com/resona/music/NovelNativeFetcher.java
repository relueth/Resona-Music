package com.resona.music;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

public class NovelNativeFetcher {
    private static final String USER_AGENT =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

    private static final String[] COVER_GRADIENTS = new String[] {
        "from-rose-700 via-red-900 to-neutral-950",
        "from-indigo-600 via-slate-900 to-neutral-950",
        "from-amber-600 via-orange-950 to-neutral-950",
        "from-emerald-600 via-teal-950 to-neutral-950",
        "from-purple-600 via-fuchsia-950 to-neutral-950",
        "from-sky-600 via-blue-950 to-neutral-950"
    };

    private static String pickGradient(String seed) {
        int h = seed != null ? Math.abs(seed.hashCode()) : 0;
        return COVER_GRADIENTS[h % COVER_GRADIENTS.length];
    }

    private static String httpGet(String urlStr) throws Exception {
        return httpGetWithCookies(urlStr, null);
    }

    private static String httpGetWithCookies(String urlStr, List<String> outCookies) throws Exception {
        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestProperty("User-Agent", USER_AGENT);
        conn.setRequestProperty("Accept-Language", "ja,en-US;q=0.9");
        conn.setConnectTimeout(8000);
        conn.setReadTimeout(8000);
        conn.setInstanceFollowRedirects(true);
        if (outCookies != null) {
            Map<String, List<String>> hdrs = conn.getHeaderFields();
            if (hdrs != null) {
                for (Map.Entry<String, List<String>> e : hdrs.entrySet()) {
                    if (e.getKey() != null && "set-cookie".equalsIgnoreCase(e.getKey()) && e.getValue() != null) {
                        outCookies.addAll(e.getValue());
                    }
                }
            }
        }
        BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"));
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) {
            sb.append(line).append('\n');
        }
        reader.close();
        conn.disconnect();
        return sb.toString();
    }

    private static String httpPostForm(String urlStr, String formBody, String cookieHeader, String xsrfToken, String referer) throws Exception {
        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");
        conn.setDoOutput(true);
        conn.setRequestProperty("User-Agent", USER_AGENT);
        conn.setRequestProperty("Accept-Language", "ja,en-US;q=0.9");
        conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
        conn.setRequestProperty("X-Requested-With", "XMLHttpRequest");
        conn.setRequestProperty("Origin", "https://www.alphapolis.co.jp");
        if (referer != null && !referer.isEmpty()) conn.setRequestProperty("Referer", referer);
        if (cookieHeader != null && !cookieHeader.isEmpty()) conn.setRequestProperty("Cookie", cookieHeader);
        if (xsrfToken != null && !xsrfToken.isEmpty()) conn.setRequestProperty("X-XSRF-TOKEN", xsrfToken);
        conn.setConnectTimeout(8000);
        conn.setReadTimeout(8000);
        byte[] bytes = formBody.getBytes("UTF-8");
        OutputStream os = conn.getOutputStream();
        os.write(bytes);
        os.flush();
        os.close();
        BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"));
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) {
            sb.append(line).append('\n');
        }
        reader.close();
        conn.disconnect();
        return sb.toString();
    }

    private static JSONArray extractPlainParagraphs(String rawText) {
        JSONArray arr = new JSONArray();
        if (rawText == null || rawText.isEmpty()) return arr;
        String cleaned = rawText
            .replaceAll("!\\[[^\\]]*\\]\\([^)]+\\)", "")
            .replaceAll("(?is)<rp>.*?</rp>", "")
            .replaceAll("(?is)<rt>.*?</rt>", "")
            .replaceAll("(?i)<br\\s*/?>", "\n")
            .replaceAll("(?s)<[^>]+>", "");
        cleaned = decodeEntities(cleaned);
        for (String part : cleaned.split("\\r?\\n")) {
            String line = part.replace('\u3000', ' ').trim();
            if (!line.isEmpty()) {
                arr.put(line);
            }
        }
        return arr;
    }

    private static Object resolveNuxtIdx(JSONArray arr, int idx, Map<Integer, Object> memo) {
        if (memo.containsKey(idx)) return memo.get(idx);
        if (idx < 0 || idx >= arr.length()) return null;
        Object raw = arr.opt(idx);
        if (raw instanceof JSONArray) {
            JSONArray rArr = (JSONArray) raw;
            if (rArr.length() == 2 && rArr.opt(0) instanceof String && rArr.opt(1) instanceof Integer) {
                String tag = rArr.optString(0, "");
                if (tag.startsWith("Model")
                    || "ShallowReactive".equals(tag)
                    || "Reactive".equals(tag)
                    || "Ref".equals(tag)
                    || "EmptyRef".equals(tag)) {
                    Object val = resolveNuxtIdx(arr, rArr.optInt(1), memo);
                    memo.put(idx, val);
                    return val;
                }
            }
            JSONArray out = new JSONArray();
            memo.put(idx, out);
            for (int i = 0; i < rArr.length(); i++) {
                Object item = rArr.opt(i);
                if (item instanceof Integer) {
                    out.put(resolveNuxtIdx(arr, ((Integer) item).intValue(), memo));
                } else {
                    out.put(item);
                }
            }
            return out;
        }
        if (raw instanceof JSONObject) {
            JSONObject rObj = (JSONObject) raw;
            JSONObject out = new JSONObject();
            memo.put(idx, out);
            Iterator<String> it = rObj.keys();
            while (it.hasNext()) {
                String k = it.next();
                Object v = rObj.opt(k);
                try {
                    if (v instanceof Integer) {
                        out.put(k, resolveNuxtIdx(arr, ((Integer) v).intValue(), memo));
                    } else {
                        out.put(k, v);
                    }
                } catch (Exception ignored) {}
            }
            return out;
        }
        memo.put(idx, raw);
        return raw;
    }

    private static JSONObject parseNuxtDevalueData(String html) {
        try {
            Matcher m = Pattern.compile("(?is)<script[^>]*id=\"__NUXT_DATA__\"[^>]*>(.*?)</script>").matcher(html);
            if (!m.find()) return null;
            JSONArray arr = new JSONArray(m.group(1));
            if (arr.length() == 0) return null;
            Object root = resolveNuxtIdx(arr, 0, new HashMap<Integer, Object>());
            if (root instanceof JSONObject) {
                return ((JSONObject) root).optJSONObject("data");
            }
        } catch (Exception ignored) {}
        return null;
    }

    private static String stripTagsAndRuby(String html) {
        if (html == null) return "";
        String noRuby = html
            .replaceAll("(?is)<rp>.*?</rp>", "")
            .replaceAll("(?is)<rt>.*?</rt>", "");
        String plain = noRuby.replaceAll("(?s)<[^>]+>", "");
        return decodeEntities(plain).trim();
    }

    private static String decodeEntities(String s) {
        if (s == null) return "";
        return s
            .replace("&nbsp;", " ")
            .replace("&amp;", "&")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace("&quot;", "\"")
            .replace("&#39;", "'")
            .replace("&ldquo;", "“")
            .replace("&rdquo;", "”")
            .replace("&hellip;", "…");
    }

    private static JSONArray extractParagraphs(String bodyHtml) {
        JSONArray arr = new JSONArray();
        if (bodyHtml == null || bodyHtml.isEmpty()) return arr;
        String noRuby = bodyHtml
            .replaceAll("(?is)<rp>.*?</rp>", "")
            .replaceAll("(?is)<rt>.*?</rt>", "");

        Matcher pm = Pattern.compile("(?is)<p[^>]*>(.*?)</p>").matcher(noRuby);
        boolean foundP = false;
        while (pm.find()) {
            foundP = true;
            String inner = pm.group(1).replaceAll("(?i)<br\\s*/?>", "\n");
            String[] parts = inner.split("\n");
            for (String p : parts) {
                String clean = decodeEntities(p.replaceAll("(?s)<[^>]+>", "")).replace('\u3000', ' ').trim();
                if (!clean.isEmpty()) {
                    arr.put(clean);
                }
            }
        }
        if (!foundP) {
            String normalized = noRuby
                .replaceAll("(?i)</div>", "\n")
                .replaceAll("(?i)<br\\s*/?>", "\n");
            for (String p : normalized.split("\n")) {
                String clean = decodeEntities(p.replaceAll("(?s)<[^>]+>", "")).replace('\u3000', ' ').trim();
                if (!clean.isEmpty()) {
                    arr.put(clean);
                }
            }
        }
        return arr;
    }

    public static String search(String query, String source) {
        JSONArray results = new JSONArray();
        String q = query != null ? query.trim() : "";
        String src = source != null ? source.trim() : "all";

        if ("all".equals(src) || "narou".equals(src)) {
            try {
                String apiUrl = q.isEmpty()
                    ? "https://api.syosetu.com/novelapi/api/?out=json&lim=12&order=daily"
                    : "https://api.syosetu.com/novelapi/api/?out=json&lim=12&order=hyoka&word=" + URLEncoder.encode(q, "UTF-8");
                String raw = httpGet(apiUrl);
                JSONArray arr = new JSONArray(raw);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject item = arr.optJSONObject(i);
                    if (item == null || !item.has("ncode")) continue;
                    String ncode = item.optString("ncode", "").toLowerCase();
                    if (ncode.isEmpty()) continue;
                    JSONObject obj = new JSONObject();
                    obj.put("id", "narou-" + ncode);
                    obj.put("source", "narou");
                    obj.put("workId", ncode);
                    obj.put("title", item.optString("title", ncode));
                    obj.put("author", item.optString("writer", "作者不明"));
                    obj.put("synopsis", item.optString("story", ""));
                    obj.put("url", "https://ncode.syosetu.com/" + ncode + "/");
                    obj.put("coverGradient", pickGradient("narou-" + ncode));
                    obj.put("totalChapters", Math.max(1, item.optInt("general_all_no", 1)));
                    obj.put("chapters", new JSONArray());
                    results.put(obj);
                }
            } catch (Exception e) {}
        }

        if ("all".equals(src) || "kakuyomu".equals(src)) {
            try {
                String url = q.isEmpty()
                    ? "https://kakuyomu.jp/rankings/all/daily"
                    : "https://kakuyomu.jp/search?q=" + URLEncoder.encode(q, "UTF-8");
                String html = httpGet(url);
                int marker = html.indexOf("__NEXT_DATA__");
                if (marker != -1) {
                    int start = html.indexOf('>', marker) + 1;
                    int end = html.indexOf("</script>", start);
                    if (start > 0 && end > start) {
                        JSONObject nextJson = new JSONObject(html.substring(start, end));
                        JSONObject apollo = nextJson
                            .optJSONObject("props")
                            .optJSONObject("pageProps")
                            .optJSONObject("__APOLLO_STATE__");
                        if (apollo != null) {
                            Iterator<String> keys = apollo.keys();
                            int count = 0;
                            while (keys.hasNext() && count < 12) {
                                String k = keys.next();
                                if (!k.startsWith("Work:")) continue;
                                JSONObject w = apollo.optJSONObject(k);
                                if (w == null) continue;
                                String id = w.optString("id", "");
                                String title = w.optString("title", "");
                                if (id.isEmpty() || title.isEmpty()) continue;

                                String authorName = "カクヨム作家";
                                JSONObject authRef = w.optJSONObject("author");
                                if (authRef != null) {
                                    JSONObject authObj = apollo.optJSONObject(authRef.optString("__ref", ""));
                                    if (authObj != null) {
                                        authorName = authObj.optString("activityName", authObj.optString("name", authorName));
                                    }
                                }

                                JSONObject obj = new JSONObject();
                                obj.put("id", "kakuyomu-" + id);
                                obj.put("source", "kakuyomu");
                                obj.put("workId", id);
                                obj.put("title", title);
                                obj.put("author", authorName);
                                obj.put("synopsis", w.optString("introduction", w.optString("catchphrase", "")));
                                obj.put("url", "https://kakuyomu.jp/works/" + id);
                                obj.put("coverGradient", pickGradient("kakuyomu-" + id));
                                obj.put("totalChapters", Math.max(1, w.optInt("publicEpisodeCount", 1)));
                                obj.put("chapters", new JSONArray());
                                results.put(obj);
                                count++;
                            }
                        }
                    }
                }
            } catch (Exception e) {}
        }

        if ("alphapolis".equals(src)) {
            try {
                String url = q.isEmpty()
                    ? "https://www.alphapolis.co.jp/novel/ranking/annual"
                    : "https://www.alphapolis.co.jp/novel/index?word=" + URLEncoder.encode(q, "UTF-8");
                String html = httpGet(url);
                Set<String> seen = new HashSet<String>();
                String[] cards = html.split("class=\"c-content__main\"");
                for (int i = 1; i < cards.length && results.length() < 16; i++) {
                    String card = cards[i];
                    Matcher lm = Pattern.compile("href=\"(?:https://www\\.alphapolis\\.co\\.jp)?(/novel/(\\d+)/(\\d+))\"", Pattern.CASE_INSENSITIVE).matcher(card);
                    if (!lm.find()) continue;
                    String authorId = lm.group(2);
                    String novelId = lm.group(3);
                    String workKey = authorId + "/" + novelId;
                    if (seen.contains(workKey)) continue;
                    seen.add(workKey);

                    String title = "";
                    Matcher tm = Pattern.compile("(?is)<h2[^>]*class=\"[^\"]*c-content__title[^\"]*\"[^>]*>.*?<a[^>]*>(.*?)</a>").matcher(card);
                    if (tm.find()) {
                        title = stripTagsAndRuby(tm.group(1));
                    } else {
                        Matcher im = Pattern.compile("(?i)<img[^>]*alt=\"([^\"]+)\"").matcher(card);
                        if (im.find()) title = stripTagsAndRuby(im.group(1));
                    }
                    if (title.isEmpty()) continue;

                    String author = "アルファポリス作家";
                    Matcher am = Pattern.compile("(?is)/author/detail/\\d+[^>]*>(.*?)</a>").matcher(card);
                    if (am.find()) {
                        String a = stripTagsAndRuby(am.group(1));
                        if (!a.isEmpty()) author = a;
                    }

                    String synopsis = "";
                    Matcher sm = Pattern.compile("(?is)class=\"[^\"]*c-content__abstract[^\"]*\"[^>]*>(.*?)</div>").matcher(card);
                    if (sm.find()) synopsis = stripTagsAndRuby(sm.group(1));

                    JSONObject obj = new JSONObject();
                    obj.put("id", "alphapolis-" + authorId + "-" + novelId);
                    obj.put("source", "alphapolis");
                    obj.put("workId", workKey);
                    obj.put("title", title);
                    obj.put("author", author);
                    obj.put("synopsis", synopsis);
                    obj.put("url", "https://www.alphapolis.co.jp/novel/" + workKey);
                    obj.put("coverGradient", pickGradient("alphapolis-" + workKey));
                    obj.put("totalChapters", 1);
                    obj.put("chapters", new JSONArray());
                    results.put(obj);
                }
            } catch (Exception e) {}
        }

        if ("estar".equals(src)) {
            try {
                String url = q.isEmpty()
                    ? "https://estar.jp/novels/ranking"
                    : "https://estar.jp/novels?keyword=" + URLEncoder.encode(q, "UTF-8");
                String html = httpGet(url);
                JSONObject data = parseNuxtDevalueData(html);
                if (data != null) {
                    JSONArray nodes = null;
                    JSONObject sec = data.optJSONObject("novels");
                    if (sec != null && sec.optJSONObject("novels") != null) {
                        nodes = sec.optJSONObject("novels").optJSONArray("nodes");
                    }
                    if (nodes == null) {
                        JSONObject rsec = data.optJSONObject("novels_ranking");
                        if (rsec != null && rsec.optJSONObject("novels") != null) {
                            nodes = rsec.optJSONObject("novels").optJSONArray("nodes");
                        }
                    }
                    if (nodes != null) {
                        Set<String> seen = new HashSet<String>();
                        for (int i = 0; i < nodes.length() && results.length() < 16; i++) {
                            JSONObject n = nodes.optJSONObject(i);
                            if (n == null) continue;
                            String workId = n.optString("workId", "");
                            String title = n.optString("title", "").trim();
                            if (workId.isEmpty() || title.isEmpty() || seen.contains(workId)) continue;
                            seen.add(workId);
                            String author = "エブリスタ作家";
                            JSONObject uObj = n.optJSONObject("user");
                            if (uObj != null && !uObj.optString("nickname", "").isEmpty()) {
                                author = uObj.optString("nickname");
                            }
                            String synopsis = n.optString("description", n.optString("catchphrase", "")).trim();
                            int epCount = n.optInt("episodeCount", 0);
                            int pageCount = n.optInt("publishedPageCount", 1);
                            int totalChapters = epCount > 0 ? epCount : Math.max(1, (int) Math.ceil(pageCount / 10.0));

                            JSONObject obj = new JSONObject();
                            obj.put("id", "estar-" + workId);
                            obj.put("source", "estar");
                            obj.put("workId", workId);
                            obj.put("title", title);
                            obj.put("author", author);
                            obj.put("synopsis", synopsis);
                            obj.put("url", "https://estar.jp/novels/" + workId);
                            obj.put("coverGradient", pickGradient("estar-" + workId));
                            obj.put("totalChapters", totalChapters);
                            obj.put("chapters", new JSONArray());
                            results.put(obj);
                        }
                    }
                }
            } catch (Exception e) {}
        }

        JSONObject resp = new JSONObject();
        try {
            resp.put("results", results);
        } catch (Exception e) {}
        return resp.toString();
    }

    public static String fetchWork(String targetUrl, int page) {
        try {
            String clean = targetUrl != null ? targetUrl.trim() : "";
            Matcher narouM = Pattern.compile("ncode\\.syosetu\\.com/(n[a-z0-9]+)", Pattern.CASE_INSENSITIVE).matcher(clean);
            if (!narouM.find()) {
                narouM = Pattern.compile("^(n[a-z0-9]{4,})$", Pattern.CASE_INSENSITIVE).matcher(clean);
            } else {
                narouM.reset();
            }

            if (narouM.find()) {
                String ncode = narouM.group(1).toLowerCase();
                String html = httpGet("https://ncode.syosetu.com/" + ncode + "/?p=" + Math.max(1, page));
                JSONObject apiMeta = null;
                try {
                    String apiRaw = httpGet("https://api.syosetu.com/novelapi/api/?out=json&ncode=" + URLEncoder.encode(ncode, "UTF-8"));
                    JSONArray arr = new JSONArray(apiRaw);
                    if (arr.length() > 1) apiMeta = arr.optJSONObject(1);
                } catch (Exception e) {}

                String title = ncode;
                Matcher tm = Pattern.compile("(?is)<h1[^>]*class=\"[^\"]*p-novel__title[^\"]*\"[^>]*>(.*?)</h1>").matcher(html);
                if (apiMeta != null && !apiMeta.optString("title", "").isEmpty()) {
                    title = apiMeta.optString("title");
                } else if (tm.find()) {
                    title = stripTagsAndRuby(tm.group(1));
                }

                String author = "作者不明";
                Matcher am = Pattern.compile("(?is)class=\"p-novel__author\"[^>]*>(.*?)</div>").matcher(html);
                if (apiMeta != null && !apiMeta.optString("writer", "").isEmpty()) {
                    author = apiMeta.optString("writer");
                } else if (am.find()) {
                    author = stripTagsAndRuby(am.group(1)).replaceFirst("^作者[：:]\\s*", "");
                }

                String synopsis = apiMeta != null ? apiMeta.optString("story", "") : "";

                JSONArray chapters = new JSONArray();
                Set<String> seen = new HashSet<String>();
                Matcher em = Pattern.compile("(?is)<a[^>]*href=\"(/" + Pattern.quote(ncode) + "/(\\d+)/?)\"[^>]*>(.*?)</a>").matcher(html);
                while (em.find()) {
                    String epNum = em.group(2);
                    if (seen.contains(epNum)) continue;
                    seen.add(epNum);
                    String epTitle = stripTagsAndRuby(em.group(3));
                    if (epTitle.isEmpty()) epTitle = "第" + epNum + "話";
                    JSONObject ch = new JSONObject();
                    ch.put("index", Integer.parseInt(epNum) - 1);
                    ch.put("numberLabel", "第" + epNum + "話");
                    ch.put("title", epTitle);
                    ch.put("url", "https://ncode.syosetu.com/" + ncode + "/" + epNum + "/");
                    chapters.put(ch);
                }

                int totalChapters = apiMeta != null ? apiMeta.optInt("general_all_no", chapters.length()) : chapters.length();
                if (totalChapters < 1) totalChapters = Math.max(1, chapters.length());
                if (chapters.length() == 0) {
                    JSONObject ch = new JSONObject();
                    ch.put("index", 0);
                    ch.put("numberLabel", "短編");
                    ch.put("title", title);
                    ch.put("url", "https://ncode.syosetu.com/" + ncode + "/");
                    chapters.put(ch);
                }

                JSONObject work = new JSONObject();
                work.put("id", "narou-" + ncode);
                work.put("source", "narou");
                work.put("workId", ncode);
                work.put("title", title);
                work.put("author", author);
                work.put("synopsis", synopsis);
                work.put("url", "https://ncode.syosetu.com/" + ncode + "/");
                work.put("coverGradient", pickGradient("narou-" + ncode));
                work.put("totalChapters", totalChapters);
                work.put("totalPages", Math.max(1, (int) Math.ceil(totalChapters / 100.0)));
                work.put("currentPage", page);
                work.put("chapters", chapters);

                JSONObject out = new JSONObject();
                out.put("work", work);
                return out.toString();
            }

            Matcher kakuM = Pattern.compile("kakuyomu\\.jp/works/(\\d+)", Pattern.CASE_INSENSITIVE).matcher(clean);
            if (kakuM.find()) {
                String workId = kakuM.group(1);
                String workUrl = "https://kakuyomu.jp/works/" + workId;
                String html = httpGet(workUrl);
                int marker = html.indexOf("__NEXT_DATA__");
                if (marker != -1) {
                    int start = html.indexOf('>', marker) + 1;
                    int end = html.indexOf("</script>", start);
                    JSONObject nextJson = new JSONObject(html.substring(start, end));
                    JSONObject apollo = nextJson
                        .optJSONObject("props")
                        .optJSONObject("pageProps")
                        .optJSONObject("__APOLLO_STATE__");

                    JSONObject workObj = apollo.optJSONObject("Work:" + workId);
                    if (workObj == null) workObj = new JSONObject();
                    String authorName = "カクヨム作家";
                    JSONObject authRef = workObj.optJSONObject("author");
                    if (authRef != null) {
                        JSONObject authObj = apollo.optJSONObject(authRef.optString("__ref", ""));
                        if (authObj != null) {
                            authorName = authObj.optString("activityName", authObj.optString("name", authorName));
                        }
                    }

                    List<String> orderedKeys = new ArrayList<String>();
                    Iterator<String> keys = apollo.keys();
                    while (keys.hasNext()) {
                        String k = keys.next();
                        if (k.startsWith("TableOfContentsChapter:")) {
                            JSONObject chObj = apollo.optJSONObject(k);
                            JSONArray unions = chObj != null ? chObj.optJSONArray("episodeUnions") : null;
                            if (unions != null) {
                                for (int i = 0; i < unions.length(); i++) {
                                    JSONObject refObj = unions.optJSONObject(i);
                                    if (refObj != null && refObj.has("__ref")) {
                                        orderedKeys.add(refObj.optString("__ref"));
                                    }
                                }
                            }
                        }
                    }
                    if (orderedKeys.isEmpty()) {
                        Iterator<String> k2 = apollo.keys();
                        while (k2.hasNext()) {
                            String k = k2.next();
                            if (k.startsWith("Episode:")) orderedKeys.add(k);
                        }
                    }

                    JSONArray chapters = new JSONArray();
                    Set<String> seenEp = new HashSet<String>();
                    for (String ek : orderedKeys) {
                        JSONObject ep = apollo.optJSONObject(ek);
                        if (ep == null) continue;
                        String epId = ep.optString("id", "");
                        if (epId.isEmpty() || seenEp.contains(epId)) continue;
                        seenEp.add(epId);
                        int idx = chapters.length();
                        JSONObject ch = new JSONObject();
                        ch.put("index", idx);
                        ch.put("numberLabel", "第" + (idx + 1) + "話");
                        ch.put("title", ep.optString("title", "第" + (idx + 1) + "話"));
                        ch.put("url", "https://kakuyomu.jp/works/" + workId + "/episodes/" + epId);
                        chapters.put(ch);
                    }

                    JSONObject work = new JSONObject();
                    work.put("id", "kakuyomu-" + workId);
                    work.put("source", "kakuyomu");
                    work.put("workId", workId);
                    work.put("title", workObj.optString("title", "カクヨム作品 (" + workId + ")"));
                    work.put("author", authorName);
                    work.put("synopsis", workObj.optString("introduction", workObj.optString("catchphrase", "")));
                    work.put("url", workUrl);
                    work.put("coverGradient", pickGradient("kakuyomu-" + workId));
                    work.put("totalChapters", Math.max(chapters.length(), workObj.optInt("publicEpisodeCount", 1)));
                    work.put("totalPages", 1);
                    work.put("currentPage", 1);
                    work.put("chapters", chapters);

                    JSONObject out = new JSONObject();
                    out.put("work", work);
                    return out.toString();
                }
            }

            Matcher alphaM = Pattern.compile("alphapolis\\.co\\.jp/novel/(\\d+)/(\\d+)", Pattern.CASE_INSENSITIVE).matcher(clean);
            if (alphaM.find()) {
                String authorId = alphaM.group(1);
                String novelId = alphaM.group(2);
                String workKey = authorId + "/" + novelId;
                String workUrl = "https://www.alphapolis.co.jp/novel/" + workKey;
                String html = httpGet(workUrl);
                Matcher cdm = Pattern.compile("(?is)<script[^>]*id=\"app-cover-data\"[^>]*>(.*?)</script>").matcher(html);
                if (cdm.find()) {
                    JSONObject coverData = new JSONObject(cdm.group(1));
                    JSONObject content = coverData.optJSONObject("content");
                    if (content == null) content = new JSONObject();
                    String title = content.optString("title", "アルファポリス作品 (" + novelId + ")").trim();

                    String author = "";
                    JSONObject uObj = content.optJSONObject("user");
                    if (uObj != null) author = uObj.optString("name", "").trim();
                    if (author.isEmpty()) {
                        Matcher am = Pattern.compile("(?is)class=\"[^\"]*p-content-info__author[^\"]*\"[^>]*>(.*?)</a>").matcher(html);
                        if (am.find()) author = stripTagsAndRuby(am.group(1));
                    }
                    if (author.isEmpty()) author = "アルファポリス作家";

                    String synopsis = "";
                    Matcher sm = Pattern.compile("(?is)<div[^>]*class=\"[^\"]*p-content-info__abstract[^\"]*\"[^>]*>(.*?)</div>").matcher(html);
                    if (sm.find()) synopsis = stripTagsAndRuby(sm.group(1));

                    JSONArray chapters = new JSONArray();
                    Set<String> seenEp = new HashSet<String>();
                    JSONArray groups = coverData.optJSONArray("chapterEpisodes");
                    if (groups != null) {
                        for (int g = 0; g < groups.length(); g++) {
                            JSONObject grp = groups.optJSONObject(g);
                            if (grp == null || grp.optBoolean("isRental", false)) continue;
                            JSONArray eps = grp.optJSONArray("episodes");
                            if (eps == null) continue;
                            for (int e = 0; e < eps.length(); e++) {
                                JSONObject ep = eps.optJSONObject(e);
                                if (ep == null || !ep.optBoolean("isPublic", true)) continue;
                                String epUrl = ep.optString("url", "");
                                if (epUrl.isEmpty()) continue;
                                if (!epUrl.startsWith("http")) epUrl = "https://www.alphapolis.co.jp" + epUrl;
                                if (seenEp.contains(epUrl)) continue;
                                seenEp.add(epUrl);
                                int idx = chapters.length();
                                JSONObject ch = new JSONObject();
                                ch.put("index", idx);
                                ch.put("numberLabel", "第" + (idx + 1) + "話");
                                ch.put("title", ep.optString("mainTitle", ep.optString("title", "第" + (idx + 1) + "話")).trim());
                                ch.put("url", epUrl);
                                chapters.put(ch);
                            }
                        }
                    }
                    if (chapters.length() == 0) {
                        return "{\"error\":\"無料公開されているエピソードが見つかりませんでした\"}";
                    }

                    JSONObject work = new JSONObject();
                    work.put("id", "alphapolis-" + authorId + "-" + novelId);
                    work.put("source", "alphapolis");
                    work.put("workId", workKey);
                    work.put("title", title);
                    work.put("author", author);
                    work.put("synopsis", synopsis);
                    work.put("url", workUrl);
                    work.put("coverGradient", pickGradient("alphapolis-" + workKey));
                    work.put("totalChapters", chapters.length());
                    work.put("totalPages", 1);
                    work.put("currentPage", 1);
                    work.put("chapters", chapters);

                    JSONObject out = new JSONObject();
                    out.put("work", work);
                    return out.toString();
                }
            }

            Matcher estarM = Pattern.compile("estar\\.jp/novels/(\\d+)", Pattern.CASE_INSENSITIVE).matcher(clean);
            if (estarM.find()) {
                String workId = estarM.group(1);
                String workUrl = "https://estar.jp/novels/" + workId;
                String workHtml = httpGet(workUrl);
                JSONObject workData = parseNuxtDevalueData(workHtml);
                JSONObject workNovel = null;
                if (workData != null) {
                    JSONObject sec = workData.optJSONObject("novel_" + workId);
                    if (sec != null) workNovel = sec.optJSONObject("novel");
                }
                if (workNovel == null) workNovel = new JSONObject();

                String title = workNovel.optString("title", "エブリスタ作品 (" + workId + ")").trim();
                String author = "エブリスタ作家";
                JSONObject uObj = workNovel.optJSONObject("user");
                if (uObj != null && !uObj.optString("nickname", "").isEmpty()) {
                    author = uObj.optString("nickname");
                }
                String synopsis = workNovel.optString("description", workNovel.optString("catchphrase", "")).trim();
                int totalPageCount = Math.max(1, workNovel.optInt("publishedPageCount", 1));

                JSONArray epNodes = null;
                try {
                    String epHtml = httpGet(workUrl + "/episodes");
                    JSONObject epData = parseNuxtDevalueData(epHtml);
                    if (epData != null) {
                        JSONObject esec = epData.optJSONObject("novel_episode_" + workId);
                        if (esec != null && esec.optJSONObject("novel") != null && esec.optJSONObject("novel").optJSONObject("episodes") != null) {
                            epNodes = esec.optJSONObject("novel").optJSONObject("episodes").optJSONArray("nodes");
                        }
                    }
                } catch (Exception ignored) {}
                if (epNodes == null || epNodes.length() == 0) {
                    if (workNovel.optJSONObject("episodes") != null) {
                        epNodes = workNovel.optJSONObject("episodes").optJSONArray("nodes");
                    }
                }

                JSONArray chapters = new JSONArray();
                if (epNodes != null && epNodes.length() > 0) {
                    for (int i = 0; i < epNodes.length(); i++) {
                        JSONObject ep = epNodes.optJSONObject(i);
                        if (ep == null || ep.optBoolean("payRequired", false)) continue;
                        int pageNo = Math.max(1, ep.optInt("pageNo", 1));
                        int epNo = ep.optInt("episodeNo", chapters.length() + 1);
                        int idx = chapters.length();
                        JSONObject ch = new JSONObject();
                        ch.put("index", idx);
                        ch.put("numberLabel", "第" + (idx + 1) + "話");
                        String epTitle = ep.optString("title", "").trim();
                        ch.put("title", epTitle.isEmpty() ? ("第" + (idx + 1) + "話") : epTitle);
                        ch.put("url", "https://estar.jp/novels/" + workId + "/viewer?page=" + pageNo + "&ep=" + epNo);
                        chapters.put(ch);
                    }
                }
                if (chapters.length() == 0) {
                    int maxP = Math.min(totalPageCount, 500);
                    for (int p = 1; p <= maxP; p += 10) {
                        int endP = Math.min(totalPageCount, p + 9);
                        int idx = chapters.length();
                        JSONObject ch = new JSONObject();
                        ch.put("index", idx);
                        ch.put("numberLabel", "P." + p + "-" + endP);
                        ch.put("title", p + "〜" + endP + "ページ");
                        ch.put("url", "https://estar.jp/novels/" + workId + "/viewer?page=" + p);
                        chapters.put(ch);
                    }
                }

                JSONObject work = new JSONObject();
                work.put("id", "estar-" + workId);
                work.put("source", "estar");
                work.put("workId", workId);
                work.put("title", title);
                work.put("author", author);
                work.put("synopsis", synopsis);
                work.put("url", workUrl);
                work.put("coverGradient", pickGradient("estar-" + workId));
                work.put("totalChapters", chapters.length());
                work.put("totalPages", 1);
                work.put("currentPage", 1);
                work.put("chapters", chapters);

                JSONObject out = new JSONObject();
                out.put("work", work);
                return out.toString();
            }
        } catch (Exception e) {}
        return "{\"error\":\"小説の読み込みに失敗しました\"}";
    }

    public static String fetchChapter(String chapterUrl) {
        try {
            String clean = chapterUrl != null ? chapterUrl.trim() : "";

            Matcher alphaEpM = Pattern.compile("alphapolis\\.co\\.jp/novel/(\\d+)/(\\d+)/episode/(\\d+)", Pattern.CASE_INSENSITIVE).matcher(clean);
            if (alphaEpM.find()) {
                String workKey = alphaEpM.group(1) + "/" + alphaEpM.group(2);
                List<String> setCookies = new ArrayList<String>();
                String html = httpGetWithCookies(clean, setCookies);

                String title = "エピソード";
                Matcher tm = Pattern.compile("(?is)<h2[^>]*class=\"[^\"]*episode-title[^\"]*\"[^>]*>(.*?)</h2>").matcher(html);
                if (tm.find()) {
                    title = stripTagsAndRuby(tm.group(1));
                }

                String bodyHtml = "";
                Matcher tokM = Pattern.compile("['\"]episode['\"]\\s*:\\s*(\\d+)\\s*,\\s*['\"]token['\"]\\s*:\\s*['\"]([a-f0-9]+)['\"]", Pattern.CASE_INSENSITIVE).matcher(html);
                if (tokM.find()) {
                    StringBuilder cookieSb = new StringBuilder();
                    String xsrf = "";
                    for (String sc : setCookies) {
                        int semi = sc.indexOf(';');
                        String pair = (semi >= 0 ? sc.substring(0, semi) : sc).trim();
                        if (pair.isEmpty()) continue;
                        if (cookieSb.length() > 0) cookieSb.append("; ");
                        cookieSb.append(pair);
                        if (pair.startsWith("XSRF-TOKEN=")) {
                            try {
                                xsrf = URLDecoder.decode(pair.substring("XSRF-TOKEN=".length()), "UTF-8");
                            } catch (Exception ignored) {
                                xsrf = pair.substring("XSRF-TOKEN=".length());
                            }
                        }
                    }
                    String form = "episode=" + URLEncoder.encode(tokM.group(1), "UTF-8")
                        + "&token=" + URLEncoder.encode(tokM.group(2), "UTF-8");
                    bodyHtml = httpPostForm(
                        "https://www.alphapolis.co.jp/novel/episode_body",
                        form,
                        cookieSb.toString(),
                        xsrf,
                        clean
                    );
                }
                if (bodyHtml.isEmpty()) {
                    Matcher bm = Pattern.compile("(?is)<div[^>]*id=\"novelBody\"[^>]*>(.*?)</div>").matcher(html);
                    if (bm.find()) bodyHtml = bm.group(1);
                }

                JSONObject ch = new JSONObject();
                ch.put("workId", workKey);
                ch.put("source", "alphapolis");
                ch.put("chapterIdx", 0);
                ch.put("title", title);
                ch.put("paragraphs", extractParagraphs(bodyHtml));
                ch.put("url", clean);

                JSONObject out = new JSONObject();
                out.put("chapter", ch);
                return out.toString();
            }

            Matcher estarVM = Pattern.compile("estar\\.jp/novels/(\\d+)/viewer", Pattern.CASE_INSENSITIVE).matcher(clean);
            if (estarVM.find()) {
                String workId = estarVM.group(1);
                int startPage = 1;
                int targetEp = -1;
                Matcher pm = Pattern.compile("[?&]page=(\\d+)").matcher(clean);
                if (pm.find()) startPage = Math.max(1, Integer.parseInt(pm.group(1)));
                Matcher em = Pattern.compile("[?&]ep=(\\d+)").matcher(clean);
                if (em.find()) targetEp = Integer.parseInt(em.group(1));

                JSONArray paragraphs = new JSONArray();
                Set<Integer> seenPages = new HashSet<Integer>();
                String title = "ページ " + startPage;
                int curStart = startPage;
                int collectedPages = 0;

                for (int win = 0; win < 3; win++) {
                    String html = httpGet("https://estar.jp/novels/" + workId + "/viewer?page=" + curStart);
                    JSONObject data = parseNuxtDevalueData(html);
                    JSONArray nodes = null;
                    if (data != null && data.optJSONObject("novel_viewer") != null
                        && data.optJSONObject("novel_viewer").optJSONObject("novel") != null
                        && data.optJSONObject("novel_viewer").optJSONObject("novel").optJSONObject("pages") != null) {
                        nodes = data.optJSONObject("novel_viewer").optJSONObject("novel").optJSONObject("pages").optJSONArray("nodes");
                    }
                    if (nodes == null || nodes.length() == 0) break;

                    boolean reachedEnd = false;
                    int maxPage = curStart;
                    for (int i = 0; i < nodes.length(); i++) {
                        JSONObject p = nodes.optJSONObject(i);
                        if (p == null) continue;
                        int pNo = p.optInt("pageNo", 0);
                        if (pNo > maxPage) maxPage = pNo;
                        if (pNo < startPage || seenPages.contains(pNo)) continue;
                        if (targetEp > 0) {
                            int pEp = p.optInt("episodeNo", 0);
                            if (pEp > targetEp) {
                                reachedEnd = true;
                                break;
                            }
                            if (pEp != targetEp) continue;
                        } else if (collectedPages >= 10) {
                            reachedEnd = true;
                            break;
                        }
                        seenPages.add(pNo);
                        collectedPages++;
                        String pTitle = p.optString("title", "").trim();
                        if (!pTitle.isEmpty() && title.equals("ページ " + startPage)) {
                            title = pTitle;
                        }
                        String rawBody = p.optString("body", "");
                        if (rawBody.isEmpty()) rawBody = p.optString("bodyParsed", "");
                        JSONArray lines = extractPlainParagraphs(rawBody);
                        for (int j = 0; j < lines.length(); j++) {
                            paragraphs.put(lines.optString(j));
                        }
                    }
                    if (reachedEnd || targetEp <= 0 || maxPage <= curStart) break;
                    curStart = maxPage + 1;
                }

                JSONObject ch = new JSONObject();
                ch.put("workId", workId);
                ch.put("source", "estar");
                ch.put("chapterIdx", 0);
                ch.put("title", title);
                ch.put("paragraphs", paragraphs);
                ch.put("url", clean);

                JSONObject out = new JSONObject();
                out.put("chapter", ch);
                return out.toString();
            }

            String html = httpGet(clean);

            Matcher narouM = Pattern.compile("ncode\\.syosetu\\.com/(n[a-z0-9]+)(?:/(\\d+))?", Pattern.CASE_INSENSITIVE).matcher(clean);
            if (narouM.find()) {
                String ncode = narouM.group(1).toLowerCase();
                int epNum = narouM.group(2) != null ? Integer.parseInt(narouM.group(2)) : 1;

                String title = "第" + epNum + "話";
                Matcher tm = Pattern.compile("(?is)<h1[^>]*class=\"[^\"]*p-novel__title[^\"]*\"[^>]*>(.*?)</h1>").matcher(html);
                if (tm.find()) {
                    title = stripTagsAndRuby(tm.group(1));
                }

                StringBuilder bodySb = new StringBuilder();
                Matcher bm = Pattern.compile("(?is)<div[^>]*class=\"([^\"]*js-novel-text[^\"]*)\"[^>]*>(.*?)</div>").matcher(html);
                while (bm.find()) {
                    String cls = bm.group(1);
                    if (!cls.contains("--preface") && !cls.contains("--afterword")) {
                        bodySb.append(bm.group(2)).append('\n');
                    }
                }
                if (bodySb.length() == 0) {
                    Matcher hm = Pattern.compile("(?is)<div[^>]*id=\"novel_honbun\"[^>]*>(.*?)</div>").matcher(html);
                    if (hm.find()) bodySb.append(hm.group(1));
                }

                JSONObject ch = new JSONObject();
                ch.put("workId", ncode);
                ch.put("source", "narou");
                ch.put("chapterIdx", epNum - 1);
                ch.put("title", title);
                ch.put("paragraphs", extractParagraphs(bodySb.toString()));
                ch.put("url", clean);

                JSONObject out = new JSONObject();
                out.put("chapter", ch);
                return out.toString();
            }

            Matcher kakuM = Pattern.compile("kakuyomu\\.jp/works/(\\d+)/episodes/(\\d+)", Pattern.CASE_INSENSITIVE).matcher(clean);
            if (kakuM.find()) {
                String workId = kakuM.group(1);
                String title = "エピソード";
                Matcher tm = Pattern.compile("(?is)<p[^>]*class=\"[^\"]*widget-episodeTitle[^\"]*\"[^>]*>(.*?)</p>").matcher(html);
                if (tm.find()) {
                    title = stripTagsAndRuby(tm.group(1));
                }
                String body = "";
                Matcher bm = Pattern.compile("(?is)<div[^>]*class=\"[^\"]*widget-episodeBody[^\"]*\"[^>]*>(.*?)</div>").matcher(html);
                if (bm.find()) {
                    body = bm.group(1);
                }

                JSONObject ch = new JSONObject();
                ch.put("workId", workId);
                ch.put("source", "kakuyomu");
                ch.put("chapterIdx", 0);
                ch.put("title", title);
                ch.put("paragraphs", extractParagraphs(body));
                ch.put("url", clean);

                JSONObject out = new JSONObject();
                out.put("chapter", ch);
                return out.toString();
            }
        } catch (Exception e) {}
        return "{\"error\":\"本文の取得に失敗しました\"}";
    }
}
