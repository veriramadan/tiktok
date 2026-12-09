const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function normalizeTikTokUrl(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!/(^|\.)tiktok\.com$/i.test(url.hostname)) return null;
  return url.toString();
}

function canonicalVideoUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!/(^|\.)tiktok\.com$/i.test(url.hostname)) return null;
    const match = url.pathname.match(/\/@[^/]+\/video\/\d+/i);
    if (match) return `https://www.tiktok.com${match[0]}`;
    return url.toString();
  } catch { return null; }
}

async function resolveShortLink(inputUrl) {
  // TikTok short links (vt.tiktok.com / vm.tiktok.com) often need a redirect
  // before oEmbed can identify the video.
  try {
    const response = await fetch(inputUrl, {
      method: "GET",
      redirect: "follow",
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; GavinkaTikTokAnalyzer/1.0)",
        "accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8"
      }
    });

    const finalUrl = canonicalVideoUrl(response.url);
    if (response.body) {
      // Read a small HTML response only when the redirect did not expose a video URL.
      if (!finalUrl || !/@[^/]+\/video\/\d+/.test(finalUrl)) {
        const html = await response.text();
        const candidates = [
          html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i)?.[1],
          html.match(/<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)/i)?.[1],
          html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:url["']/i)?.[1]
        ];
        for (const candidate of candidates) {
          const canonical = canonicalVideoUrl(candidate);
          if (canonical && /\/@[^/]+\/video\/\d+/.test(canonical)) return canonical;
        }
      } else {
        await response.body.cancel();
      }
    }
    if (finalUrl && /\/@[^/]+\/video\/\d+/.test(finalUrl)) return finalUrl;
  } catch (_) {
    // Continue with the original URL; oEmbed may still understand it.
  }
  return inputUrl;
}

async function fetchOEmbed(url) {
  const endpoint = "https://www.tiktok.com/oembed?url=" + encodeURIComponent(url);
  const response = await fetch(endpoint, {
    redirect: "follow",
    headers: {
      "accept": "application/json",
      "user-agent": "Mozilla/5.0 (compatible; GavinkaTikTokAnalyzer/1.0)"
    }
  });
  if (!response.ok) return null;
  const data = await response.json();
  return data && (data.title || data.author_name) ? data : null;
}

export async function onRequestPost({ request }) {
  let body;
  try { body = await request.json(); }
  catch { return json({ error: "Format permintaan tidak valid." }, 400); }

  const inputUrl = normalizeTikTokUrl(body?.url);
  if (!inputUrl) return json({ error: "Masukkan URL video dari domain TikTok." }, 400);

  try {
    const resolvedUrl = await resolveShortLink(inputUrl);
    let data = await fetchOEmbed(resolvedUrl);
    let usedUrl = resolvedUrl;

    // Fallback: some TikTok links are accepted by oEmbed only in their original form.
    if (!data && resolvedUrl !== inputUrl) {
      data = await fetchOEmbed(inputUrl);
      usedUrl = inputUrl;
    }

    if (!data) {
      return json({
        error: "TikTok belum memberikan metadata untuk tautan ini. Pastikan video bersifat publik, tidak dihapus, dan coba salin tautan melalui tombol Bagikan > Salin tautan di TikTok."
      }, 502);
    }

    return json({
      title: data.title || "Video TikTok",
      author_name: data.author_name || "Kreator TikTok",
      author_url: data.author_url || "",
      thumbnail_url: data.thumbnail_url || "",
      video_url: usedUrl,
      provider: "TikTok oEmbed",
      note: "API gratis menyediakan metadata publik saja; statistik interaksi dan file video/audio tidak disediakan."
    });
  } catch (error) {
    return json({ error: "Tidak dapat menghubungi TikTok saat ini. Coba lagi beberapa saat lagi." }, 502);
  }
}
