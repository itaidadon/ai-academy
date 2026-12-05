// Card order for sorting games (Itai, Dec 4: in 2.4 the cards came in bucket order, which gave the answers
// away). Cards are shown in a mixed order that is the same on every build (seeded by lesson and block), with
// no two neighbours in the same bucket where that's possible, and never the file's own order.
// Content files stay as written; only the order the page shows changes.

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Neighbours in the same bucket in this order. */
export const sameNeighbours = (items) => items.slice(1).filter((it, i) => it.answer === items[i].answer).length;

/** The least possible same-bucket neighbours: max(0, biggest bucket - (the rest + 1)). */
export function fewestSame(items) {
  const counts = Object.values(items.reduce((m, it) => ({ ...m, [it.answer]: (m[it.answer] ?? 0) + 1 }), {}));
  const big = Math.max(...counts);
  return Math.max(0, big - (items.length - big) - 1);
}

/** One mixed arrangement: each step picks a bucket other than the last one, favouring the biggest left. */
function arrange(items, rand) {
  const left = {};
  for (const it of items) (left[it.answer] ??= []).push(it);
  for (const k of Object.keys(left)) left[k].sort(() => rand() - 0.5);
  const out = [];
  let last = null;
  while (out.length < items.length) {
    const keys = Object.keys(left).filter((k) => left[k].length);
    const others = keys.filter((k) => k !== last);
    const pool = others.length ? others : keys;
    const most = Math.max(...pool.map((k) => left[k].length));
    const top = pool.filter((k) => left[k].length === most);
    // Mostly take the biggest bucket (keeps neighbours apart); sometimes another, so it doesn't look patterned.
    const pick = rand() < 0.75 || pool.length === top.length ? top[Math.floor(rand() * top.length)] : pool[Math.floor(rand() * pool.length)];
    out.push(left[pick].pop());
    last = pick;
  }
  return out;
}

/** The order to show `items` in: deterministic for `key`, fewest same-bucket neighbours, not the file order. */
export function mixedOrder(items, key) {
  if (items.length < 2) return items;
  const best = fewestSame(items);
  const original = items.map((it) => it.id).join(",");
  let pick = null;
  for (let k = 0; k < 200; k++) {
    const order = arrange(items, rng(hash(`${key}#${k}`)));
    const same = sameNeighbours(order);
    if (order.map((it) => it.id).join(",") === original) continue;
    if (!pick || same < sameNeighbours(pick)) pick = order;
    if (same <= best) break;
  }
  return pick ?? [...items.slice(1), items[0]];
}
