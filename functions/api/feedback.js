// Cloudflare Pages Function: POST /api/feedback -> guarda en la base D1 (binding "DB").
export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch { return new Response('bad json', { status: 400 }); }
  if (d.website) return new Response('ok'); // trampa anti-spam: los bots llenan este campo
  const msg = String(d.message || '').trim().slice(0, 2000);
  if (msg.length < 5) return new Response('empty', { status: 400 });
  const types = ['idea', 'tecnica', 'precio', 'error', 'otro'];
  await env.DB.prepare('INSERT INTO feedback (type, message, email, lang, page, country, created_at) VALUES (?,?,?,?,?,?,?)')
    .bind(types.includes(d.type) ? d.type : 'otro', msg, String(d.email || '').slice(0, 200),
          String(d.lang || '').slice(0, 5), String(d.page || '').slice(0, 300),
          request.cf?.country || '', new Date().toISOString())
    .run();
  return new Response('ok');
}
