'use client';
import {useEffect,useState} from 'react';
import CountrySummary from './CountrySummary';
import HiddenProgrammes from './HiddenProgrammes';
import HiddenProgrammeDetails from './HiddenProgrammeDetails';
import ProgrammeDetails from './ProgrammeDetails';
import ProgrammeEditor from './ProgrammeEditor';
import ProgrammeOverview from './ProgrammeOverview';
import RankingEditor from './RankingEditor';
import {ExternalLink,SelectField,ViewButton} from './ui';
import {countLabel,groupByCountry,filterCourses,rankingsFor,parseRank,isQS,storageKeys} from '../lib/model.mjs';

const emptyFilters={query:'',country:'',subject:'',pair:'',pathway:''};
const universityKey = ({country,name}) => JSON.stringify([country,name]);
const subjects=['Economics','Criminology','Criminal Justice','Psychology','Behavioural Sciences'];
function readStore(key,fallback){try{const parsed=JSON.parse(localStorage.getItem(key));return parsed&&typeof parsed==='object'?parsed:fallback;}catch{return fallback;}}

export default function Explorer({catalogue,directories,editable}) {
  const {courses,catalogueCountries:countries,qsRanks,pathwayLabels,detailSectionTitles}=catalogue;
  const [view,setView]=useState('summary'),[filters,setFilters]=useState(emptyFilters),[summaryCountries,setSummaryCountries]=useState(['Australia']);
  const [selected,setSelected]=useState(universityKey({country:'Australia',name:'University of Sydney'})),[universityView,setUniversityView]=useState('overview');
  const [selectedHidden,setSelectedHidden]=useState(null);
  const hiddenCourse = editable ? catalogue.hiddenCourses?.find(course => course.id === selectedHidden) : null;
  const [editStatus,setEditStatus]=useState(''),[savedRanks,setSavedRanks]=useState({}),[legacy,setLegacy]=useState({}),[collapsed,setCollapsed]=useState([]),[hydrated,setHydrated]=useState(false),[storageError,setStorageError]=useState('');
  useEffect(()=>{setSavedRanks(readStore(storageKeys.rankings,{}));setLegacy(readStore(storageKeys.legacyRankings,{}));const closed=readStore(storageKeys.countries,[]);setCollapsed(Array.isArray(closed)?closed:[]);setHydrated(true);},[]);
  function persist(key,next,setter){try{localStorage.setItem(key,JSON.stringify(next));setter(next);setStorageError('');return '';}catch{return 'Could not save in this browser. Copy your edits before leaving this page.';}}
  const rankings=name=>rankingsFor(name,qsRanks,savedRanks,legacy);
  const rankNumber=name=>{const rank=rankings(name).find(isQS);return rank?parseRank(rank.label).sort:Infinity;};
  const visible=filterCourses(courses,filters,view==='combinations');
  const groups = groupByCountry(visible);
  const universities = [...groups.values()].flatMap(group => [...group.values()]);
  const bestPathway = university => Math.min(...university.courses.map(course => course.pathway));
  const preferSydney = view === 'combinations' && filters.pair === 'Criminology + Psychology';
  universities.sort((a,b) => (preferSydney ? Number(b.name === 'University of Sydney') - Number(a.name === 'University of Sydney') : 0)
    || bestPathway(a) - bestPathway(b) || rankNumber(a.name) - rankNumber(b.name) || a.name.localeCompare(b.name));
  const selectedUniversity = universities.find(university => universityKey(university) === selected) ?? universities[0];
  const current = selectedUniversity?.name;
  const programmes = [...(selectedUniversity?.courses ?? [])].sort((a,b) => a.pathway - b.pathway);
  function setFilter(key,value){setFilters({...filters,[key]:value});setUniversityView('overview');}
  function toggleCountry(country){const next=collapsed.includes(country)?collapsed.filter(x=>x!==country):[...collapsed,country];setStorageError(persist(storageKeys.countries,next,setCollapsed));}
  return <main><header><div className="eyebrow">ADMISSIONS ATLAS | DATA PREVIEW</div><h1>University admissions explorer</h1><p className="muted">All indexed undergraduate Economics routes are shown unless you filter them. The local catalogue is not a complete worldwide census. Use Programme directories below to look beyond the indexed entries.</p>
    <div className="atlas-views" role="group" aria-label="Programme views">{[['summary','Country summaries'],['all','All programmes'],['combinations','Economics combinations']].map(([key,label])=><ViewButton key={key} active={view===key} onClick={()=>setView(key)}>{label}</ViewButton>)}</div>
    {view!=='summary'?<><p className="muted">{countLabel(universities.length,'university','universities')} · {countLabel(visible.length,'programme')}{visible.length !== courses.length ? ' shown of ' + courses.length + ' available' : ''}</p>{view==='combinations'?<p className="muted">Compare Economics with another subject, or select Criminology and Psychology together. Results distinguish supported degree structures from plans to confirm.</p>:null}<div className="atlas-filters"><label>Search<input type="search" placeholder="University or programme" value={filters.query} onChange={e=>setFilter('query',e.target.value)}/></label><SelectField label="Country" value={filters.country} onChange={v=>setFilter('country',v)} options={[["","All indexed countries"],...countries.map(c=>[c,c])]}/>{view==='combinations'?<SelectField label="Economics +" value={filters.pair} onChange={v=>setFilter('pair',v)} options={[["","Any secondary subject"],['Criminology + Psychology','Criminology and Psychology together'],...subjects.filter(s=>s!=='Economics').map(s=>[s,s])]}/>:<SelectField label="Subject" value={filters.subject} onChange={v=>setFilter('subject',v)} options={[["","All subjects"],...subjects.map(s=>[s,s])]}/>}<SelectField label="Pathway" value={filters.pathway} onChange={v=>setFilter('pathway',v)} options={[["","All pathways"],...pathwayLabels.map((v,i)=>[String(i),v])]}/></div></>:null}
  </header>
  {view==='summary'?<CountrySummary courses={courses} countries={countries} selected={summaryCountries} onChange={setSummaryCountries} rankings={rankings}/>:<div className="layout"><aside className="university-sidebar"><nav className="country" aria-label="Universities"><h2>Universities</h2><div className="country-tools"><button onClick={()=>setStorageError(persist(storageKeys.countries,countries,setCollapsed))}>Collapse all</button><button onClick={()=>setStorageError(persist(storageKeys.countries,[],setCollapsed))}>Expand all</button></div>{countries.map((country,i)=>{const group=universities.filter(university=>university.country===country);return group.length?<section key={country}><h3 className="atlas-group"><button className="country-toggle" aria-expanded={!collapsed.includes(country)} aria-controls={'country-'+i} onClick={()=>toggleCountry(country)}>{country}<span className="country-group-count">{countLabel(group.length,'university','universities')}</span></button></h3><div id={'country-'+i} hidden={collapsed.includes(country)}>{group.map(university=>{const {name}=university;const key=universityKey(university);const ranks=rankings(name);return <button key={key} className="university" aria-pressed={university===selectedUniversity} title={ranks.map(r=>`${r.provider} #${r.label} (${r.year})`).join('; ')} onClick={()=>{setSelectedHidden(null);setSelected(key);setUniversityView('overview');}}>{name}{ranks.length?' ('+ranks[0].provider+' #'+ranks[0].label+(ranks.length>1?' +'+(ranks.length-1):'')+')':''}<span className="count">{countLabel(university.courses.length,'programme')}</span></button>;})}</div></section>:null;})}</nav>{editable && <HiddenProgrammes universities={catalogue.hiddenUniversities} selected={selectedHidden} onSelect={setSelectedHidden}/>}</aside><section className="panel" aria-live="polite">{hiddenCourse?<HiddenProgrammeDetails key={hiddenCourse.id} course={hiddenCourse}
    sectionTitles={detailSectionTitles} pathwayLabels={pathwayLabels}
    onRestore={() => {
      setSelectedHidden(null);
      setView('all');
      setFilters(emptyFilters);
      setSelected(universityKey({country:hiddenCourse.country,name:hiddenCourse.u}));
      setUniversityView('overview');
      setEditStatus('Programme restored to the catalogue.');
    }}/>:!current?<h2>No matching programmes</h2>:<><h2>{current}</h2>{hydrated?<RankingEditor key={current} name={current} entries={rankings(current)} ranks={qsRanks} onSave={next=>persist(storageKeys.rankings,{...savedRanks,[current]:next},setSavedRanks)}/>:null}<p className="muted">{programmes[0]?.country}</p><div className="atlas-views" role="group" aria-label="University programme views">{['overview','details'].map(v=><ViewButton key={v} active={universityView===v} onClick={()=>setUniversityView(v)}>{v==='overview'?'Overview':'Further details'}</ViewButton>)}</div><div className="programmes">{programmes.map(course => <ProgrammeEditor key={course.id} course={course} pathwayLabels={pathwayLabels} editable={editable} overviewVisible={universityView === 'overview'} onStatus={setEditStatus}>
    {(field, actions, editor, hideControl) => universityView === 'overview'
      ? <ProgrammeOverview course={course} editor={editor} actions={actions} hideControl={hideControl} onDetails={() => setUniversityView('details')}/>
      : <ProgrammeDetails course={course} sectionTitles={detailSectionTitles} field={field} actions={actions} hideControl={hideControl}/>}
  </ProgrammeEditor>)}</div><p className="note">Intake dates are teaching start dates, not application deadlines. Some listings still refer to 2026. University details take precedence; directory information fills gaps without repeated entries. Missing requirements and dates remain unverified.</p></>}</section></div>}
  {(storageError||editStatus)?<p role="status">{storageError||editStatus}</p>:null}
  <details id="directory-sources" className="panel"><summary>Programme directories and worldwide coverage</summary><p>These external national catalogues and institution registers expand your search beyond indexed entries. They do not import or verify results automatically. WHED lists recognised institutions, not individual degree combinations.</p><ul>{directories.map(d=><li key={d.url}><ExternalLink url={d.url}>{d.label}</ExternalLink></li>)}</ul></details>
  <footer className="muted">Default ranks: QS World University Rankings 2027 · hover over a rank for its edition; ranking edits are saved in this browser.<br/>Research snapshot preserved from the standalone prototype. Reference dates and unverified requirements remain labelled.</footer>
  </main>;
}
