import * as st from './store.ts';
/** project-report.md: what was decided, from what evidence, with which assets and licences. */
export function writeReport(slug: string) {
  const p = st.load(slug), d = p.direction, L: string[] = [`# ${p.name}`, '', `Objective: ${p.objective || 'not stated'}  `, `Version ${p.version}, updated ${p.updated.slice(0, 16).replace('T', ' ')}`, ''];
  if (d) L.push('## Creative direction', '', `**${d.format_name}.** ${d.rationale}`, '');
  if (p.reference) L.push('## Reference', '', `${p.reference.name}${p.reference.source?.url ? ` (${p.reference.source.url}, ${p.reference.source.license ?? 'licence not recorded'})` : ''}`, '');
  for (const [k, c] of Object.entries(p.cuts)) { let t = 0; L.push(`## Cut: ${k}`, '', `${c.film.format.width}×${c.film.format.height}, ${c.film.format.fps} fps`, '', '| Time | Scene | Purpose |', '|---|---|---|', ...c.film.scenes.map((s) => { const r = `| ${t.toFixed(1)}–${(t + s.duration).toFixed(1)}s | ${s.title} | ${s.purpose} |`; t += s.duration; return r; }), ''); }
  if (p.renders.length) L.push('## Renders', '', ...p.renders.slice(0, 12).map((r) => `- ${r.file} (${r.quality}, ${r.seconds.toFixed(1)}s, ${r.verified ? 'verified' : 'failed verification'})`), '');
  L.push('## Assets and licences', '', '| Asset | Source | Licence | Attribution |', '|---|---|---|---|', ...p.assets.map((a) => `| ${a.id} | ${a.source.url ?? a.source.type} | ${a.source.license ?? 'supplied by the user'} | ${(a.source.attribution ?? '').replace(/\|/g, '/')} |`), '', 'Music and sound effects are synthesised by Sipic for this film. Fonts are bundled under the SIL Open Font License. Icons are Lucide (ISC).', '');
  st.write(st.at(slug, 'project-report.md'), L.join('\n'));
}
