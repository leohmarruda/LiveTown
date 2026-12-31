/* Writes themes.md from the module.js of every theme. Run: node docs/themes.js */
import fs from 'node:fs';
import L from '../engine/index.js';
const rows = (o, a, b) => `| ${a} | ${b} |\n|---|---|\n` + Object.entries(o).map(([k, v]) => `| ${k} | ${v} |`).join('\n');
let t = '# LiveTown: the themes of the simulation\n\nMade from the code by `node docs/themes.js`; do not edit by hand. Variables can be changed for each town under **Simulation settings**. Their values were chosen by hand, not estimated from data.\n\n| Theme | About |\n|---|---|\n';
const M = Object.values(L.MODULES);
t += M.map(m => `| [${m.name}](#${m.name.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '-')}) | ${m.about} |`).join('\n') + '\n';
for (const m of M)
  t += `\n## ${m.name}\n${m.about} Folder: \`engine/${m.id}/\`.\n\n${rows(m.assets, 'Assets', 'What they are')}\n\n${rows(m.properties, 'Properties', 'What they hold')}\n\n| Variable | Usual | Range | Meaning |\n|---|---|---|---|\n${Object.values(m.variables).map(v => `| ${v[4]} | ${v[0]} | ${v[1]} to ${v[2]} | ${v[5]} |`).join('\n')}\n\n| Dynamics | When |\n|---|---|\n${m.dynamics.map(d => `| ${d.says} (\`${d.run}\`) | ${d.when} |`).join('\n')}\n\n**Works with:** ${m.integrations.map(i => `${L.MODULES[i.with].name.toLowerCase()} (${i.how})`).join('; ')}.\n`;
fs.writeFileSync(import.meta.dirname + '/themes.md', t);
