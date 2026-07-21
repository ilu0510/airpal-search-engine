const fs=require('fs');
const m=JSON.parse(fs.readFileSync('data/matrix.json','utf8'));
const themes=m.meta.outcome_themes;
const plain=m.meta.dependency_plain_language||{};
const L=[];
L.push('# Capability copy — all 83, for review');
L.push('');
L.push('Every word a user can read, in the order the detail panel shows it.');
L.push('');
L.push('**How to use this:** mark up any wording you want changed and hand it back. I apply edits to');
L.push('`data/matrix.json`, which is the single source of truth — this file is generated from it and is');
L.push('never read by the app. Regenerate any time with `node scripts/gen-copy.js`.');
L.push('');
L.push('| Heading in the app | Field in matrix.json |');
L.push('|---|---|');
L.push('| What it measures | `what_it_is` |');
L.push('| What you’d see | `output_form` |');
L.push('| Why it matters | `decision_enabled` |');
L.push('| Examples | `examples[0]`, `examples[1]` |');
L.push('| Data you’d need to collect | `dependencies[]` |');
L.push('');
L.push('---');
L.push('');
L.push('## Contents');
for(const t of themes){const n=m.cells.filter(c=>c.theme===t.id).length;
  L.push(`- [${t.name}](#${t.name.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/ +/g,'-')}) — ${n}`);}
L.push('');
for(const t of themes){
  const cs=m.cells.filter(c=>c.theme===t.id);
  L.push('---');L.push('');
  L.push(`## ${t.name}`);L.push('');
  L.push(`_${t.question}_`);L.push('');
  L.push(`${cs.length} capabilities.`);L.push('');
  for(const c of cs){
    L.push(`### ${c.row} × ${c.column}`);
    L.push(`\`${c.id}\``);L.push('');
    L.push(`**What it measures**  `);L.push(c.what_it_is);L.push('');
    L.push(`**What you’d see**  `);L.push(c.output_form);L.push('');
    L.push(`**Why it matters**  `);L.push(c.decision_enabled);L.push('');
    L.push(`**Example 1**  `);L.push(c.examples[0]);L.push('');
    L.push(`**Example 2**  `);L.push(c.examples[1]);L.push('');
    L.push(`**Data you’d need to collect**  `);
    for(const d of c.dependencies) L.push(`- ${plain[d]||d}`);
    L.push('');
  }
}
fs.mkdirSync('docs',{recursive:true});
fs.writeFileSync('docs/capability-copy.md',L.join('\n'));
console.log('wrote docs/capability-copy.md');
console.log('capabilities:',m.cells.length,'| lines:',L.length,'| words:',L.join(' ').split(/\s+/).length);
