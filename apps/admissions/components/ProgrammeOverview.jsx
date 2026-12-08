'use client';
import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from './ui';

const sections = { dates:'Key dates', prerequisites:'Prerequisites', steps:'How to apply' };
const emptyEdits = { routes:[], intakes:[], scopes:[] };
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

function NewEntry({ section, onSave, onCancel, busy }) {
  const option = section === 'routes' || section === 'intakes';
  const date = section === 'dates';
  return <form className="overview-add-form" onSubmit={event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const title = String(values.get('title') ?? '').trim();
    const value = String(values.get('value') ?? '').trim();
    if ((section === 'intakes' ? !value : !title) || (date && !value)) return;
    onSave(title, value);
  }}>
    {section === 'intakes' && <label>Intake month<input autoFocus type="month" name="value" required/></label>}
    <label>{({ routes:'Curriculum', intakes:'University label (optional)', dates:'Milestone', prerequisites:'Requirement', steps:'Step' })[section]}
      <input autoFocus={section !== 'intakes'} name="title" maxLength={option ? 60 : 160} required={section !== 'intakes'}/>
    </label>
    {!option && <label>{date ? 'Date' : 'Details'}<input type={date ? 'date' : 'text'} name="value" maxLength={1600} required={date}/></label>}
    <div className="review-controls"><button type="submit" disabled={busy}>Add</button><button type="button" disabled={busy} onClick={onCancel}>Cancel</button></div>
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

export default function ProgrammeOverview({ course, editor, actions, onDetails }) {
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
  function rows(section) { return scope?.[section] ?? base?.[section] ?? []; }
  function writeRows(section, next) {
    const updated = { ...scope, route, intake, [section]:next };
    return save({ ...overrides, scopes:[...overrides.scopes.filter(item => item !== scope), updated] });
  }
  async function add(section, title, value) {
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
      await writeRows(section,[...rows(section),{ id:crypto.randomUUID(), title,value,status:'' }]);
    }
  }
  function addButton(section, label) {
    return editor && <button className="overview-add" type="button" aria-label={label} disabled={busy || Boolean(work)}
      onClick={() => start({ section, adding:true })}>+</button>;
  }
  function form(section) {
    return editor?.active && work?.section === section && work.adding &&
      <NewEntry section={section} onSave={(title,value) => add(section,title,value)} onCancel={cancel} busy={busy}/>;
  }
  function options(items, selected, choose, label) {
    return <div className="overview-chips" role="group" aria-label={label}>
      {items.map(item => <button type="button" key={item.id} aria-pressed={selected === item.id} disabled={busy || Boolean(work)}
        onClick={() => choose(item.id)}>{item.label}</button>)}
    </div>;
  }
  function inline(section, row, field) {
    const value = row[field];
    const isDate = section === 'dates' && field === 'value';
    const display = isDate ? displayDate(value) : value;
    const label = field === 'title' ? 'Edit label for ' + row.title : 'Edit ' + row.title;
    if (editor?.active && work?.section === section && work.id === row.id && work.field === field) {
      const update = next => {
        if (next === value) { cancel(); return; }
        writeRows(section,rows(section).map(item => item.id === row.id ? { ...item, [field]:next, status:field === 'value' ? '' : item.status } : item));
      };
      if (isDate) return <CalendarInput value={value} title={label} onSave={update} onCancel={cancel}/>;
      return <input className="overview-input" autoFocus defaultValue={value} aria-label={label} maxLength={field === 'title' ? 160 : 1600}
        onBlur={event => { const next = event.target.value.trim(); if (field === 'title' && !next) cancel(); else update(next); }}
        onKeyDown={event => { if (event.key === 'Escape') cancel(); if (event.key === 'Enter') event.currentTarget.blur(); }}/>;
    }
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
        const horizontal = section === 'dates' && !window.matchMedia('(max-width:720px)').matches;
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
    return <header className="overview-section-head"><h4>{sections[section]}</h4>{extra}
      {addButton(section,section === 'steps' ? 'Add an application step' : section === 'dates' ? 'Add a key date' : 'Add a prerequisite')}</header>;
  }

  return <article className="programme-overview admissions-overview">
    <h3><button type="button" className="name-review" onClick={onDetails}>{course.n}</button></h3>
    {model.language && <p className="muted">Taught in {model.language}</p>}
    {actions}
    <section className="overview-block">
      <header className="overview-section-head"><h4>Applicant route</h4>{addButton('routes','Add an applicant route')}</header>
      <p className="muted">{application.type === 'agent' ? 'International · Indian citizen' : application.type === 'direct' ? 'International · Completing IB outside Australia' : 'International'}</p>
      <fieldset className="overview-routes" aria-label="Curriculum">
        {routes.map(option => <label key={option.id}><input type="radio" checked={route === option.id} disabled={busy || Boolean(work)}
          onChange={() => setRoute(option.id)}/>{option.label}</label>)}
      </fieldset>
      {form('routes')}
    </section>
    <section className="overview-block">
      <header className="overview-section-head"><h4>Intake</h4>{addButton('intakes','Add an intake')}</header>
      {options(intakes,intake,setIntake,'Intake')}{form('intakes')}
    </section>
    <section className="overview-block">
      {sectionHead('dates')}
      {rows('dates').length ? <ol className="overview-timeline" aria-label="Admission milestones">
        {rows('dates').map(row => <li key={row.id} {...draggableRow('dates',row)} data-exact={exactDate(row.value) || undefined}>
          <strong>{inline('dates',row,'value')}</strong>
          <span>{inline('dates',row,'title')}{grip('dates',row)}</span>
          {row.status && <small>{row.status}</small>}
        </li>)}
      </ol> : <p className="muted">No dates recorded for this route and intake.</p>}
      {form('dates')}
    </section>
    <div className="overview-columns">
      <section className="overview-block">
        {sectionHead('prerequisites',<span className="muted">{routes.find(item => item.id === route)?.label}</span>)}
        {rows('prerequisites').length ? <dl className="overview-requirements">{rows('prerequisites').map(row => <div key={row.id}>
          <dt>{inline('prerequisites',row,'title')}</dt><dd>{inline('prerequisites',row,'value')}{row.status && <small>{row.status}</small>}</dd>
        </div>)}</dl> : <p className="muted">Prerequisites to be verified.</p>}
        {form('prerequisites')}
      </section>
      <section className="overview-block">
        {sectionHead('steps',application.type === 'agent' ? <strong className="overview-agent">Authorised agent required</strong> : null)}
        {application.type === 'agent' && <p className="muted">Applies to Indian citizens regardless of where they live.</p>}
        {rows('steps').length ? <ol className="overview-steps">{rows('steps').map(row => <li key={row.id} {...draggableRow('steps',row)}>
          <strong>{inline('steps',row,'title')}</strong>{grip('steps',row)}<div>{inline('steps',row,'value')}</div>
          {row.status && <small>{row.status}</small>}
        </li>)}</ol> : <p className="muted">Application steps to be verified.</p>}
        {form('steps')}
        <div className="links">
          {application.url && <ExternalLink url={application.url}>{application.type === 'agent' ? 'Find an authorised agent' : application.type === 'direct' ? 'Open Sydney Student' : 'Official programme page'}</ExternalLink>}
          {application.instructions && <ExternalLink url={application.instructions}>Application instructions</ExternalLink>}
        </div>
      </section>
    </div>
  </article>;
}
