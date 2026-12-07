'use client';
import {useEffect,useState} from 'react';
import CountrySummary from './CountrySummary';
import ProgrammeDetails from './ProgrammeDetails';
import ProgrammeEditor from './ProgrammeEditor';
import RankingEditor from './RankingEditor';
import {ExternalLink,SelectField,ViewButton} from './ui';
import {filterCourses,rankingsFor,parseRank,isQS,storageKeys} from '../lib/model.mjs';

const emptyFilters={query:'',country:'',subject:'',pair:'',pathway:''};
const subjects=['Economics','Criminology','Criminal Justice','Psychology','Behavioural Sciences'];
function readStore(key,fallback){try{const parsed=JSON.parse(localStorage.getItem(key));return parsed&&typeof parsed==='object'?parsed:fallback;}catch{return fallback;}}

export default function Explorer({catalogue,directories,editable}) {
  const {courses,catalogueCountries:countries,qsRanks,pathwayLabels,detailSectionTitles}=catalogue;
  const [view,setView]=useState('summary'),[filters,setFilters]=useState(emptyFilters),[summaryCountries,setSummaryCountries]=useState(['Australia']);
  const [selected,setSelected]=useState('University of Sydney'),[universityView,setUniversityView]=useState('overview');
  const [editStatus,setEditStatus]=useState(''),[savedRanks,setSavedRanks]=useState({}),[legacy,setLegacy]=useState({}),[collapsed,setCollapsed]=useState([]),[hydrated,setHydrated]=useState(false),[storageError,setStorageError]=useState('');
  useEffect(()=>{setSavedRanks(readStore(storageKeys.rankings,{}));setLegacy(readStore(storageKeys.legacyRankings,{}));const closed=readStore(storageKeys.countries,[]);setCollapsed(Array.isArray(closed)?closed:[]);setHydrated(true);},[]);
  function persist(key,next,setter){try{localStorage.setItem(key,JSON.stringify(next));setter(next);setStorageError('');return '';}catch{return 'Could not save in this browser. Copy your edits before leaving this page.';}}
  const rankings=name=>rankingsFor(name,qsRanks,savedRanks,legacy);
  const rankNumber=name=>{const rank=rankings(name).find(isQS);return rank?parseRank(rank.label).sort:Infinity;};
  const visible=filterCourses(courses,filters,view==='combinations');
  const names=[...new Set(visible.map(c=>c.u))];
  const bestPathway=name=>Math.min(...visible.filter(c=>c.u===name).map(c=>c.pathway));
  names.sort((a,b)=>(view==='combinations'&&filters.pair==='Criminology + Psychology'?Number(b==='University of Sydney')-Number(a==='University of Sydney'):0)||bestPathway(a)-bestPathway(b)||rankNumber(a)-rankNumber(b)||a.localeCompare(b));
  const current=names.includes(selected)?selected:names[0];
  const programmes=visible.filter(c=>c.u===current).sort((a,b)=>a.pathway-b.pathway);
  function setFilter(key,value){setFilters({...filters,[key]:value});setUniversityView('overview');}
  function toggleCountry(country){const next=collapsed.includes(country)?collapsed.filter(x=>x!==country):[...collapsed,country];setStorageError(persist(storageKeys.countries,next,setCollapsed));}
  return <main><header><div className="eyebrow">ADMISSIONS ATLAS | DATA PREVIEW</div><h1>University admissions explorer</h1><p className="muted">All indexed undergraduate Economics routes are shown unless you filter them. The local catalogue is not a complete worldwide census. Use Programme directories below to look beyond the indexed entries.</p>
    <div className="atlas-views" role="group" aria-label="Programme views">{[['summary','Country summaries'],['all','All programmes'],['combinations','Economics combinations']].map(([key,label])=><ViewButton key={key} active={view===key} onClick={()=>setView(key)}>{label}</ViewButton>)}</div>
    {view!=='summary'?<><p className="muted">{visible.length} programme options shown | {courses.length} total</p>{view==='combinations'?<p className="muted">Compare Economics with another subject, or select Criminology and Psychology together. Results distinguish supported degree structures from plans to confirm.</p>:null}<div className="atlas-filters"><label>Search<input type="search" placeholder="University or programme" value={filters.query} onChange={e=>setFilter('query',e.target.value)}/></label><SelectField label="Country" value={filters.country} onChange={v=>setFilter('country',v)} options={[["","All indexed countries"],...countries.map(c=>[c,c])]}/>{view==='combinations'?<SelectField label="Economics +" value={filters.pair} onChange={v=>setFilter('pair',v)} options={[["","Any secondary subject"],['Criminology + Psychology','Criminology and Psychology together'],...subjects.filter(s=>s!=='Economics').map(s=>[s,s])]}/>:<SelectField label="Subject" value={filters.subject} onChange={v=>setFilter('subject',v)} options={[["","All subjects"],...subjects.map(s=>[s,s])]}/>}<SelectField label="Pathway" value={filters.pathway} onChange={v=>setFilter('pathway',v)} options={[["","All pathways"],...pathwayLabels.map((v,i)=>[String(i),v])]}/></div></>:null}
  </header>
  {view==='summary'?<CountrySummary courses={courses} countries={countries} selected={summaryCountries} onChange={setSummaryCountries} rankings={rankings}/>:<div className="layout"><nav className="country" aria-label="Universities"><h2>Universities</h2><div className="country-tools"><button onClick={()=>setStorageError(persist(storageKeys.countries,countries,setCollapsed))}>Collapse all</button><button onClick={()=>setStorageError(persist(storageKeys.countries,[],setCollapsed))}>Expand all</button></div>{countries.map((country,i)=>{const group=names.filter(name=>visible.some(c=>c.u===name&&c.country===country));return group.length?<section key={country}><h3 className="atlas-group"><button className="country-toggle" aria-expanded={!collapsed.includes(country)} aria-controls={'country-'+i} onClick={()=>toggleCountry(country)}>{country}<span className="country-group-count">{group.length}</span></button></h3><div id={'country-'+i} hidden={collapsed.includes(country)}>{group.map(name=>{const ranks=rankings(name);return <button key={name} className="university" aria-pressed={name===current} title={ranks.map(r=>`${r.provider} #${r.label} (${r.year})`).join('; ')} onClick={()=>{setSelected(name);setUniversityView('overview');}}>{name}{ranks.length?' ('+ranks[0].provider+' #'+ranks[0].label+(ranks.length>1?' +'+(ranks.length-1):'')+')':''}<span className="count">{visible.filter(c=>c.u===name).length}</span></button>;})}</div></section>:null;})}</nav><section className="panel" aria-live="polite">{!current?<h2>No matching programmes</h2>:<><h2>{current}</h2>{hydrated?<RankingEditor key={current} name={current} entries={rankings(current)} ranks={qsRanks} onSave={next=>persist(storageKeys.rankings,{...savedRanks,[current]:next},setSavedRanks)}/>:null}<p className="muted">{programmes[0]?.country}</p><div className="atlas-views" role="group" aria-label="University programme views">{['overview','details'].map(v=><ViewButton key={v} active={universityView===v} onClick={()=>setUniversityView(v)}>{v==='overview'?'Overview':'Further details'}</ViewButton>)}</div><div className="programmes">{programmes.map(course => <ProgrammeEditor key={course.id} course={course} pathwayLabels={pathwayLabels} editable={editable} onStatus={setEditStatus}>
    {(field, actions) => universityView === 'overview'
      ? <article className="programme-overview">
        <h3><button className="name-review" onClick={() => setUniversityView('details')}>{course.n}</button></h3>
        {actions}
        <p className="overview-pathway">{field('pathway','Pathway')}</p>
        <dl className="overview-facts">{[['end','Application deadline'],['ib','Minimum IBDP score']].map(([key,label]) =>
          <div key={key}><dt>{label}</dt><dd>{field(key,label)}</dd></div>)}</dl>
      </article>
      : <ProgrammeDetails course={course} sectionTitles={detailSectionTitles} field={field} actions={actions}/>}
  </ProgrammeEditor>)}</div><p className="note">Intake dates are teaching start dates, not application deadlines. Some listings still refer to 2026. University details take precedence; directory information fills gaps without repeated entries. Missing requirements and dates remain unverified.</p></>}</section></div>}
  {(storageError||editStatus)?<p role="status">{storageError||editStatus}</p>:null}
  <details id="directory-sources" className="panel"><summary>Programme directories and worldwide coverage</summary><p>These external national catalogues and institution registers expand your search beyond indexed entries. They do not import or verify results automatically. WHED lists recognised institutions, not individual degree combinations.</p><ul>{directories.map(d=><li key={d.url}><ExternalLink url={d.url}>{d.label}</ExternalLink></li>)}</ul></details>
  <footer className="muted">Default ranks: QS World University Rankings 2027 · hover over a rank for its edition; ranking edits are saved in this browser.<br/>Research snapshot preserved from the standalone prototype. Reference dates and unverified requirements remain labelled.</footer>
  </main>;
}
