// Owner's commands:  invite [uses] [note] | users | reset <email> | films <email> <number>
import crypto from 'node:crypto';
import { all, hash, now, one, random, run } from './db.ts';
const [, , cmd, a, b] = process.argv, base = process.env.SIPIC_URL ?? 'http://localhost:8080';
if (cmd === 'invite') { const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', c = Array.from({ length: 12 }, () => L[crypto.randomInt(L.length)]).join('').replace(/(.{4})(?=.)/g, '$1-'); run('INSERT INTO invites VALUES(?,?,?,?)', hash(c), Number(a ?? 1), b ?? null, now()); console.log(`Invite code ${c}, for ${a ?? 1} account(s): ${base}/signup`); }
else if (cmd === 'users') console.table(all("SELECT name, email, date(created,'unixepoch') joined, (SELECT COUNT(*) FROM usage WHERE user=users.id AND kind='final') films FROM users ORDER BY created"));
else if (cmd === 'reset') { const u = one('SELECT id FROM users WHERE email=?', a?.toLowerCase()); if (!u) throw new Error('No account with that email'); const t = random(); run('INSERT INTO resets VALUES(?,?,?)', hash(t), u.id, now() + 86400); console.log(`Works for one day: ${base}/reset?t=${t}`); }
else if (cmd === 'films') console.log(run('UPDATE users SET films=? WHERE email=?', Number(b), a?.toLowerCase()) ? 'Saved' : 'No account with that email');
else console.log('invite [uses] [note] | users | reset <email> | films <email> <number>');
