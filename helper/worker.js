// Supper's link helper. Runs on Cloudflare Workers.
// Opens a recipe page and returns only the recipe data labelled for search engines.
// It keeps no records, and only answers Supper.
const ALLOWED = ['https://waterbear12345.github.io'];
const MAX_BYTES = 4 * 1024 * 1024;

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const ok = ALLOWED.includes(origin);
    const reply = (body, status = 200) => new Response(JSON.stringify(body), {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Vary': 'Origin',
        ...(ok ? { 'Access-Control-Allow-Origin': origin } : {})
      }
    });

    const link = new URL(request.url).searchParams.get('url');
    if (!link && request.method === 'GET') return reply({ supper: 'The helper is running.' });
    if (!ok) return reply({ error: 'forbidden' }, 403);
    if (request.method !== 'GET') return reply({ error: 'method' }, 405);

    let target;
    try { target = new URL(link); } catch { return reply({ error: 'link' }, 400); }
    // Ordinary public websites only: no odd ports, logins, bare names or IP addresses
    if (!/^https?:$/.test(target.protocol) || target.port || target.username || target.password ||
        !/\.[a-z][a-z0-9-]*$/i.test(target.hostname)) return reply({ error: 'link' }, 400);

    try {
      const page = await fetch(target, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; SupperRecipeHelper/1.0)',
          'Accept': 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-GB,en;q=0.9'
        },
        signal: AbortSignal.timeout(12000)
      });
      if (!page.ok) {
        await page.body?.cancel();
        return reply({ error: page.status === 404 || page.status === 410 ? 'missing' : 'blocked' });
      }
      const type = page.headers.get('Content-Type') || '';
      if (!/html/i.test(type)) { await page.body?.cancel(); return reply({ error: 'norecipe' }); }

      const html = await readPage(page, type);
      const blocks = [];
      const tag = /<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi;
      for (let m; (m = tag.exec(html));) if (m[1].includes('Recipe')) blocks.push(m[1]);
      return reply(blocks.length ? { blocks } : { error: 'norecipe' });
    } catch {
      return reply({ error: 'unreachable' });
    }
  }
};

async function readPage(page, type) {
  const charset = (type.match(/charset=["']?([\w-]+)/i) || [])[1] || 'utf-8';
  let decoder;
  try { decoder = new TextDecoder(charset); } catch { decoder = new TextDecoder(); }
  const reader = page.body.getReader();
  let html = '', size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    html += decoder.decode(value, { stream: true });
    if (size > MAX_BYTES) { await reader.cancel(); break; }
  }
  return html + decoder.decode();
}
