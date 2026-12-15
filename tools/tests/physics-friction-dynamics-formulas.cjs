/* All new authored math fragments parsed by the actual bundled KaTeX. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),ctx={};ctx.window=ctx;vm.runInNewContext(fs.readFileSync(path.join(root,'js/data/scienceGuides.js'),'utf8'),ctx);
const katex=require(path.join(root,'assets/vendor/katex/katex.min.js'));
const ids=['PHY-MECH-0009','PHY-MECH-0010','PHY-MECH-0011','PHY-MECH-0012'];let fields=0,fragments=0;
function walk(v){if(typeof v==='string'){fields++;assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v),'no control characters');const matches=[...v.matchAll(/\$([^$]+)\$/g)];for(const m of matches){katex.renderToString(m[1],{throwOnError:true,strict:'error'});fragments++;}assert.equal((v.match(/\$/g)||[]).length,matches.length*2,'balanced math: '+v);}else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')Object.values(v).forEach(walk);}
for(const id of ids)walk(ctx.SCIENCE_GUIDES.guides[id]);walk(JSON.parse(fs.readFileSync(path.join(root,'tools/content/physics_friction_dynamics_figures.json'),'utf8')));assert.ok(fragments>100);console.log(JSON.stringify({suite:'physics-friction-dynamics-formulas',lessons:ids.length,fields,fragments,passed:true}));
