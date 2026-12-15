// Read archived pre-change JavaScript in memory; never restore over working files.
const fs=require('node:fs');
const path=require('node:path');
const runtime=require('./runtime.cjs');
const sourceMap=JSON.parse(fs.readFileSync(path.join(runtime.out,'baseline-sources.json'),'utf8'));
module.exports={...runtime,makeRuntime:()=>runtime.makeRuntime(sourceMap)};
