import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';

// One-time, offline migration of the checked-in prototype; never reads browser data.
const html = fs.readFileSync(new URL('../study-australia-prototype.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const prefix = script.slice(0, script.indexOf('let selectedUniversity='));
const functions = [
  script.slice(script.indexOf('function collectDetails('), script.indexOf("let universityView=")),
  script.slice(script.indexOf('const detailSectionTitles='), script.indexOf('function programmeFieldTable(')),
  script.slice(script.indexOf('function facts('), script.indexOf('function renderCountrySummary(')),
].join('\n');
const snapshot = vm.runInNewContext(`${prefix}\nconst pending='To be verified';\n${functions}\nJSON.stringify({courses:courses.map((c,i)=>({...c,id:'programme-'+i,summary:facts(c),groups:detailGroups(c)})),qsRanks,pathwayLabels,catalogueCountries,detailSectionTitles})`, {}, {timeout:10000});
const data = JSON.parse(snapshot);
data.sourceSha256 = crypto.createHash('sha256').update(html).digest('hex');
const root = new URL('../apps/admissions/', import.meta.url);
fs.mkdirSync(new URL('data/', root), {recursive:true});
fs.mkdirSync(new URL('app/', root), {recursive:true});
fs.writeFileSync(new URL('data/catalogue.json', root), JSON.stringify(data,null,2)+'\n');
fs.writeFileSync(new URL('app/globals.css', root), html.match(/<style>([\s\S]*?)<\/style>/)[1]+'\n');
const directories = [...html.matchAll(/<li><a href="([^"]+)"[^>]*>([^<]+)<\/a><\/li>/g)].map(([,url,label])=>({url,label}));
fs.writeFileSync(new URL('data/directories.json', root), JSON.stringify(directories,null,2)+'\n');
console.log(`Preserved ${data.courses.length} programmes across ${data.catalogueCountries.length} countries.`);
