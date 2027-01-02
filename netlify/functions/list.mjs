// Each signed-in person's own list. The user id always comes from the verified sign-in, never from the request.
import { getUser, verifyRequestOrigin } from "@netlify/identity";
import { getStore } from "@netlify/blobs";

const MONS = ["scyther", "raikou", "ampharos", "miltank", "lunatone", "sekio", "yuunishida", "hikarukoike", "dsuke", "kedamahadaitaiyawarakai"], MAX = 500;
const reply = (status, body) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const goodKey = k => typeof k === "string" && k.length <= 80 && /^[0-9a-z]+\|/i.test(k);
const goodCard = c => c && goodKey(c.key) && !isNaN(Date.parse(c.at)) &&
  (c.paid == null || (typeof c.paid === "number" && c.paid >= 0 && c.paid < 1e7));

export default async req => {
  const user = await getUser();
  if (!user) return reply(401, { error: "Sign in first" });
  const store = getStore({ name: "lists", consistency: "strong" });

  if (req.method === "GET") {
    const mon = new URL(req.url).searchParams.get("mon");
    if (!MONS.includes(mon)) return reply(400, { error: "Unknown list" });
    return reply(200, { cards: (await store.get(`${user.id}/${mon}`, { type: "json" })) || {} });
  }

  if (req.method !== "PUT") return reply(405, { error: "Not allowed" });
  try { verifyRequestOrigin(req); } catch { return reply(403, { error: "Not allowed" }); }
  let b;
  try { b = await req.json(); } catch { return reply(400, { error: "Bad request" }); }
  const set = b?.set ?? [], del = b?.del ?? [];
  if (!MONS.includes(b?.mon) || !Array.isArray(set) || !Array.isArray(del) || set.length > MAX || !set.every(goodCard) || !del.every(goodKey))
    return reply(400, { error: "Bad request" });

  // Read, change, and save only if nobody saved in between; otherwise try again with the newer list.
  const name = `${user.id}/${b.mon}`;
  for (let i = 0; i < 6; i++) {
    const old = await store.getWithMetadata(name, { type: "json" });
    const cards = { ...(old?.data || {}) };
    for (const c of set) if (!(b.keep && cards[c.key])) cards[c.key] = { at: c.at, ...(c.paid == null ? {} : { paid: Math.round(c.paid * 100) / 100 }) };
    for (const k of del) delete cards[k];
    if (Object.keys(cards).length > MAX) return reply(400, { error: "List is full" });
    const { modified } = await store.setJSON(name, cards, old ? { onlyIfMatch: old.etag } : { onlyIfNew: true });
    if (modified) return reply(200, { ok: true });
    await new Promise(r => setTimeout(r, 40 + Math.random() * 120));
  }
  return reply(409, { error: "Busy, try again" });
};

export const config = { path: "/api/list" };
