export function detailKey(section, index, label) {
  return `row:${section}:${index}:${label}`;
}

export const metadataFields = [
  ['country', 'Country of study'], ['s', 'Campus or location'], ['d', 'Duration'],
  ['mode', 'Study mode'], ['pathway', 'Pathway'], ['subjects', 'Subjects'],
  ['crimPsychTogether', 'Combination notes'], ['official', 'University programme URL'],
  ['start', 'Application start date'], ['end', 'Application deadline'], ['ib', 'Minimum IBDP score'],
  ['sources', 'Source links, one per line (label | URL)'],
];

export function editableFields(course, pathwayLabels) {
  const values = {
    ...course, ...course.summary, mode: course.mode ?? 'Full-time',
    pathway: pathwayLabels[course.pathway], subjects: course.subjects.join(', '),
    sources: sourceLinks(course).map(({ label, url }) => `${label} | ${url}`).join('\n'),
  };
  return Object.fromEntries([
    ...(course.overview ? [['overview', course.overviewEdit ?? '']] : []),
    ...metadataFields.map(([key]) => [key, values[key] ?? '']),
    ...course.groups.slice(0, 4).flatMap((rows, section) =>
      rows.map(([label, value], index) => [detailKey(section, index, label), String(value ?? '')])),
  ]);
}

export function sourceLinks(course) {
  return (course.editorialSources ?? [
    ...(course.path ? [{ url: 'https://search.studyaustralia.gov.au' + course.path, label: 'Study Australia' }] : []),
    ...(course.relatedLinks ?? []),
    ...course.summary.links.map(([label, url]) => ({ label, url })),
  ]).filter(({url}, index, list) => url && list.findIndex(link => link.url === url) === index);
}

export function validLink(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function parseSources(value) {
  return value.split('\n').filter(line => line.trim()).map(line => {
    const split = line.lastIndexOf('|');
    return { label: line.slice(0, split).trim(), url: split < 0 ? '' : line.slice(split + 1).trim() };
  });
}

export function applyEditorial(course, editorial, pathwayLabels) {
  if (editorial?.hiddenReason) return null;
  const fields = editorial?.fields;
  if (!fields) return course;
  const updated = { ...course, summary: { ...course.summary }, editorialFields: Object.keys(fields) };
  for (const key of ['country', 's', 'd', 'mode', 'crimPsychTogether', 'official']) {
    if (Object.hasOwn(fields, key)) updated[key] = fields[key];
  }
  if (Object.hasOwn(fields, 'subjects')) updated.subjects = fields.subjects.split(',').map(s => s.trim()).filter(Boolean);
  if (pathwayLabels.includes(fields.pathway)) updated.pathway = pathwayLabels.indexOf(fields.pathway);
  if (Object.hasOwn(fields, 'sources')) {
    updated.editorialSources = parseSources(fields.sources);
    updated.summary.links = updated.editorialSources.map(({label,url}) => [label,url]);
  }
  for (const key of ['start', 'end', 'ib']) {
    if (Object.hasOwn(fields, key)) updated.summary[key] = fields[key];
  }
  if (fields.overview) updated.overviewEdit = fields.overview;
  updated.groups = course.groups.map((rows, section) => rows.map(([label, value, source], index) =>
    [label, fields[detailKey(section, index, label)] ?? value, source]));
  return updated;
}
