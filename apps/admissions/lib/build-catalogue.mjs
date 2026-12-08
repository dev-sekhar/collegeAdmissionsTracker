import { readdir, readFile, writeFile, rename } from 'node:fs/promises';
import { parseDocument } from 'yaml';
import { parseMarkdownTable } from './field-format.mjs';
import { buildOverview } from './build-overview.mjs';
import { compileCatalogue, intakeLabel, statusLabels } from '../../../src/catalogue-model.js';

const universityFiles = new Map();

async function documents(folder, indexFiles = false) {
  const entries = await readdir(folder, { withFileTypes: true });
  const result = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const file = new URL(encodeURIComponent(entry.name), folder);
    if (entry.isSymbolicLink()) throw new Error('Catalogue symlinks are not supported');
    if (entry.isDirectory()) result.push(...await documents(new URL(file.href + '/'), indexFiles));
    else if (/\.ya?ml$/i.test(entry.name)) {
      const source = await readFile(file, 'utf8');
      if (Buffer.byteLength(source) > 200000) throw new Error(file.pathname + ': file exceeds 200 KB');
      const document = parseDocument(source, { uniqueKeys: true, strict: true });
      if (document.errors.length) throw new Error(file.pathname + ': ' + document.errors[0].message);
      const data = document.toJS({ maxAliasCount: 0 });
      if (indexFiles) universityFiles.set(data.id, entry.name);
      result.push(data);
    }
  }
  return result;
}

const dataRoot = new URL('../../../data/', import.meta.url);
const input = await Promise.all(['universities', 'admissions', 'applicant-rules', 'admission-details']
  .map(name => documents(new URL(name + '/', dataRoot), name === 'universities')));
const yaml = compileCatalogue(...input);
const snapshot = JSON.parse(await readFile(new URL('../data/catalogue.json', import.meta.url), 'utf8'));
const normalizeUrl = url => url ? new URL(url).origin + new URL(url).pathname.replace(/\/$/, '') : '';
const sourceProgrammeIds = new Set();

for (const programme of yaml.programs.filter(p => p.degree === 'Bachelor’s')) {
  const university = yaml.universities.find(u => u.id === programme.universityId);
  const details = yaml.admissionDetails.find(d => d.programIds.includes(programme.id));
  const cycles = yaml.admissions.filter(a => a.programId === programme.id && a.dataType === 'real');
  if (!cycles.length) continue;
  const sources = new Map();
  const requirements = (details?.requirements ?? []).map(r => [r.label, parseMarkdownTable(r.text) ? r.text : r.text + ' (' + r.status + ')', 'YAML']);
  for (const source of details?.sources ?? []) sources.set(source.url, 'Requirements source · ' + source.checkedAt);
  const stages = [];
  const summaryDates = { opening: [], application: [] };
  for (const cycle of cycles) {
    const intake = intakeLabel(cycle.intake);
    for (const source of cycle.sources) sources.set(source.url, 'Admissions source · ' + source.checkedAt);
    for (const route of cycle.routes) {
      for (const stage of route.stages) {
        const label = intake + ' · ' + route.label + ' · ' + stage.type;
        const deadline = stage.deadline;
        const value = deadline?.date ?? (deadline?.start ? deadline.start + ' – ' + deadline.end : deadline?.rule);
        const wording = [value, statusLabels[stage.status], stage.wording].filter(Boolean).join(' · ');
        stages.push([label, wording, 'YAML']);
        if (value && stage.status === 'verified' && summaryDates[stage.type]) summaryDates[stage.type].push(intake + ' · ' + route.label + ': ' + value);
      }
    }
  }
  const links = [...sources].map(([url, label]) => ({ url, label }));
  const key = normalizeUrl(programme.url);
  const matches = snapshot.courses.filter(c => c.country === university.country && key && normalizeUrl(c.official) === key && c.n.toLowerCase() === programme.name.toLowerCase());
  const existing = snapshot.courses.find(c => c.id === programme.id) ??
    (matches.length === 1 && !matches[0].yamlProgrammeId ? matches[0] : null);
  const course = existing ?? {
    id: programme.id, u: university.name, n: programme.name, country: university.country,
    s: university.city, d: 'Duration to be verified', pathway: 1,
    subjects: [], official: programme.url, groups: [[], [], [], [], []],
    universityDetails: { fields: [], checked: details?.sources[0]?.checkedAt },
    summary: { start: 'To be verified', end: 'To be verified', ib: 'To be verified', links: [] },
  };
  course.yamlProgrammeId = programme.id;
  course.yamlFile = universityFiles.get(programme.universityId);
  if (programme.editorial) course.editorial = programme.editorial;
  course.overview = buildOverview(programme, details, cycles, course);
  sourceProgrammeIds.add(programme.id);
  if (existing && programme.id === existing.id) {
    Object.assign(course, { u: university.name, n: programme.name, country: university.country,
      official: programme.url, subjects: programme.subjects });
  }
  course.subjects = [...new Set([...course.subjects, ...programme.subjects])];
  if (programme.notes) course.groups[0].push(['Programme notes (YAML)', programme.notes, 'YAML']);
  if (programme.teachingLanguages) course.groups[0].push(['Teaching languages (YAML)', programme.teachingLanguages.join(', '), 'YAML']);
  course.groups[1].push(...stages);
  for (const requirement of requirements) {
    const [label, value] = requirement;
    const original = course.groups.flat().find(row => row[0] === label);
    if (programme.id === course.id && existing && original) {
      // Preserve the original section and field key used for saved browser edits.
      const raw = details.requirements.find(row => row.label === label).text;
      if (original[1] !== raw) original[1] = value;
    } else {
      course.groups[2].push(requirement);
    }
  }
  course.relatedLinks = [...(course.relatedLinks ?? []), ...links];
  if (programme.id === 'programme-3') {
    course.summary.start = summaryDates.opening.join('; ') || course.summary.start;
    course.summary.end = (details?.requirements.find(item => item.label === 'Application deadline (summary)')?.text) || course.summary.end;
    course.summary.links = [...course.summary.links, ...links.map(({ label, url }) => [label, url])]
      .filter((item,index,all) => all.findIndex(other => other[1] === item[1]) === index);
  }
  const publishedIb = details?.requirements.find(item => item.label === 'Minimum IBDP score' && item.status === 'extracted');
  if (publishedIb && course.summary.ib === 'To be verified') course.summary.ib = publishedIb.text;
  if (!existing) {
    course.summary.start = summaryDates.opening.join('; ') || course.summary.start;
    course.summary.end = summaryDates.application.join('; ') || course.summary.end;
    course.summary.links = links.map(({ label, url }) => [label, url]);
    snapshot.courses.push(course);
  }
  const rank = university.qsRanking;
  if (rank?.status === 'verified' && rank.edition === 2027 && !snapshot.qsRanks[course.u]) {
    const slug = new URL(rank.url).pathname.match(/^\/universities\/([^/]+)\/?$/)?.[1];
    if (slug) snapshot.qsRanks[course.u] = [rank.rank, slug];
  }
}

if (snapshot.courses.some(course => !course.yamlProgrammeId) || sourceProgrammeIds.size !== snapshot.courses.length) {
  throw new Error('Each explorer programme must have one validated YAML programme record.');
}
snapshot.catalogueCountries = [...new Set(snapshot.courses.map(c => c.country))].sort();
const destination = new URL('../data/catalogue.generated.json', import.meta.url);
const temporary = new URL(destination.href + '.tmp');
await writeFile(temporary, JSON.stringify(snapshot));
await rename(temporary, destination);
console.log(`Prepared ${snapshot.courses.length} programmes, including ${snapshot.courses.filter(c => c.yamlProgrammeId).length} backed by existing YAML.`);
