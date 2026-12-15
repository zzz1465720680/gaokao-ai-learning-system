/* Focused lossless migration check against the archived baseline, no digests.
 *
 * js/data/scienceGuides.js is the frozen 680-guide archive from the moment the
 * guides were split into data modules (2026-10-02). It is deliberately never
 * refreshed: it is the "before" side of this comparison, so the split stays
 * verifiable instead of drifting into a self-referential snapshot.
 *
 * Nine physics guides were revised afterwards from PDF notebooks. Those
 * revisions landed in js/data/science-modules/legacy-*.js only, so those nine
 * cannot equal the archive any more. They are listed in KNOWN_REVISIONS with
 * the marker and version each one carries; for them this check asserts the
 * invariants that still matter (identity, field set, example count, recorded
 * revision). Every other guide, and every other top-level field, must stay
 * byte-identical. A revision that is not listed here still fails — that is the
 * point. Adding one means adding one line below, on purpose.
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const text = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const dataset = rel => {
  const context = {window:{}};
  vm.runInNewContext(text(rel), context, {filename:rel});
  return JSON.parse(JSON.stringify(context.window.SCIENCE_GUIDES));
};

// knowledge_id: [revision field recorded on the guide, exact revision version]
const KNOWN_REVISIONS = {
  'PHY-MECH-0004': ['supplement_revision', 'physics-motion-notes-20261008-v1'],
  'PHY-MECH-0041': ['supplement_revision', 'physics-momentum-notes-20261008-v1'],
  'PHY-MECH-0042': ['supplement_revision', 'physics-momentum-notes-20261008-v1'],
  'PHY-EM-0045': ['supplement_revision', 'physics-electric-notes-20261008-v1'],
  'PHY-MECH-0009': ['content_revision', 'physics-notes-force-supplements-20261008'],
  'PHY-EM-0031': ['content_revision', 'physics-pdf-em-20261008-v1'],
  'PHY-EM-0042': ['content_revision', 'physics-pdf-em-20261008-v1'],
  'PHY-EXP-0004': ['content_revision', 'physics-experiment-notes-20261008-v1'],
  'PHY-SYN-0002': ['content_revision', 'physics-notes-force-supplements-20261008'],
  'BIO-CELL-0001': ['content_revision', 'biology-cell-foundations-readability-20261029-v2'],
  'BIO-CELL-0002': ['content_revision', 'biology-prok-euk-viruses-readability-20261029-v2'],
  'BIO-CELL-0003': ['content_revision', 'biology-water-metabolic-adaptation-readability-20261029-v1'],
};

/* Same canonical form and FNV-1a checksum as tools/content_plugins/build.py and
 * js/core/science-guide-modules.js. */
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object')
    return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  return JSON.stringify(value);
}
function fingerprint(value) {
  const raw = canonical(value);
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) hash = Math.imul(hash ^ raw.charCodeAt(i), 16777619) >>> 0;
  return raw.length + ':' + hash.toString(16).padStart(8, '0');
}

const registered = kid => Object.hasOwn(KNOWN_REVISIONS, kid);

/* Recorded per-guide checksums legitimately move with a recorded revision, so
 * they are compared by recomputation instead of by bytes. */
function withoutRecordedChecksums(plugins) {
  const copy = JSON.parse(JSON.stringify(plugins === undefined ? null : plugins));
  if (copy && copy.packages) {
    for (const name of Object.keys(copy.packages)) {
      if (copy.packages[name].guide_fingerprints) copy.packages[name].guide_fingerprints = '(recomputed below)';
    }
  }
  return copy;
}

function verifyRecordedChecksums(current) {
  const packages = (current.content_plugins && current.content_plugins.packages) || {};
  let checked = 0;
  for (const name of Object.keys(packages)) {
    for (const [kid, want] of Object.entries(packages[name].guide_fingerprints || {})) {
      assert.ok(current.guides[kid], `${name}: checksum recorded for missing guide ${kid}`);
      assert.equal(fingerprint(current.guides[kid]), want,
        `${name}: ${kid} checksum does not match the registered content; rebuild that package metadata`);
      checked++;
    }
  }
  return checked;
}

function verifyRecordedRevisions(archive, current, phase) {
  for (const [kid, [field, version]] of Object.entries(KNOWN_REVISIONS)) {
    const before = archive.guides[kid], after = current.guides[kid];
    assert.ok(before, `${kid}: archived baseline has no such guide`);
    assert.ok(after, `${kid}: ${phase} dropped a guide recorded as a known revision`);
    assert.equal(after.subject, before.subject, `${kid}: subject changed by the revision`);
    assert.equal((after.examples || []).length, (before.examples || []).length, `${kid}: example count changed`);
    for (const name of Object.keys(before)) {
      assert.ok(Object.hasOwn(after, name), `${kid}: field ${name} disappeared from the revision`);
    }
    const marker = after[field];
    assert.ok(marker && typeof marker === 'object',
      `${kid}: missing ${field}; if this revision is intentional, record it in KNOWN_REVISIONS`);
    assert.equal(marker.version, version, `${kid}: ${field}.version no longer matches KNOWN_REVISIONS`);
  }
}

function compare(archive, current, phase) {
  assert.deepEqual(Object.keys(current.guides), Object.keys(archive.guides), `${phase}: guide ids or their order changed`);
  const revised = Object.keys(KNOWN_REVISIONS);
  const strict = Object.keys(archive.guides).filter(kid => !registered(kid));
  for (const kid of strict) {
    assert.equal(JSON.stringify(current.guides[kid]), JSON.stringify(archive.guides[kid]),
      `${phase}: ${kid} no longer matches the archived baseline`);
  }
  for (const field of Object.keys(archive)) {
    if (field === 'guides') continue;
    const before = field === 'content_plugins' ? withoutRecordedChecksums(archive[field]) : archive[field];
    const after = field === 'content_plugins' ? withoutRecordedChecksums(current[field]) : current[field];
    assert.equal(JSON.stringify(after), JSON.stringify(before), `${phase}: ${field} no longer matches the archived baseline`);
  }
  verifyRecordedRevisions(archive, current, phase);
  return {revised, strict: strict.length, checksummed: verifyRecordedChecksums(current)};
}

const original = dataset('js/data/scienceGuides.js');
const assembled = dataset('js/data/scienceGuideSeed.js');
const registry = JSON.parse(text('content/science-base-module-registry.json'));
assert.equal(registry.schema, 'science-guide-base-module-registry-1');
let registrations = 0;
for (const row of registry.modules) {
  vm.runInNewContext(text(row.path), {window:{ScienceGuideModules:{registerBase(raw) {
    const payload = JSON.parse(JSON.stringify(raw));
    assert.equal(payload.schema, 'science-guide-base-module-1');
    assert.equal(payload.id, row.id);
    assert.deepEqual(payload.knowledge_ids, row.knowledge_ids);
    assert.deepEqual(Object.keys(payload.guides), row.knowledge_ids);
    for (const kid of row.knowledge_ids) {
      assert.equal(Object.hasOwn(assembled.guides, kid), false, 'duplicate '+kid);
      assembled.guides[kid] = payload.guides[kid];
    }
    registrations++;
  }}}}, {filename:row.path});
}
assert.equal(registrations, registry.modules.length);
assert.equal(Object.keys(assembled.guides).length, registry.guide_count);
const base = compare(original, assembled, 'base modules');

const increments = JSON.parse(text('content/science-module-registry.json'));
for (const row of increments.modules) {
  vm.runInNewContext(text(row.path), {window:{ScienceGuideModules:{register(raw) {
    const payload = JSON.parse(JSON.stringify(raw));
    for (const target of [original, assembled]) {
      Object.assign(target.guides, payload.guides);
      Object.assign(target.meta, payload.meta);
      target.sources.push(...payload.sources);
      target.version = payload.version;
      target[payload.extension] = payload.extension_value;
    }
  }}}}, {filename:row.path});
}
const effective = compare(original, assembled, 'increments');

console.log(`PASS: ${registry.guide_count} legacy guides in ${registrations} modules; ` +
  `${base.strict} keep exact archived content and order; ` +
  `${base.revised.length} recorded physics revisions (${base.revised.join(', ')}) keep identity, field set and marker; ` +
  `${base.checksummed} recorded guide checksums recompute; ` +
  `${Object.keys(assembled.guides).length} effective guides after ${increments.modules.length} increment modules ` +
  `(recheck: ${effective.strict} strict, ${effective.checksummed} checksums).`);
