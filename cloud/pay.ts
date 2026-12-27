// Selling the Sipic file: Razorpay shows the payment page, takes the money and sends the buyer back with a signed answer.
// Off until RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set. Card details never reach this server.
import crypto from 'node:crypto';
import { now, one, random, run, db, sign, signed } from './db.ts';

const ID = process.env.RAZORPAY_KEY_ID ?? '', SECRET = process.env.RAZORPAY_KEY_SECRET ?? '', API = (process.env.RAZORPAY_API || 'https://api.razorpay.com').replace(/\/$/, '');
const [, sum = '9', CURRENCY = 'USD'] = /^(\d+(?:\.\d{1,2})?)\s+([A-Z]{3})$/.exec(process.env.SIPIC_PRICE || '9 USD') ?? (() => { throw new Error('SIPIC_PRICE must look like "9 USD"'); })();
export const PAY = !!(ID && SECRET), PRICE = new Intl.NumberFormat('en', { style: 'currency', currency: CURRENCY, minimumFractionDigits: Number(sum) % 1 ? 2 : 0 }).format(Number(sum));
db.exec('CREATE TABLE IF NOT EXISTS purchases(id TEXT PRIMARY KEY, link TEXT UNIQUE NOT NULL, amount INTEGER NOT NULL, currency TEXT NOT NULL, created INTEGER NOT NULL, paid INTEGER, payment TEXT)');
type Purchase = { id: string; link: string; amount: number; currency: string; created: number; paid: number | null; payment: string | null };

const ask = async (path: string, body?: object) => {
  const r = await fetch(`${API}/v1/${path}`, { method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(15e3), headers: { authorization: `Basic ${Buffer.from(`${ID}:${SECRET}`).toString('base64')}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }), j: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Razorpay answered ${r.status}: ${String(j.error?.description ?? '').slice(0, 200)}`); return j;
};
/** A payment page for one buyer, and the ticket their browser keeps. */
export async function buy(base: string) {
  const id = random(15), amount = Math.round(Number(sum) * 100);
  const l = await ask('payment_links', { amount, currency: CURRENCY, accept_partial: false, reference_id: id, description: 'Sipic for Claude: the plugin file with the /sipic command', callback_url: `${base}/bought`, callback_method: 'get' });
  if (typeof l.id !== 'string' || !/^https:\/\//.test(l.short_url ?? '')) throw new Error('Razorpay did not return a payment page');
  run('INSERT INTO purchases VALUES(?,?,?,?,?,NULL,NULL)', id, l.id, amount, CURRENCY, now()); return { ticket: ticket(id), url: l.short_url as string };
}
export const ticket = (id: string) => `${id}.${sign(`buy:${id}`)}`;
const holder = (t: unknown) => { const [id, s] = String(t ?? '').split('.'); return id && s && signed(`buy:${id}`, s) ? one<Purchase>('SELECT * FROM purchases WHERE id=?', id) : undefined; };
/** The answer Razorpay sends back with the buyer. Only its signature counts; anyone can type an address. */
export function bought(q: any) {
  const v = (k: string) => (typeof q[k] === 'string' ? q[k] : ''), link = v('razorpay_payment_link_id'), ref = v('razorpay_payment_link_reference_id'), status = v('razorpay_payment_link_status'), payment = v('razorpay_payment_id');
  const good = Buffer.from(crypto.createHmac('sha256', SECRET).update(`${link}|${ref}|${status}|${payment}`).digest('hex')), got = Buffer.from(v('razorpay_signature'));
  if (!PAY || status !== 'paid' || !payment || good.length !== got.length || !crypto.timingSafeEqual(good, got)) return;
  if (!run('UPDATE purchases SET paid=COALESCE(paid,?), payment=? WHERE id=? AND link=?', now(), payment, ref, link)) return; return ticket(ref);
}
/** Whether this ticket is paid. When the buyer closed the page before coming back, Razorpay is asked. */
export async function paid(t: unknown) {
  const p = holder(t); if (!p) return false; if (p.paid) return true; if (!PAY || p.created < now() - 30 * 86400) return false;
  try { const l = await ask(`payment_links/${encodeURIComponent(p.link)}`); if (l.status !== 'paid' || l.amount_paid < p.amount) return false; run('UPDATE purchases SET paid=?, payment=? WHERE id=?', now(), l.payments?.[0]?.payment_id ?? null, p.id); return true; } catch (e) { console.error('payment check', (e as Error).message); return false; }
}
