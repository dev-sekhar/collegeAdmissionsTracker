'use client';
import {useState} from 'react';
import {ExternalLink} from './ui';
import ProgrammeDetailRows from './ProgrammeDetailRows';
import {metadataFields, sourceLinks} from '../lib/editorial.mjs';

const blocked=new Set(['Adelaide University','The University of Queensland','Bond University','Macquarie University']);
export default function ProgrammeDetails({course,sectionTitles,field,actions,hideControl,onCollapse}) {
  const [review,setReview]=useState(false);
  const sources=[{url:course.official,label:'University programme page'},...sourceLinks(course)]
    .filter((link,index,list)=>link.url&&list.findIndex(other=>other.url===link.url)===index);
  return <div className={review?'review-layout':''}><article className="programme-further-details"><details open><summary onClick={event=>{if(onCollapse){event.preventDefault();}}}><span className="programme-title-row"><button type="button" className={onCollapse?'programme-disclosure':'name-review'} aria-expanded={onCollapse?true:undefined} data-programme-disclosure={onCollapse?course.id:undefined} onClick={onCollapse??(()=>setReview(true))}>{course.n}</button>{hideControl}</span></summary>{actions}<button className="edit-control" onClick={()=>setReview(true)}>Review university page</button>
    <dl className="overview-facts">{metadataFields.map(([key,label]) =>
      <div key={key}><dt>{label}</dt><dd>{field(key,label)}</dd></div>)}</dl>
    {sectionTitles.map((title,index)=><section className="detail-section" key={title}><h4>{title}</h4>{index<4?<ProgrammeDetailRows course={course} section={index} field={field}/>:<><p className="muted">{course.universityDetails.access===200?'University page checked '+course.universityDetails.checked:'Details from university pages could not be extracted. Study Australia information retained.'}</p><div className="links">{sources.map(x=><ExternalLink key={x.url} url={x.url}>{x.label}</ExternalLink>)}</div></>}</section>)}
    </details></article>
    {review?<aside><div className="review-controls"><ExternalLink url={course.official}>Open in new tab</ExternalLink><button onClick={()=>setReview(false)}>Close website</button></div><h3>{course.n}</h3>{blocked.has(course.u)?<p>This university does not allow its website to open inside another page. Open the programme in a separate tab and keep editing here.</p>:<><p className="muted">If the university blocks this embedded view, open it in a new tab.</p><iframe className="review-site" title={course.u+' programme website'} src={course.official} sandbox="allow-scripts allow-forms allow-popups" referrerPolicy="no-referrer"/></>}</aside>:null}
  </div>;
}
