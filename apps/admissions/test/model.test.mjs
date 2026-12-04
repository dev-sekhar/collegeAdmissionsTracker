import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {filterCourses,parseRank,rankingsFor,safeUrl,storageKeys} from '../lib/model.mjs';
const catalogue=JSON.parse(fs.readFileSync(new URL('../data/catalogue.json',import.meta.url)));
const filters={query:'',country:'',subject:'',pair:'',pathway:''};

test('research snapshot identifies its exact source and retains all records',()=>{
 const source=fs.readFileSync(new URL('../../../study-australia-prototype.html',import.meta.url));
 assert.equal(crypto.createHash('sha256').update(source).digest('hex'),catalogue.sourceSha256);
 assert.equal(catalogue.courses.length,60);assert.equal(catalogue.catalogueCountries.length,9);
 assert.equal(new Set(catalogue.courses.map(c=>c.id)).size,60);
 for(const c of catalogue.courses){assert.ok(c.groups.length===5);assert.ok(c.summary.start&&c.summary.end&&c.summary.ib);assert.ok(safeUrl(c.official));}
});
test('Canada filter never includes another country; searches include programme names',()=>{
 const canada=filterCourses(catalogue.courses,{...filters,country:'Canada'});
 assert.ok(canada.some(c=>c.u==='York University'));assert.ok(canada.every(c=>c.country==='Canada'));
 assert.ok(filterCourses(catalogue.courses,{...filters,query:'Bachelor of Economics'}).length>0);
 assert.equal(filterCourses(catalogue.courses,{...filters,query:'no-such-programme-xyz'}).length,0);
});
test('combined-subject selection uses explicit evidence rather than independent subject tags',()=>{
 const result=filterCourses(catalogue.courses,{...filters,pair:'Criminology + Psychology'},true);
 assert.ok(result.length>0);assert.ok(result.every(c=>c.crimPsychTogether));
});
test('ranking ranges and tied ranks sort numerically; legacy entries migrate',()=>{
 assert.equal(parseRank('=68').sort,68);assert.equal(parseRank('801–850').sort,801);assert.equal(parseRank('850-801'),null);
 const result=rankingsFor('Example',{}, {},{Example:{label:'42',year:2027}});
 assert.equal(result[0].provider,'QS');assert.equal(result[0].manual,true);
 assert.equal(safeUrl('javascript:alert(1)'),'');assert.equal(safeUrl('https://user:password@example.com'),'');
 assert.equal(storageKeys.fields,'admissions-atlas.australia-prototype.manual.v1');
});
