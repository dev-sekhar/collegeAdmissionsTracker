export const storageKeys = {
  fields: 'admissions-atlas.australia-prototype.manual.v1',
  rankings: 'admissions-atlas.rankings.v2',
  legacyRankings: 'admissions-atlas.qs-overrides.v1',
  countries: 'admissions-atlas.collapsed-countries.v1',
};
export function parseRank(raw) {
  const match = String(raw).trim().replace(/^#\s*/, '').replace(/[\u2013\u2014]/g, '-').match(/^(=?)([1-9]\d{0,4})(?:\s*-\s*([1-9]\d{0,4}))?$/);
  if (!match || (match[3] && (match[1] || Number(match[3]) < Number(match[2])))) return null;
  return {label: match[1]+match[2]+(match[3]?'-'+match[3]:''), sort:Number(match[2])};
}
export function safeUrl(raw) {
  try { const u = new URL(raw); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href : ''; } catch { return ''; }
}
export const isQS = rank => rank.provider?.trim().toUpperCase() === 'QS';
export function defaultRankings(name, ranks) {
  return ranks[name] ? [{provider:'QS', label:String(ranks[name][0]), year:2027, url:qsUrl(name,ranks), manual:false,
    scope:name==='University at Buffalo at SIM Global Education'?'Awarding university, not the SIM campus':''}] : [];
}
export function qsUrl(name,ranks) {
  return ranks[name] ? 'https://www.topuniversities.com/universities/'+ranks[name][1] : 'https://www.topuniversities.com/world-university-rankings?search='+encodeURIComponent(name);
}
export function validRank(rank) {
  return rank && typeof rank.provider==='string' && rank.provider.trim() && typeof rank.label==='string' && parseRank(rank.label) && Number.isInteger(rank.year) && rank.year>=1900 && rank.year<=2099;
}
export function rankingsFor(name, ranks, saved={}, legacy={}) {
  const old=legacy[name] && {...legacy[name],provider:'QS',url:qsUrl(name,ranks),manual:true};
  const entries=Array.isArray(saved[name]) ? saved[name].filter(validRank).map(r=>({...r})) : validRank(old)?[old]:[];
  const known=defaultRankings(name,ranks)[0];
  if (known && !entries.some(r=>isQS(r)&&r.year===known.year)) entries.unshift(known);
  return entries.sort((a,b)=>Number(isQS(b))-Number(isQS(a)) || (isQS(a)&&isQS(b)?Number(b.year===2027)-Number(a.year===2027)||b.year-a.year:0));
}
export function filterCourses(courses, filters, combinations=false) {
  const query=filters.query.trim().toLowerCase();
  return courses.filter(c=>(!query||[c.u,c.n,c.country,...c.subjects].join(' ').toLowerCase().includes(query)) &&
    (!filters.country||c.country===filters.country) && (!filters.pathway||String(c.pathway)===filters.pathway) &&
    (combinations ? c.subjects.includes('Economics') && (filters.pair ? filters.pair==='Criminology + Psychology'?Boolean(c.crimPsychTogether):c.subjects.includes(filters.pair) : c.subjects.some(s=>s!=='Economics')) : !filters.subject||c.subjects.includes(filters.subject)));
}
export function displayValue(value) {
  return typeof value!=='string'||!value.trim()||/^(not verified|not confirmed|not inspected|not extracted|not listed|not stated|not available|not provided)\.?$/i.test(value.trim()) ? 'To be verified' : value;
}
export const countLabel = (count, singular, plural = singular + 's') => count + ' ' + (count === 1 ? singular : plural);

export function groupByCountry(courses) {
  const countries = new Map();
  for (const course of courses) {
    if (!countries.has(course.country)) countries.set(course.country, new Map());
    const universities = countries.get(course.country);
    if (!universities.has(course.u)) universities.set(course.u, { country:course.country, name:course.u, courses:[] });
    universities.get(course.u).courses.push(course);
  }
  return countries;
}
export const fieldKey = (course,key) => course.u+'|'+course.n+'|'+key;
