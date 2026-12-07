// GET /api/geo -> país del visitante según Cloudflare (sin guardar nada).
export function onRequestGet({ request }) {
  return new Response(JSON.stringify({ country: request.cf?.country || '' }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}
