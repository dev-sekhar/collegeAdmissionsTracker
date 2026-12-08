import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validOverview } from '../lib/overview-schema.mjs';

const catalogue = JSON.parse(readFileSync(new URL('../data/catalogue.generated.json', import.meta.url),'utf8'));

test('overview preserves Adelaide agent guidance and keeps Sydney dates scoped to the matching intake', () => {
  const adelaide = catalogue.courses.find(course => course.id === 'programme-2').overview;
  assert.equal(adelaide.applicationRule.type,'agent');
  assert.deepEqual(adelaide.intakes.map(intake => intake.id),['2027-02','2027-07']);
  assert.ok(adelaide.scopes.every(scope => scope.dates.find(row => row.id === 'application').value === ''));
  const sydney = catalogue.courses.find(course => course.id === 'programme-3').overview;
  assert.deepEqual(sydney.scopes.map(scope => scope.dates.find(row => row.id === 'application').value),['2026-12-01','2027-05-29']);
  assert.deepEqual(sydney.scopes.map(scope => scope.dates.find(row => row.id === 'teaching').value),['2027-02-22','2027-08-02']);
  assert.equal(sydney.schooling,'India');
  assert.equal(sydney.scopes[0].steps.find(row => row.id === 'predicted').status,'Needs review');
  assert.match(sydney.scopes[0].prerequisites.find(row => row.id === 'entrance-exams').value,/No separate entrance examination/);
  assert.match(sydney.scopes[0].evidence.application,/sydney\.edu\.au/);
});

test('overview edit schema accepts scoped rows and rejects unexpected fields and duplicate IDs', () => {
  const item = {id:'application',title:'Apply by',value:'2027-05-29',status:''};
  const scope = {route:'ibdp',intake:'2027-07',dates:[item]};
  const edits = {routes:[],intakes:[],scopes:[scope]};
  assert.equal(validOverview(JSON.stringify(edits)),true);
  assert.equal(validOverview(JSON.stringify({...edits, scopes:[scope,scope]})),false);
  assert.equal(validOverview(JSON.stringify({...edits, scopes:[{...scope, dates:[item,item]}]})),false);
  assert.equal(validOverview(JSON.stringify({...edits, scopes:[{...scope, apply:{type:'direct'}}]})),false);
});
