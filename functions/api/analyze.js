const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function normalizeTikTokUrl(value) {
  let u;
  try { u = new URL(value); } catch { return null; }
  if (!/(^|\.)tiktok\.com$/i.test(u.hostname)) return null;
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  return u.toString();
}

async function resolveShortUrl(url) {
  const u = new URL(url);
  // Ikuti redirect jika tautan berupa link pendek (vt/vm/m.tiktok.com)
  if (/^(vt|vm|m)\.tiktok\.com$/i.test(u.hostname)) {
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: { "user-agent": BROWSER_UA },
        redirect: "follow"
      });
      if (res.url && /tiktok\.com/i.test(res.url)) {
        const finalUrl = new URL(res.url);
        return `${finalUrl.origin}${finalUrl.pathname}`;
      }
    } catch {
      return url;
    }
  }
  return `${u.origin}${u.pathname}`;
}

export async function onRequestPost({ request }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Format permintaan tidak valid." }, 400); }

  const rawUrl = normalizeTikTokUrl(body?.url);
  if (!rawUrl) return json({ error: "URL harus berasal dari domain TikTok." }, 400);

  try {
    const videoUrl = await resolveShortUrl(rawUrl);
    const endpoint = "https://www.tiktok.com/oembed?url=" + encodeURIComponent(videoUrl);
    const upstream = await fetch(endpoint, {
      headers: { "accept": "application/json", "user-agent": BROWSER_UA },
      redirect: "follow"
    });

    if (!upstream.ok) {
      return json({ error: "TikTok tidak mengembalikan metadata. Pastikan video publik dan tautan masih aktif." }, 502);
    }

    const data = await upstream.json();
    if (!data || (!data.title && !data.author_name)) {
      return json({ error: "Metadata video tidak tersedia untuk tautan ini." }, 502);
    }

    return json({
      title: data.title || "Video TikTok",
      author_name: data.author_name || "Kreator TikTok",
      author_url: data.author_url || "",
      thumbnail_url: data.thumbnail_url || "",
      video_url: videoUrl,
      provider: "TikTok oEmbed",
      note: "Endpoint gratis menyediakan metadata publik saja; statistik interaksi dan file media tidak disediakan."
    });
  } catch (e) {
    return json({ error: "Tidak dapat menghubungi TikTok saat ini. Coba lagi nanti." }, 502);
  }
}
