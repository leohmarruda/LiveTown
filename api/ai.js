/* The free trial: passes a player's request to a DeepSeek model on OpenRouter with the owner's key, which never leaves
   the server.
   Runs on Vercel (and in serve.js). Needs OPENROUTER_API_KEY and TRIAL_CODE; without both, the trial is off.
   Anyone who has the code can use this for other requests too, so the sizes are limited here and the key, made only
   for the trial, should carry a small daily credit limit. */
import { timingSafeEqual, createHash } from 'node:crypto';

const MODEL = 'deepseek/deepseek-v4.1-flash-1214',
  MAX_PRICE = { prompt: 0.15, completion: 0.6 }, // dollars per million tokens: dearer hosts are not used
  MAX_PROMPT = 60000, // characters
  MAX_REPLY = 6000; // tokens

const no = (status, error) => Response.json({ error }, { status });
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export async function POST(request) {
  const { OPENROUTER_API_KEY: key, TRIAL_CODE: code } = process.env;
  if (!key || !code) return no(503, 'The trial is not set up.');
  let body;
  try {
    const text = await request.text();
    if (text.length > MAX_PROMPT * 2) return no(413, 'That request is too long.');
    body = JSON.parse(text);
  } catch {
    return no(400, 'Not a request.');
  }
  if (typeof body?.code !== 'string' || !same(body.code, code)) return no(401, 'The access code is wrong.');
  if (typeof body.prompt !== 'string' || !body.prompt || body.prompt.length > MAX_PROMPT) return no(413, 'That request is too long.');
  let res;
  try {
    res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: request.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_REPLY,
        stream: true,
        reasoning: { enabled: false },
        provider: { data_collection: 'deny', max_price: MAX_PRICE }, // no host that keeps what players write
        messages: [{ role: 'user', content: body.prompt }]
      })
    });
  } catch {
    return no(502, 'OpenRouter could not be reached.');
  }
  // a problem with the owner's account must not read as a problem with the player's code
  if (!res.ok) return no([402, 429].includes(res.status) ? res.status : 502, 'OpenRouter refused the request.');
  return new Response(res.body, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
}
