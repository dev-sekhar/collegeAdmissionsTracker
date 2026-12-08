'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { ExternalLink } from './ui';
import { validLink } from '../lib/editorial.mjs';
import FormattedFieldEditor, { FormattedValue } from './FormattedField';

const sections = { dates:'Key dates', prerequisites:'Prerequisites', steps:'How to apply' };
const emptyEdits = { routes:[], intakes:[], scopes:[] };
const unknownExam = { id:'entrance-exams', title:'Entrance exams', value:'', status:'' };
const formatDate = new Intl.DateTimeFormat('en-GB', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' });
const formatMonth = new Intl.DateTimeFormat('en-GB', { month:'long', year:'numeric', timeZone:'UTC' });
const exactDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
function calendarValue(value) {
  if (exactDate(value)) return value;
  if (!/^\d{1,2} [A-Za-z]{3,9} \d{4}$/.test(value)) return '';
  const timestamp = Date.parse(value + ' UTC');
  return Number.isNaN(timestamp) ? '' : new Date(timestamp).toISOString().slice(0,10);
}
const displayDate = value => exactDate(value) ? formatDate.format(new Date(value)) : value || 'Exact date unverified';

/*
 * Lucide icons, ISC License
 * Copyright (c) 2026 Lucide Icons and Contributors
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */
function SectionIcon({ section }) {
  const paths = {
    dates: <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 2v3M16 2v3M3 9h18M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01"/></>,
    prerequisites: <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0zM22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>,
    steps: <path d="M13 5h8M13 12h8M13 19h8m-18-2 2 2 4-4M3 7l2 2 4-4"/>,
  };
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true">{paths[section]}</svg>;
}

function NewEntry({ section, onSave, onCancel, busy }) {
  const option = section === 'routes' || section === 'intakes';
  const date = section === 'dates';
  const formatted = section === 'prerequisites' || section === 'steps';
  const [details,setDetails] = useState('');
  return <form className="overview-add-form" onSubmit={event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const title = String(values.get('title') ?? '').trim();
    if (formatted && details === null) return;
    const value = formatted ? details : String(values.get('value') ?? '').trim();
    if ((section === 'intakes' ? !value : !title) || (date && !value)) return;
    const sourceUrl = String(values.get('sourceUrl') ?? '').trim();
    if (sourceUrl && !validLink(sourceUrl)) return;
    onSave(title, value, sourceUrl);
  }}>
    {section === 'intakes' && <label>Intake month<input autoFocus type="month" name="value" required/></label>}
    <label>{({ routes:'Curriculum', intakes:'University label (optional)', dates:'Milestone', prerequisites:'Requirement', steps:'Step' })[section]}
      <input autoFocus={section !== 'intakes'} name="title" maxLength={option ? 60 : 160} required={section !== 'intakes'}/>
    </label>
    {date && <label>Date<input type="date" name="value" required/></label>}
    {formatted && <FormattedFieldEditor value="" label="Details" limit={1600} disabled={busy}
      onDraftChange={setDetails} onCancel={onCancel}/>}
    {section === 'steps' && <label>Source URL (optional)<input type="url" name="sourceUrl" maxLength={2000}
      placeholder="https://university.edu/guide.pdf#page=12"
      onChange={event => {
        const value = event.target.value.trim();
        event.target.setCustomValidity(value && !validLink(value) ? 'Enter a valid HTTP or HTTPS URL.' : '');
      }}/></label>}
    <div className="review-controls"><button type="submit" disabled={busy || details === null}>Add</button><button type="button" disabled={busy} onClick={onCancel}>Cancel</button></div>
  </form>;
}

function SectionSourceEditor({ value, onSave, onCancel, busy }) {
  return <form className="overview-add-form" onSubmit={event => {
    event.preventDefault();
    const url = String(new FormData(event.currentTarget).get('source') ?? '').trim();
    if (!url || validLink(url)) onSave(url);
  }}>
    <label>Prerequisites source URL<input type="url" name="source" autoFocus
      defaultValue={value} maxLength={2000} onChange={event => {
        const url = event.target.value.trim();
        event.target.setCustomValidity(url && !validLink(url) ? 'Enter a valid HTTP or HTTPS URL.' : '');
      }}/></label>
    <div className="review-controls">
      <button type="submit" disabled={busy}>Save source</button>
      <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

function CalendarInput({ value, title, onSave, onCancel }) {
  const input = useRef(null);
  useEffect(() => {
    const node = input.current;
    node.focus();
    try { node.showPicker?.(); } catch { /* The native date control remains available. */ }
  }, []);
  return <input ref={input} className="overview-input" type="date" aria-label={title} defaultValue={calendarValue(value)}
    onChange={event => { if (event.target.value) onSave(event.target.value); }}
    onBlur={event => { if (!event.target.value || event.target.value === calendarValue(value)) onCancel(); }}
    onKeyDown={event => { if (event.key === 'Escape') onCancel(); }}/>;
}

export default function ProgrammeOverview({ course, editor, actions, hideControl, onCollapse, navigation, panel }) {
  const groupId = useId();
  const model = course.overview;
  const overrides = course.overviewEdit ? JSON.parse(course.overviewEdit) : emptyEdits;
  const routes = [...model.routes, ...overrides.routes];
  const intakes = [...model.intakes, ...overrides.intakes].sort((a,b) => a.id.localeCompare(b.id));
  const [selectedRoute,setRoute] = useState(routes[0]?.id);
  const [selectedIntake,setIntake] = useState(intakes[0]?.id);
  const [work,setWork] = useState(null);
  const [drag,setDrag] = useState(null);
  const [drop,setDrop] = useState(null);
  const route = routes.some(item => item.id === selectedRoute) ? selectedRoute : routes[0]?.id;
  const intake = intakes.some(item => item.id === selectedIntake) ? selectedIntake : intakes[0]?.id;
  const scope = overrides.scopes.find(item => item.route === route && item.intake === intake);
  const base = model.scopes.find(item => item.route === route && item.intake === intake);
  const application = model.applicationRule ?? base?.apply ?? { type:'unknown', url:course.official };
  const busy = Boolean(editor?.busy);
  const committing = useRef(false);

  function cancel() { if (!committing.current) { setWork(null); editor?.cancel(); } }
  async function start(next) {
    if (!editor || busy || committing.current) return;
    if (editor.active) { setWork(next); return; }
    if (await editor.begin()) setWork(next);
  }
  async function save(next) {
    if (committing.current) return false;
    committing.current = true;
    try {
      const saved = await editor.save(next);
      if (saved) setWork(null);
      return saved;
    } finally { committing.current = false; }
  }
  function rows(section) {
    const items = scope?.[section] ?? base?.[section] ?? [];
    return section === 'prerequisites' && !items.some(row => row.id === unknownExam.id) ? [...items,unknownExam] : items;
  }
  function source(section, row) {
    const url = base?.evidence?.[row.id];
    const recorded = base?.[section].find(item => item.id === row.id);
    const recordedUrl = recorded?.value === row.value ? url : null;
    const link = row.sourceUrl || recordedUrl;
    const canEdit = editor && section !== 'dates' && !work;
    if (!link && !canEdit) return null;
    return <div className="overview-entry-source">
      {link && <ExternalLink className="overview-evidence" url={link}>{row.sourceUrl ? 'Source document' : 'Official source'}</ExternalLink>}
      {canEdit && <button type="button" className="entry-source-action" disabled={busy}
        aria-label={(row.sourceUrl ? 'Edit source for ' : 'Add source for ') + row.title}
        onClick={() => start({section,id:row.id,field:'value',focusSource:true})}>{row.sourceUrl ? 'Edit source' : '+ Source'}</button>}
    </div>;
  }
  function prerequisiteSource() {
    const sources = rows('prerequisites').flatMap(row => {
      const recorded = base?.prerequisites.find(item => item.id === row.id);
      const url = row.sourceUrl || (recorded?.value === row.value ? base?.evidence?.[row.id] : null);
      return url ? [url] : [];
    });
    const documents = [...new Set(sources.map(url => url.split('#')[0]))];
    const official = documents.length === 1
      ? (sources.every(url => url === sources[0]) ? sources[0] : documents[0])
      : '';
    const saved = scope?.prerequisiteSourceUrl;
    const link = saved ?? official;
    return <div className="overview-entry-source">
      {link && <ExternalLink className="overview-evidence" url={link}>Source document</ExternalLink>}
      {editor && !work && <button type="button" className="entry-source-action" disabled={busy}
        onClick={() => start({section:'prerequisite-source'})}>{link ? 'Edit prerequisites source' : '+ Source'}</button>}
      {editor?.active && work?.section === 'prerequisite-source' &&
        <SectionSourceEditor value={link} busy={busy} onCancel={cancel} onSave={url => {
          if (url === link) { cancel(); return; }
          const updated = { ...scope,route,intake,prerequisiteSourceUrl:url };
          save({ ...overrides, scopes:[...overrides.scopes.filter(item => item !== scope),updated] });
        }}/>}
    </div>;
  }
  function writeRows(section, next) {
    const updated = { ...scope, route, intake, [section]:next };
    return save({ ...overrides, scopes:[...overrides.scopes.filter(item => item !== scope), updated] });
  }
  async function add(section, title, value, sourceUrl) {
    if (section === 'routes') {
      const match = routes.find(item => item.label.toLowerCase() === title.toLowerCase());
      if (match) { cancel(); setRoute(match.id); return; }
      const newRoute = { id:crypto.randomUUID(), label:title };
      if (await save({ ...overrides, routes:[...overrides.routes,newRoute] })) setRoute(newRoute.id);
    } else if (section === 'intakes') {
      if (intakes.some(item => item.id === value)) { cancel(); setIntake(value); return; }
      const label = formatMonth.format(new Date(value + '-01'));
      if (await save({ ...overrides, intakes:[...overrides.intakes,{ id:value, label:title ? title + ' \u00b7 ' + label : label }] })) setIntake(value);
    } else {
      await writeRows(section,[...rows(section),{ id:crypto.randomUUID(), title,value,status:'', ...(sourceUrl ? {sourceUrl} : {}) }]);
    }
  }
  function addButton(section, label) {
    return editor && <button className="overview-add" type="button" aria-label={label} disabled={busy || Boolean(work)}
      onClick={() => start({ section, adding:true })}>+</button>;
  }
  function form(section) {
    return editor?.active && work?.section === section && work.adding &&
      <NewEntry section={section} onSave={(title,value,sourceUrl) => add(section,title,value,sourceUrl)} onCancel={cancel} busy={busy}/>;
  }
  function options(items, selected, choose, label, name) {
    return <fieldset className="overview-chips" aria-label={label}>
      {items.map(item => <label key={item.id}><input type="radio" name={groupId + name} checked={selected === item.id}
        disabled={busy || Boolean(work)} onChange={() => choose(item.id)}/><span>{item.label}</span></label>)}
    </fieldset>;
  }
  function inline(section, row, field) {
    const value = row[field];
    const isDate = section === 'dates' && field === 'value';
    const formatted = section !== 'dates' && field === 'value';
    const display = isDate ? (
      application.type === 'agent' && row.id === 'application' && !value ? 'Ask your agent' :
        row.id === 'teaching' && value && row.status === 'Exact date unverified'
          ? value + ' \u00b7 unverified' : displayDate(value)
    ) : row.id === unknownExam.id && field === 'value' ? value || 'Not verified' : value;
    const label = field === 'title' ? 'Edit label for ' + row.title : 'Edit ' + row.title;
    if (editor?.active && work?.section === section && work.id === row.id && work.field === field) {
      const update = (next, link) => {
        if (next === value && (link === undefined || link === (row.sourceUrl ?? ''))) { cancel(); return; }
        return writeRows(section,rows(section).map(item => item.id === row.id ? {
          ...item, [field]:next, status:field === 'value' && next !== value ? '' : item.status,
          ...(link === undefined ? {} : {sourceUrl:link}),
        } : item));
      };
      if (formatted) return <FormattedFieldEditor value={value} label={label.replace(/^Edit /,'')} limit={1600}
        sourceUrl={section === 'steps' ? row.sourceUrl ?? '' : undefined} focusSource={work.focusSource}
        onSave={update} onCancel={cancel} disabled={busy}/>;
      if (isDate) return <CalendarInput value={value} title={label} onSave={update} onCancel={cancel}/>;
      return <input className="overview-input" autoFocus defaultValue={value} aria-label={label} maxLength={field === 'title' ? 160 : 1600}
        onBlur={event => { const next = event.target.value.trim(); if (field === 'title' && !next) cancel(); else update(next); }}
        onKeyDown={event => { if (event.key === 'Escape') cancel(); if (event.key === 'Enter') event.currentTarget.blur(); }}/>;
    }
    if (formatted) return <FormattedValue value={display} label={row.title} disabled={busy}
      onEdit={editor ? () => start({section,id:row.id,field}) : undefined}/>;
    return editor ? <button type="button" className="inline-field" aria-label={label} disabled={busy}
      onClick={() => start({section,id:row.id,field})}>{display || 'Add value'}</button> : display;
  }
  function draggableRow(section, row) {
    if (!editor || section === 'prerequisites') return {};
    return {
      'data-drop':drop?.id === row.id ? drop.edge : undefined,
      onDragOver(event) {
        if (!drag || drag.section !== section || drag.id === row.id) return;
        event.preventDefault();
        const rect = event.currentTarget.getBoundingClientRect();
        const horizontal = section === 'dates' && getComputedStyle(event.currentTarget.parentElement).gridTemplateColumns.split(' ').length > 1;
        const before = horizontal ? event.clientX < rect.left + rect.width / 2 : event.clientY < rect.top + rect.height / 2;
        setDrop({ id:row.id, edge:before ? 'before' : 'after' });
      },
      async onDrop(event) {
        if (!drag || !drop || drop.id !== row.id || drag.section !== section) return;
        event.preventDefault();
        const moved = rows(section).find(item => item.id === drag.id);
        const next = rows(section).filter(item => item.id !== drag.id);
        next.splice(next.findIndex(item => item.id === row.id) + (drop.edge === 'after' ? 1 : 0),0,moved);
        setDrag(null); setDrop(null);
        if (await editor.begin()) {
          // The new lock is committed after the editor state has rendered.
          setWork({ section, reorder:next });
        }
      },
    };
  }
  useEffect(() => {
    if (editor?.active && work?.reorder && !editor.busy && !committing.current && !work.attempted) {
      setWork({ ...work, attempted:true });
      writeRows(work.section,work.reorder).then(saved => { if (!saved) cancel(); });
    }
  });
  function grip(section, row) {
    return editor && !work && !busy && /^[0-9a-f-]{36}$/.test(row.id) && <span className="overview-grip" draggable aria-label={'Drag ' + row.title}
      onDragStart={event => { event.dataTransfer.setData('text/plain',row.id); setDrag({section,id:row.id}); }}
      onDragEnd={() => { setDrag(null); setDrop(null); }}>⠿</span>;
  }
  function sectionHead(section, extra) {
    return <header className="overview-section-head"><h4><SectionIcon section={section}/>{sections[section]}</h4>{extra}
      {addButton(section,section === 'steps' ? 'Add an application step' : section === 'dates' ? 'Add a key date' : 'Add a prerequisite')}</header>;
  }

  return <article className="programme-overview admissions-overview">
    <header className="overview-programme-head">
      <p className="muted">Admissions Atlas / Programme overview</p>
      <div className="programme-title-row"><h3>{onCollapse ? <button type="button" className="programme-disclosure"
        aria-expanded={onCollapse ? true : undefined} data-programme-disclosure={onCollapse ? course.id : undefined}
        onClick={onCollapse}>{course.n}</button> : course.n}</h3>{hideControl}</div>
      <p>{[course.u, course.country, model.language && 'Taught in ' + model.language].filter(Boolean).join(' \u00b7 ')}</p>
    </header>
    {navigation}
    <div {...panel}>
    <section className="overview-block overview-route">
      <header className="overview-section-head"><h4>Applicant route</h4>{addButton('routes','Add an applicant route')}</header>
      {model.schooling ? <p className="muted">International · Country of schooling: {model.schooling} · Citizenship: not specified</p>
        : <p className="muted">{application.type === 'agent' ? 'International · Indian citizen' : 'International'}</p>}
      {options(routes,route,setRoute,'Curriculum','route')}
      {form('routes')}
    </section>
    <section className="overview-block overview-intake">
      <header className="overview-section-head"><h4>Intake</h4>{addButton('intakes','Add an intake')}</header>
      {options(intakes,intake,setIntake,'Intake','intake')}{form('intakes')}
    </section>
    <section className="overview-block">
      {sectionHead('dates')}
      {rows('dates').length ? <ol className="overview-timeline" data-stack={rows('dates').length > 4 || undefined}
        style={{'--milestones':rows('dates').length}} aria-label="Admission milestones">
        {rows('dates').map(row => <li key={row.id} {...draggableRow('dates',row)} data-exact={exactDate(row.value) || undefined} data-deadline={row.id === 'application' || undefined}>
          <strong>{inline('dates',row,'value')}</strong>
          <span>{inline('dates',row,'title')}{grip('dates',row)}</span>
          {row.status && row.status !== 'Exact date unverified' && <small>{row.status}</small>}
          {source('dates',row)}
        </li>)}
      </ol> : <p className="muted">No dates recorded for this route and intake.</p>}
      {form('dates')}
    </section>
    <div className="overview-columns">
      <section className="overview-block">
        {sectionHead('prerequisites',<span className="muted">{routes.find(item => item.id === route)?.label}</span>)}
        {prerequisiteSource()}
        <dl className="overview-requirements">{rows('prerequisites').map(row => <div key={row.id}>
          <dt>{inline('prerequisites',row,'title')}</dt><dd>{inline('prerequisites',row,'value')}{row.status && !base?.prerequisiteNote && <small>{row.status}</small>}</dd>
        </div>)}</dl>
        {base?.prerequisiteNote && rows('prerequisites').some(row => row.status) && <p className="muted">{base.prerequisiteNote}</p>}
        {form('prerequisites')}
      </section>
      <section className="overview-block">
        {sectionHead('steps',application.type === 'agent' ? <strong className="overview-agent">Authorised agent required</strong> : null)}
        {application.type === 'agent' && <p className="muted overview-step-note">Applies to Indian citizens regardless of where they live.</p>}
        {rows('steps').length ? <ol className="overview-steps">{rows('steps').map(row => <li key={row.id} {...draggableRow('steps',row)}>
          <strong>{inline('steps',row,'title')}</strong>{grip('steps',row)}<div>{inline('steps',row,'value')}</div>
          {row.status && <small>{row.status}</small>}
          {source('steps',row)}
        </li>)}</ol> : <p className="muted">Application steps to be verified.</p>}
        {form('steps')}
        <div className="overview-source-links">
          {application.url && <ExternalLink url={application.url} className={application.type === 'agent' ? 'overview-agent' : undefined}>{application.type === 'agent' ? 'Find an authorised agent' : application.type === 'direct' ? 'Open Sydney Student' : 'Official programme page'}</ExternalLink>}
          {application.instructions && <ExternalLink url={application.instructions}>Application instructions</ExternalLink>}
        </div>
      </section>
    </div>
    {actions}
    </div>
  </article>;
}
