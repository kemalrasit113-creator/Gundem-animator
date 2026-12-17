// Rebuild web/toon.js = toon.ts (types stripped) + cast.js. Run after every edit of web/cast.js.
// usage: node build_cast.mjs [webDir=web] [toon.ts path=web/toon.ts]
import fs from 'fs'; import path from 'path'; import module from 'module';
const web = path.resolve(process.argv[2] || 'web'), ts = path.resolve(process.argv[3] || path.join(web, 'toon.ts'));
if (!module.stripTypeScriptTypes) { console.error('Node 22.6+ is needed (module.stripTypeScriptTypes).'); process.exit(1); }
process.removeAllListeners('warning');
const base = module.stripTypeScriptTypes(fs.readFileSync(ts, 'utf8'), { mode: 'transform' });
fs.writeFileSync(path.join(web, 'toonbase.js'), base);
fs.writeFileSync(path.join(web, 'toon.js'), base + '\n' + fs.readFileSync(path.join(web, 'cast.js'), 'utf8'));
console.log('web/toon.js rebuilt');
