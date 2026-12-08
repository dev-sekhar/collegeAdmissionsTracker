import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

test('official date refresh preserves programme identity, source and scope across Atlas views', () => {
  const build = spawnSync(process.execPath, ['lib/build-catalogue.mjs'], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8',
  });
  assert.equal(build.status, 0, build.stderr);
  const { courses } = JSON.parse(readFileSync(new URL('../data/catalogue.generated.json', import.meta.url)));
  assert.equal(courses.length, new Set(courses.map(c => c.id)).size);
  assert.ok(courses.length >= 108);
  const course = id => courses.find(c => c.id === id);
  const stage = (row, type, intake) => (intake ? row.overview.scopes.find(x => x.intake === intake) : row.overview.scopes[0]).dates.find(d => d.id === type);
  for (const id of [17, 23, 24, 25, 44, 45, 46, 47, 48]) {
    const row = course('programme-' + id);
    assert.equal(stage(row, 'opening').value, '2026-09-01');
    assert.match(row.summary.start, /12 May.*1 Sep/);
    const early = [46, 47].includes(id);
    assert.equal(stage(row, 'application').value, early ? '2026-10-15' : '2027-01-13');
    assert.match(stage(row, 'application').title, early ? /early deadline.*18:00/ : /equal consideration.*18:00/);
    assert.ok(row.summary.links.some(([label, link]) => label === 'UCAS programme and deadline' && new URL(link).hostname === 'www.ucas.com'));
  }
  assert.match(course('programme-16').summary.end, /minor enrolment/);
  assert.equal(stage(course('programme-16'), 'application').value, '2027-04-01');
  assert.equal(stage(course('programme-55'), 'application').value, '2027-01-15');
  assert.equal(stage(course('programme-40'), 'application', '2027-05').value, '2027-03-29');
  assert.equal(stage(course('programme-40'), 'application', '2027-08').value, '2027-06-28');
  assert.equal(stage(course('nus-economics'), 'application').value, '2027-02-17');
  assert.match(course('programme-42').summary.end, /To be verified/);
  assert.equal(stage(course('programme-42'), 'application').value, '');
});
