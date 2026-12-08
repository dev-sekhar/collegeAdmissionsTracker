import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';
import { currentCatalogue, editProgramme } from '../lib/yaml-editor.mjs';

test('shared YAML lock, durable edits and hiding preserve both programme records', () => {
  const root = mkdtempSync(join(tmpdir(), 'atlas-editor-'));
  const oldRoot = process.env.ADMISSIONS_YAML_ROOT;
  const oldEnabled = process.env.ADMISSIONS_YAML_EDITOR;
  process.env.ADMISSIONS_YAML_ROOT = root;
  process.env.ADMISSIONS_YAML_EDITOR = '1';
  try {
    const folder = join(root, 'universities');
    mkdirSync(folder);
    const file = join(folder, 'test.yaml');
    writeFileSync(file, 'programs:\n  - id: demo-first\n    name: First\n  - id: demo-second\n    name: Second\n');
    const catalogue = {
      pathwayLabels: ['Direct'],
      courses: ['first', 'second'].map(id => ({
        id, yamlProgrammeId: 'demo-' + id, yamlFile: 'test.yaml', country: 'Australia', u: 'Sample University',
        n: id, pathway: 0, subjects: ['Economics'], groups: [[], [], [], [], []],
        summary: { links: [], end: 'To be verified' }, overview: { routes: [], intakes: [], scopes: [] },
      })),
    };
    const edit = (id, action, payload) => editProgramme(catalogue, {id, action, ...payload});
    const first = edit('first', 'acquire');
    assert.throws(() => edit('second', 'acquire'), {status: 423});
    assert.throws(() => edit('second', 'release', {token: first.token}), {status: 409});
    assert.throws(() => edit('first', 'save', {token: first.token, fields: {n:'Renamed'}}), {status: 400});
    const change = edit('first', 'save', {token: first.token, fields: {end:'15 January 2028'}});
    const undoLock = edit('first', 'acquire');
    assert.throws(() => edit('first', 'revert', {
      token: undoLock.token, undo: {...change.undo, previous: 'tampered'},
    }), {status: 400});
    edit('first', 'revert', {token: undoLock.token, undo: change.undo});
    assert.equal(currentCatalogue(catalogue).courses[0].summary.end, 'To be verified');
    const editAgain = edit('first', 'acquire');
    edit('first', 'save', {token: editAgain.token, fields: {end:'15 January 2028'}});
    assert.equal(currentCatalogue(catalogue).courses[0].summary.end, '15 January 2028');
    assert.equal(currentCatalogue(catalogue).courses[0].n, 'first');
    const overviewLock = edit('first', 'acquire');
    const overview = JSON.stringify({ routes:[{id:'ibdp',label:'IBDP'}], intakes:[], scopes:[] });
    const overviewChange = edit('first', 'save', {token:overviewLock.token,fields:{overview}});
    assert.equal(currentCatalogue(catalogue).courses[0].overviewEdit,overview);
    const revertOverview = edit('first', 'acquire');
    edit('first', 'revert', {token:revertOverview.token,undo:overviewChange.undo});
    assert.equal(currentCatalogue(catalogue).courses[0].overviewEdit,undefined);
    const second = edit('second', 'acquire');
    assert.throws(() => edit('second', 'hide', {token:second.token, reason:'   '}), {status: 400});
    edit('second', 'hide', {token:second.token, reason:'Requires a completed degree'});
    assert.deepEqual(currentCatalogue(catalogue).courses.map(c => c.id), ['first']);
    assert.deepEqual(currentCatalogue(catalogue).hiddenUniversities, [{
      country: 'Australia', university: 'Sample University', fullyHidden: false,
      programmes: [{id:'second',name:'second'}],
    }]);
    const {programs} = parse(readFileSync(file, 'utf8'));
    assert.equal(programs[0].editorial.fields.end, '15 January 2028');
    assert.equal(programs[1].name, 'Second');
    assert.equal(programs[1].editorial.hiddenReason, 'Requires a completed degree');
    const next = edit('first', 'acquire');
    edit('first', 'release', {token: next.token});
    assert.throws(() => edit('first', 'renew', {token: next.token}), {status: 409});
    const stale = edit('first', 'acquire');
    writeFileSync(file, readFileSync(file, 'utf8') + '\n# external edit\n');
    assert.throws(() => edit('first', 'save', {token: stale.token, fields: {end:'stale'}}), {status: 409});
    const final = edit('first', 'acquire');
    assert.throws(() => edit('second', 'unhide'), {status:423});
    edit('first', 'hide', {token:final.token, reason:'Also hidden'});
    assert.equal(currentCatalogue(catalogue).hiddenUniversities[0].fullyHidden,true);
    assert.equal(currentCatalogue(catalogue).hiddenCourses[0].summary.end,'15 January 2028');
    assert.equal(currentCatalogue(catalogue).hiddenCourses[0].editorial,undefined);
    assert.equal(currentCatalogue(catalogue).hiddenCourses[0].hiddenReason,'Also hidden');
    edit('first', 'unhide');
    assert.equal(currentCatalogue(catalogue).courses[0].summary.end,'15 January 2028');
    assert.equal(currentCatalogue(catalogue).courses[0].hiddenReason,undefined);
    assert.deepEqual(currentCatalogue(catalogue).hiddenCourses.map(course => course.id),['second']);
    const hideAgain = edit('first', 'acquire');
    edit('first', 'hide', {token:hideAgain.token, reason:'Also hidden'});
    delete process.env.ADMISSIONS_YAML_EDITOR;
    const built = {...catalogue, courses:catalogue.courses.map((course,index) => ({
      ...course, editorial:parse(readFileSync(file,'utf8')).programs[index].editorial,
    }))};
    assert.deepEqual(currentCatalogue(built).courses,[]);
    assert.deepEqual(currentCatalogue(built).hiddenUniversities,[]);
    assert.deepEqual(currentCatalogue(built).hiddenCourses,[]);
  } finally {
    if (oldRoot === undefined) delete process.env.ADMISSIONS_YAML_ROOT;
    else process.env.ADMISSIONS_YAML_ROOT = oldRoot;
    if (oldEnabled === undefined) delete process.env.ADMISSIONS_YAML_EDITOR;
    else process.env.ADMISSIONS_YAML_EDITOR = oldEnabled;
    rmSync(root, { recursive: true, force: true });
  }
});
