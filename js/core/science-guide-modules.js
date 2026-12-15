/* Maintainer-owned synchronous data assembly. Checksums detect mixed builds;
 * they are not signatures. No module can select code, URLs or storage actions. */
(function (global) {
  'use strict';
  var base = global.SCIENCE_GUIDES, manifest = global.SCIENCE_MODULE_MANIFEST;
  var position = 0, failed = false, staging = base;
  var baseManifest=global.SCIENCE_BASE_MODULE_MANIFEST, basePosition=0, baseReady=!baseManifest;
  var baseStaging=base && Object.assign({},base,{guides:{}});
  var metaKeys = ['lessons','worked_examples','worked_steps','recovery_scope','outline_deepened_ids','static_svg_diagrams'];
  var fields = ['schema','id','knowledge_ids','guides','version','meta','sources','extension','extension_value'];
  var status = global.SCIENCE_GUIDE_MODULE_STATUS = {state:'loading',loaded:0,error:null,firstError:null,errors:[]};
  function canonical(v) {
    return Array.isArray(v) ? '['+v.map(canonical).join(',')+']' : v && typeof v==='object' ? '{'+Object.keys(v).sort().map(function(k){return JSON.stringify(k)+':'+canonical(v[k]);}).join(',')+'}' : JSON.stringify(v);
  }
  var stagingIsolated = false;
  function fingerprint(v) {
    var h = 2166136261 | 0, len = 0;
    var HEX = '0123456789abcdef';
    function feedStr(s) {
      var n = s.length;
      len += n;
      for (var i = 0; i < n; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    }
    function feedJsonStr(s) {
      var n = s.length;
      for (var k = 0; k < n; k++) {
        var cc = s.charCodeAt(k);
        if (cc >= 0xD800 && cc <= 0xDFFF) {
          feedStr(JSON.stringify(s));
          return;
        }
      }
      len += 1;
      h = Math.imul(h ^ 34, 16777619);
      for (var i = 0; i < n; i++) {
        var c = s.charCodeAt(i);
        if (c === 34 || c === 92) {
          len += 2;
          h = Math.imul(h ^ 92, 16777619);
          h = Math.imul(h ^ c, 16777619);
        } else if (c < 32) {
          if (c === 10) { len += 2; h = Math.imul(h ^ 92, 16777619); h = Math.imul(h ^ 110, 16777619); }
          else if (c === 13) { len += 2; h = Math.imul(h ^ 92, 16777619); h = Math.imul(h ^ 114, 16777619); }
          else if (c === 9) { len += 2; h = Math.imul(h ^ 92, 16777619); h = Math.imul(h ^ 116, 16777619); }
          else if (c === 8) { len += 2; h = Math.imul(h ^ 92, 16777619); h = Math.imul(h ^ 98, 16777619); }
          else if (c === 12) { len += 2; h = Math.imul(h ^ 92, 16777619); h = Math.imul(h ^ 102, 16777619); }
          else {
            len += 6;
            h = Math.imul(h ^ 92, 16777619);
            h = Math.imul(h ^ 117, 16777619);
            h = Math.imul(h ^ 48, 16777619);
            h = Math.imul(h ^ 48, 16777619);
            h = Math.imul(h ^ HEX.charCodeAt((c >> 4) & 15), 16777619);
            h = Math.imul(h ^ HEX.charCodeAt(c & 15), 16777619);
          }
        } else {
          len += 1;
          h = Math.imul(h ^ c, 16777619);
        }
      }
      len += 1;
      h = Math.imul(h ^ 34, 16777619);
    }
    function walk(val, inArray) {
      var t = typeof val;
      if (t === 'string') { feedJsonStr(val); return; }
      if (t === 'number') { feedStr(Number.isFinite(val) ? String(val) : 'null'); return; }
      if (t === 'boolean') { feedStr(val ? 'true' : 'false'); return; }
      if (val === null) { feedStr('null'); return; }
      if (val === undefined) { if (!inArray) feedStr('undefined'); return; }
      if (Array.isArray(val)) {
        len += 1; h = Math.imul(h ^ 91, 16777619);
        for (var i = 0; i < val.length; i++) {
          if (i > 0) { len += 1; h = Math.imul(h ^ 44, 16777619); }
          walk(val[i], true);
        }
        len += 1; h = Math.imul(h ^ 93, 16777619);
        return;
      }
      if (t === 'object') {
        len += 1; h = Math.imul(h ^ 123, 16777619);
        var ks = Object.keys(val).sort();
        for (var j = 0; j < ks.length; j++) {
          if (j > 0) { len += 1; h = Math.imul(h ^ 44, 16777619); }
          feedJsonStr(ks[j]);
          len += 1; h = Math.imul(h ^ 58, 16777619);
          walk(val[ks[j]], false);
        }
        len += 1; h = Math.imul(h ^ 125, 16777619);
        return;
      }
      var prim = JSON.stringify(val);
      if (prim === undefined) {
        if (!inArray) feedStr('undefined');
      } else {
        feedStr(prim);
      }
    }
    walk(v, false);
    return len + ':' + (h >>> 0).toString(16).padStart(8, '0');
  }
  function same(a,b){
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      for (var i = 0; i < a.length; i++) {
        var x = a[i], y = b[i];
        if (x !== y) {
          if ((x && typeof x === 'object') || (y && typeof y === 'object')) return canonical(a) === canonical(b);
          return false;
        }
      }
      return true;
    }
    return canonical(a)===canonical(b);
  }
  function keys(v,expected){return v && typeof v==='object' && !Array.isArray(v) && same(Object.keys(v).sort(),expected.slice().sort());}
  function need(ok,message){if(!ok)throw new Error(message);}
  function fail(error,phase,failedRow){
    var row=failedRow || (phase==='base' || phase==='finish'&&!baseReady ? baseManifest && baseManifest.modules[basePosition] : manifest && manifest.modules[position]);
    var detail={message:String(error.message||error),phase:phase || 'initialize',module_id:row && row.id || '',
      path:phase ? row && row.path || 'js/core/science-guide-modules-finish.js' : 'js/core/science-guide-modules.js'};
    if(!status.firstError){status.firstError=detail;status.error=detail.message;}
    else if(status.errors.length<12)status.errors.push(detail);
    failed=true;staging=base;status.state='failed';
    global.SCIENCE_GUIDES=base;
    throw new Error('Science guide modules: '+status.error);
  }
  function identity(data){return {version:data.version,meta:data.meta,sources:data.sources,guide_ids:Object.keys(data.guides)};}
  try {
    need(base && base.guides && manifest && manifest.schema==='science-guide-module-runtime-1','missing baseline/manifest');
    need(keys(manifest,['schema','baseline_identity','modules']) && Array.isArray(manifest.modules) && manifest.modules.length>=8,'invalid fixed manifest');
    if(baseReady)need(fingerprint(identity(base))===manifest.baseline_identity,'baseline identity mismatch');
    else {
      need(keys(baseManifest,['schema','seed_path','guide_count','modules']) && baseManifest.schema==='science-guide-base-module-runtime-1' && baseManifest.seed_path==='js/data/scienceGuideSeed.js' && Array.isArray(baseManifest.modules) && baseManifest.modules.length>0 && Object.keys(base.guides).length===0,'invalid base manifest');
      var baseIds=Object.create(null),baseKids=Object.create(null);
      baseManifest.modules.forEach(function(row){
        need(keys(row,['id','path','knowledge_ids']) && /^legacy-science-\d{3}$/.test(row.id) && !baseIds[row.id] && row.path==='js/data/science-modules/'+row.id+'.js' && Array.isArray(row.knowledge_ids) && row.knowledge_ids.length>0,'invalid base row');baseIds[row.id]=true;
        row.knowledge_ids.forEach(function(k){need(typeof k==='string' && !baseKids[k],'duplicate base ID');baseKids[k]=true;});
      });
      need(Object.keys(baseKids).length===baseManifest.guide_count,'base count mismatch');
    }
    var seenIds=Object.create(null),seenKids=Object.create(null),seenExtensions=Object.create(null);
    manifest.modules.forEach(function(row){
      need(keys(row,['id','knowledge_ids','extension','path','recovery_scope_suffix','fingerprint']),'unknown manifest capability');
      need(typeof row.id==='string' && !seenIds[row.id] && row.path==='js/data/science-modules/'+row.id+'.js','duplicate/invalid module identity');
      need(Array.isArray(row.knowledge_ids) && row.knowledge_ids.length>0 && typeof row.fingerprint==='string' && typeof row.recovery_scope_suffix==='string','invalid module declaration');
      need(/^[a-z][a-z0-9_]*_extension$/.test(row.extension) && !seenExtensions[row.extension] && !Object.prototype.hasOwnProperty.call(base,row.extension),'extension collision');
      seenIds[row.id]=true;seenExtensions[row.extension]=true;
      row.knowledge_ids.forEach(function(kid){need(/^(BIO|PHY|MATH|CHEM)-[A-Z0-9]+-\d{4}$/.test(kid) && !seenKids[kid] && !Object.prototype.hasOwnProperty.call(base.guides,kid),'guide collision');seenKids[kid]=true;});
    });
  } catch(error) { fail(error); }
  global.ScienceGuideModules = Object.freeze({
    registerBase:function(p){
      try {
        need(!failed && !baseReady && status.state==='loading','base registration closed');
        var row=baseManifest.modules[basePosition];
        need(row && keys(p,['schema','id','knowledge_ids','guides']) && p.schema==='science-guide-base-module-1' && p.id===row.id && same(p.knowledge_ids,row.knowledge_ids) && keys(p.guides,row.knowledge_ids) && same(Object.keys(p.guides),row.knowledge_ids),'base identity/order mismatch');
        row.knowledge_ids.forEach(function(k){need(!Object.prototype.hasOwnProperty.call(baseStaging.guides,k) && p.guides[k] && (!p.guides[k].knowledge_id || p.guides[k].knowledge_id===k),'base guide collision/identity');baseStaging.guides[k]=p.guides[k];});
        basePosition++;
        if(basePosition===baseManifest.modules.length){
          need(Object.keys(baseStaging.guides).length===baseManifest.guide_count && fingerprint(identity(baseStaging))===manifest.baseline_identity,'base identity mismatch');
          base=baseStaging;staging=base;baseReady=true;global.SCIENCE_GUIDES=base;
        }
      } catch(error){fail(error,'base',row);}
    },
    register:function(p){
      try {
        need(!failed && baseReady && status.state==='loading','registration is closed');
        var row=manifest.modules[position];need(row,'unexpected extra module');
        need(keys(p,fields) && p.schema==='science-guide-data-module-1','unknown data capability');
        need(p.id===row.id && same(p.knowledge_ids,row.knowledge_ids) && p.extension===row.extension,'module identity/order mismatch');
        need(fingerprint(p)===row.fingerprint,'module checksum mismatch');
        need(keys(p.guides,row.knowledge_ids) && same(Object.keys(p.guides),row.knowledge_ids),'missing/reordered guide');
        need(keys(p.meta,metaKeys) && Array.isArray(p.sources) && p.sources.length===1,'metadata/source capability');
        need(!Object.prototype.hasOwnProperty.call(staging,p.extension),'extension overwrite');
        var ext=p.extension_value, nExamples=0,nSteps=0;
        row.knowledge_ids.forEach(function(kid){
          need(!Object.prototype.hasOwnProperty.call(staging.guides,kid),'guide overwrite');
          p.guides[kid].examples.forEach(function(example){nExamples++;nSteps+=example.steps.length;});
        });
        need(same(ext.knowledge_ids,row.knowledge_ids) && p.version===staging.version+'+'+ext.version,'version/extension mismatch');
        need(p.meta.lessons===staging.meta.lessons+row.knowledge_ids.length && p.meta.worked_examples===staging.meta.worked_examples+nExamples && p.meta.worked_steps===staging.meta.worked_steps+nSteps,'count mismatch');
        need(same(p.meta.outline_deepened_ids,staging.meta.outline_deepened_ids.concat(row.knowledge_ids)),'outline mismatch');
        need(p.meta.recovery_scope===staging.meta.recovery_scope+row.recovery_scope_suffix && p.meta.static_svg_diagrams===staging.meta.static_svg_diagrams+ext.static_svg_diagrams,'metadata mismatch');
        // Nothing becomes public until the complete ordered inventory finishes.
        if (!stagingIsolated) {
          staging = Object.assign({}, staging);
          staging.guides = Object.assign({}, staging.guides);
          staging.meta = Object.assign({}, staging.meta);
          staging.sources = staging.sources.slice();
          stagingIsolated = true;
        }
        Object.assign(staging.guides, p.guides);
        Object.assign(staging.meta, p.meta);
        staging.sources.push(p.sources[0]);
        staging.version = p.version;
        staging[p.extension] = ext;
        position++;status.loaded=position;
      } catch(error) { fail(error,'extension',row); }
    },
    finish:function(){
      try {
        need(!failed && baseReady && status.state==='loading' && position===manifest.modules.length,'incomplete/failed module inventory');
        global.SCIENCE_GUIDES=staging;status.state='ready';
      } catch(error) { fail(error,'finish'); }
    }
  });
})(window);
