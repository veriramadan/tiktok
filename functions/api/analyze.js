const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
function json(data, status=200){return new Response(JSON.stringify(data),{status,headers:JSON_HEADERS})}
function normalizeTikTokUrl(value){
  let u;try{u=new URL(value)}catch{return null}
  if(!/(^|\.)tiktok\.com$/i.test(u.hostname))return null;
  if(u.protocol!=="https:" && u.protocol!=="http:")return null;
  return u.toString();
}
export async function onRequestPost({request}){
  let body;try{body=await request.json()}catch{return json({error:"Format permintaan tidak valid."},400)}
  const videoUrl=normalizeTikTokUrl(body?.url);
  if(!videoUrl)return json({error:"URL harus berasal dari domain TikTok."},400);
  try{
    const endpoint="https://www.tiktok.com/oembed?url="+encodeURIComponent(videoUrl);
    const upstream=await fetch(endpoint,{headers:{"accept":"application/json","user-agent":"Mozilla/5.0 TikTokAnalyzer/1.0"},redirect:"follow"});
    if(!upstream.ok)return json({error:"TikTok tidak mengembalikan metadata. Pastikan video publik dan tautan masih aktif."},502);
    const data=await upstream.json();
    if(!data || (!data.title && !data.author_name))return json({error:"Metadata video tidak tersedia untuk tautan ini."},502);
    return json({
      title:data.title||"Video TikTok",
      author_name:data.author_name||"Kreator TikTok",
      author_url:data.author_url||"",
      thumbnail_url:data.thumbnail_url||"",
      video_url:videoUrl,
      provider:"TikTok oEmbed",
      note:"Endpoint gratis menyediakan metadata publik saja; statistik interaksi dan file media tidak disediakan."
    });
  }catch(e){return json({error:"Tidak dapat menghubungi TikTok saat ini. Coba lagi nanti."},502)}
}
