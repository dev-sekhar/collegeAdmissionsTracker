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
  const withSource = sourceUrl => JSON.stringify({...edits, scopes:[{...scope, dates:[{...item,sourceUrl}]}]});
  assert.equal(validOverview(withSource('https://www.monash.edu/guide.pdf#page=21')),true);
  assert.equal(validOverview(withSource('javascript:alert(1)')),false);
  assert.equal(validOverview(JSON.stringify({...edits, scopes:[scope,scope]})),false);
  assert.equal(validOverview(JSON.stringify({...edits, scopes:[{...scope, dates:[item,item]}]})),false);
  assert.equal(validOverview(JSON.stringify({...edits, scopes:[{...scope, apply:{type:'direct'}}]})),false);
});

test('Monash Economics shows the applicable English Level 1 and Maths Level 3 tables', () => {
  const monash = catalogue.courses.find(course => course.id === 'programme-58');
  assert.deepEqual(monash.overview.intakes.map(intake => intake.id),['2027-02','2027-07']);
  for (const scope of monash.overview.scopes) {
    const english = scope.prerequisites.find(row => row.title === 'English Level 1');
    const maths = scope.prerequisites.find(row => row.title.startsWith('Maths Level 3'));
    assert.match(english.value,/English B \| \*\*4\*\* \| \*\*3\*\*/);
    assert.match(maths.value,/Interpretations \(AI\) \| . \| \*\*3\*\*/u);
    assert.ok(scope.prerequisites.some(row => row.value.startsWith('31 / 45')));
  }
});
