'use client';
import {useState} from 'react';
import {ExternalLink} from './ui';
import {displayValue} from '../lib/model.mjs';
import {detailKey, sourceLinks} from '../lib/editorial.mjs';
import ProgrammeEditor from './ProgrammeEditor';

const blocked=new Set(['Adelaide University','The University of Queensland','Bond University','Macquarie University']);
export default function ProgrammeDetails({course,sectionTitles,pathwayLabel,pathwayLabels,editable,onStatus}) {
  const [review,setReview]=useState(false);
  const sources=[{url:course.official,label:'University programme page'},...sourceLinks(course)]
    .filter((link,index,list)=>link.url&&list.findIndex(other=>other.url===link.url)===index);
  return <div className={review?'review-layout':''}><article className="programme-further-details"><details open><summary><button className="name-review" onClick={()=>setReview(true)}>{course.n}</button><span>{course.s} · {course.d} · {course.mode ?? 'Full-time'}</span></summary><span className="tag">{pathwayLabel}</span>{course.crimPsychTogether?<p className="tag">{course.crimPsychTogether}</p>:null}<button className="edit-control" onClick={()=>setReview(true)}>Review university page</button>
    {sectionTitles.map((title,index)=><section className="detail-section" key={title}><h4>{title}</h4>{index<4?<table className="details-table"><thead><tr><th scope="col">Detail</th><th scope="col">Published information</th></tr></thead><tbody>{course.groups[index].map(([label,raw],i)=>{const edited=course.editorialFields?.includes(detailKey(index,i,label));return <tr key={label+i}><th scope="row">{label}</th><td>{displayValue(raw)}{edited?<span className="saved-note"> · Manual · unverified</span>:null}</td></tr>;})}</tbody></table>:<><p className="muted">{course.universityDetails.access===200?'University page checked '+course.universityDetails.checked:'Details from university pages could not be extracted. Study Australia information retained.'}</p><div className="links">{sources.map(x=><ExternalLink key={x.url} url={x.url}>{x.label}</ExternalLink>)}</div></>}</section>)}
    {editable && <ProgrammeEditor course={course} sectionTitles={sectionTitles} pathwayLabels={pathwayLabels} onStatus={onStatus}/>}</details></article>
    {review?<aside><div className="review-controls"><ExternalLink url={course.official}>Open in new tab</ExternalLink><button onClick={()=>setReview(false)}>Close website</button></div><h3>{course.n}</h3>{blocked.has(course.u)?<p>This university does not allow its website to open inside another page. Open the programme in a separate tab and keep editing here.</p>:<><p className="muted">If the university blocks this embedded view, open it in a new tab.</p><iframe className="review-site" title={course.u+' programme website'} src={course.official} sandbox="allow-scripts allow-forms allow-popups" referrerPolicy="no-referrer"/></>}</aside>:null}
  </div>;
}
