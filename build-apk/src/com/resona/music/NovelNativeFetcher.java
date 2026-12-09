package com.resona.music;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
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
        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestProperty("User-Agent", USER_AGENT);
        conn.setRequestProperty("Accept-Language", "ja,en-US;q=0.9");
        conn.setConnectTimeout(8000);
        conn.setReadTimeout(8000);
        conn.setInstanceFollowRedirects(true);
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
        } catch (Exception e) {}
        return "{\"error\":\"小説の読み込みに失敗しました\"}";
    }

    public static String fetchChapter(String chapterUrl) {
        try {
            String clean = chapterUrl != null ? chapterUrl.trim() : "";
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
