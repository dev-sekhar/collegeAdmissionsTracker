import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { lstatSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validOverview, overviewLimit } from './overview-schema.mjs';
import { parseDocument } from 'yaml';
import { applyEditorial, editableFields, parseSources, validLink } from './editorial.mjs';

const undoSecret = globalThis[Symbol.for('admissions.yaml.undoSecret')] ??= randomBytes(32);
const signUndo = (id, key, value, previous) => createHmac('sha256', undoSecret)
  .update(JSON.stringify([id, key, value, previous])).digest('hex');

const duration = 5 * 60 * 1000;
const leases = globalThis[Symbol.for('admissions.yaml.leases')] ??= new Map();

export const editorEnabled = () => process.env.ADMISSIONS_YAML_EDITOR === '1' && !process.env.VERCEL;
const dataFolder = () => resolve(process.env.ADMISSIONS_YAML_ROOT || '../../data', 'universities');
const fail = (status, message) => Object.assign(new Error(message), { status });

function fileFor(course) {
  const name = course.yamlFile;
  if (typeof name !== 'string' || !/^[a-z0-9-]+\.yaml$/i.test(name)) throw fail(404, 'Programme YAML unavailable.');
  return resolve(dataFolder(), name);
}

function read(file) {
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.size > 200000) throw fail(409, 'Programme YAML cannot be edited.');
  const source = readFileSync(file, 'utf8');
  const doc = parseDocument(source, { uniqueKeys: true, strict: true });
  if (doc.errors.length) throw fail(409, 'Programme YAML could not be read.');
  return { doc, data: doc.toJS({ maxAliasCount: 0 }), revision: createHash('sha256').update(source).digest('hex') };
}

export function currentCatalogue(catalogue) {
  const live = editorEnabled();
  const files = new Map();
  const hidden = new Map();
  const hiddenCourses = [];
  const universityKey = course => JSON.stringify([course.country, course.u]);
  const courses = catalogue.courses.flatMap(course => {
    const { editorial, yamlFile, ...publicCourse } = course;
    let overrides = editorial;
    if (live) {
      const file = fileFor(course);
      if (!files.has(file)) files.set(file, read(file).data);
      const record = files.get(file).programs.find(p => p.id === course.yamlProgrammeId);
      overrides = record?.editorial;
    }
    const updated = applyEditorial(publicCourse, overrides, catalogue.pathwayLabels);
    if (live && !updated) {
      const hiddenCourse = applyEditorial(publicCourse, { fields:overrides.fields }, catalogue.pathwayLabels);
      hiddenCourses.push({ ...hiddenCourse, hiddenReason:overrides.hiddenReason });
      const key = universityKey(hiddenCourse);
      if (!hidden.has(key)) hidden.set(key, { country:hiddenCourse.country, university:hiddenCourse.u, programmes:[] });
      hidden.get(key).programmes.push({ id:hiddenCourse.id, name:hiddenCourse.n });
    }
    return updated ? [updated] : [];
  });
  const visibleUniversities = new Set(courses.map(universityKey));
  const hiddenUniversities = [...hidden].map(([key, university]) => ({
    ...university, fullyHidden:!visibleUniversities.has(key),
  })).sort((a,b) => a.country.localeCompare(b.country) || a.university.localeCompare(b.university));
  return { ...catalogue, courses, hiddenUniversities, hiddenCourses, catalogueCountries: [...new Set(courses.map(c => c.country))].sort() };
}

export function editProgramme(catalogue, request) {
  const course = catalogue.courses.find(c => c.id === request.id);
  if (!course) throw fail(404, 'Programme unavailable.');
  const file = fileFor(course);
  const now = Date.now();
  const lease = leases.get(file);
  if (lease?.expires <= now) leases.delete(file);
  const active = leases.get(file);
  const unhide = request.action === 'unhide';
  const requiresFreeFile = request.action === 'acquire' || unhide;
  if (requiresFreeFile && active) throw fail(423, 'This YAML file is locked by another user for editing.');
  if (!requiresFreeFile && (!active || active.token !== request.token || active.id !== course.id)) {
    throw fail(409, 'Your edit lock expired. Reopen editing to try again.');
  }
  if (request.action === 'release') {
    leases.delete(file);
    return {};
  }
  if (request.action === 'renew') {
    active.expires = now + duration;
    return {};
  }
  const { doc, data, revision } = read(file);
  const index = data.programs.findIndex(p => p.id === course.yamlProgrammeId);
  const record = data.programs[index];
  if (!record || (!unhide && record.editorial?.hiddenReason)) throw fail(404, 'Programme unavailable.');
  if (unhide && !record.editorial?.hiddenReason) return {};
  if (request.action === 'acquire') {
    const token = randomUUID();
    const current = applyEditorial(course, record.editorial, catalogue.pathwayLabels);
    leases.set(file, { token, revision, id: course.id, expires: now + duration });
    return { token, values: editableFields(current, catalogue.pathwayLabels) };
  }
  if (!['save', 'hide', 'revert', 'unhide'].includes(request.action)) throw fail(400, 'Unknown edit action.');
  if (!unhide && revision !== active.revision) {
    leases.delete(file);
    throw fail(409, 'The YAML changed during editing. Reopen editing to review the latest version.');
  }
  const editorial = { ...record.editorial };
  let undo;
  if (unhide) {
    delete editorial.hiddenReason;
  } else if (request.action === 'hide') {
    const reason = typeof request.reason === 'string' ? request.reason.trim() : '';
    if (!reason || reason.length > 1600) throw fail(400, 'Enter a reason of up to 1,600 characters.');
    editorial.hiddenReason = reason;
  } else if (request.action === 'revert') {
    const { key, value, previous, signature } = request.undo ?? {};
    const allowed = editableFields(course, catalogue.pathwayLabels);
    if (!Object.hasOwn(allowed, key) || typeof value !== 'string' ||
      (previous !== null && (typeof previous !== 'string' || previous.length > (key === 'overview' ? overviewLimit : 4000)))) {
      throw fail(400, 'Invalid change to revert.');
    }
    if (typeof signature !== 'string' || !/^[0-9a-f]{64}$/.test(signature) ||
      !timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(signUndo(course.id, key, value, previous), 'hex'))) {
      throw fail(400, 'Invalid change to revert.');
    }
    if (editorial.fields?.[key] !== value) throw fail(409, 'This field changed since your save. Reload to see the current value.');
    editorial.fields = { ...editorial.fields };
    if (previous === null) delete editorial.fields[key];
    else editorial.fields[key] = previous;
  } else {
    const allowed = editableFields(course, catalogue.pathwayLabels);
    const fields = request.fields;
    if (!fields || Array.isArray(fields) || typeof fields !== 'object') throw fail(400, 'Invalid details.');
    for (const [key, value] of Object.entries(fields)) {
      if (!Object.hasOwn(allowed, key) || typeof value !== 'string' || value.length > (key === 'overview' ? overviewLimit : 4000)) throw fail(400, 'Invalid detail field.');
      if (key === 'overview' && !validOverview(value)) throw fail(400, 'Invalid programme overview.');
      if (key === 'official' && !validLink(value)) throw fail(400, 'Enter an HTTP or HTTPS programme URL.');
      if (key === 'pathway' && !catalogue.pathwayLabels.includes(value)) throw fail(400, 'Choose a listed pathway.');
      if (key === 'country' && !value.trim()) throw fail(400, 'Enter a country of study.');
      if (key === 'sources' && parseSources(value).some(link => !link.label || !validLink(link.url))) {
        throw fail(400, 'Enter each source as a label, a vertical bar, and an HTTP or HTTPS URL.');
      }
    }
    const [change] = Object.entries(fields);
    if (change && Object.keys(fields).length === 1) {
      const [key, value] = change;
      const previous = editorial.fields?.[key] ?? null;
      undo = { key, value, previous, signature: signUndo(course.id, key, value, previous) };
    }
    editorial.fields = { ...editorial.fields, ...fields };
  }
  if (editorial.fields && !Object.keys(editorial.fields).length) delete editorial.fields;
  const path = ['programs', index, 'editorial'];
  if (Object.keys(editorial).length) doc.setIn(path, editorial);
  else doc.deleteIn(path);
  const output = doc.toString();
  if (Buffer.byteLength(output) > 200000) throw fail(400, 'The YAML file would exceed 200 KB.');
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    writeFileSync(temporary, output, { flag: 'wx' });
    renameSync(temporary, file);
  } finally {
    rmSync(temporary, { force: true });
  }
  leases.delete(file);
  return undo ? { undo } : {};
}
