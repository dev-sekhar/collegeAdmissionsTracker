'use client';
import {useState} from 'react';
import {ExternalLink} from './ui';
import {parseRank,safeUrl,isQS,qsUrl,defaultRankings} from '../lib/model.mjs';

export default function RankingEditor({name,entries,ranks,onSave}) {
  const [editing,setEditing]=useState(null),[error,setError]=useState('');
  function open(index){setEditing(editing?.index===index?null:{index,provider:entries[index]?.provider??'QS',label:entries[index]?.label??'',year:entries[index]?.year??2027,url:entries[index]?.url??''});setError('');}
  function persist(next){const message=onSave(next);if(message){setError(message);return;}setEditing(null);setError('');}
  function submit(event){event.preventDefault();const parsed=parseRank(editing.label),year=Number(editing.year),provider=editing.provider.trim();
    if(!provider||!parsed||!Number.isInteger(year)||year<1900||year>2099){setError('Enter a ranking name, valid rank and four-digit edition year.');return;}
    if(editing.url.trim()&&!safeUrl(editing.url)){setError('The reference must be an http or https URL.');return;}
    const item={provider:provider.toUpperCase()==='QS'?'QS':provider,label:parsed.label,year,url:safeUrl(editing.url),manual:true};
    if(!item.url&&isQS(item))item.url=qsUrl(name,ranks);
    if(entries.some((r,i)=>i!==editing.index&&r.provider.toUpperCase()===item.provider.toUpperCase()&&r.year===year)){setError('That ranking and edition already exist. Click its label to edit it.');return;}
    const next=[...entries];if(editing.index<0)next.push(item);else next[editing.index]=item;persist(next);
  }
  return <div className="ranking-group"><div className="qs-inline">{entries.map((rank,i)=><span key={rank.provider+rank.year} className="qs-inline ranking-entry"><button className="qs-rank" aria-expanded={editing?.index===i} title={`${rank.provider} ${rank.year}${rank.scope?' · '+rank.scope:''}${rank.manual?' · manual entry':''}; click to edit`} onClick={()=>open(i)}>{rank.provider} #{rank.label}</button><ExternalLink url={rank.url}>Reference</ExternalLink>{rank.manual?<span className="tag">Manual</span>:null}</span>)}<button className="ranking-add" aria-expanded={editing?.index===-1} onClick={()=>open(-1)}>+ Add ranking</button></div>
    {editing?<form className="qs-editor" onSubmit={submit} onKeyDown={e=>{if(e.key==='Escape')setEditing(null);}}>{[['provider','Ranking name','text'],['label','Rank','text'],['year','Edition year','number'],['url','Reference URL (optional)','url']].map(([key,label,type])=><label key={key}>{label}<input autoFocus={key==='provider'} type={type} value={editing[key]} onChange={e=>setEditing({...editing,[key]:e.target.value})} min={key==='year'?1900:undefined} max={key==='year'?2099:undefined}/></label>)}<button type="submit">Save</button><button type="button" onClick={()=>setEditing(null)}>Cancel</button>{entries[editing.index]?.manual?<button type="button" onClick={()=>persist(entries.filter((_,i)=>i!==editing.index))}>Remove</button>:null}<button type="button" onClick={()=>persist(defaultRankings(name,ranks))}>Restore default rankings</button><span role="status">{error}</span></form>:null}
  </div>;
}
