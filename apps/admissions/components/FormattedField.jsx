'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { fieldAs, parseMarkdownTable, readField, saveField } from '../lib/field-format.mjs';

import { validLink } from '../lib/editorial.mjs';

const formats = [['text','Text'],['list','Bulleted list'],['table','Table']];

function emphasis(value) {
  return value.split(/(\*\*[^*]+\*\*)/g).map((part,index) =>
    index % 2 ? <strong key={index}>{part.slice(2,-2)}</strong> : part);
}

export function FieldContent({ data }) {
  if (data.format === 'table') return <table className="formatted-field-table" data-grade-columns={data.headers.length === 3 && data.headers[1] === 'SL' && data.headers[2] === 'HL' || undefined}>
    <thead><tr>{data.headers.map((header,index) => <th scope="col" key={index}>{emphasis(header)}</th>)}</tr></thead>
    <tbody>{data.rows.map((row,index) => <tr key={index}>{row.map((cell,column) =>
      column === 0 ? <th scope="row" key={column}>{emphasis(cell)}</th> : <td key={column}>{emphasis(cell)}</td>)}</tr>)}</tbody>
  </table>;
  if (data.format === 'list') return <ul className="formatted-field-list">
    {data.items.map((item,index) => <li key={index}>{emphasis(item)}</li>)}
  </ul>;
  return <span className="formatted-field-text">{data.text}</span>;
}

export function FormattedValue({ value, label, onEdit, disabled }) {
  const data = readField(value);
  if (data.format === 'text') return onEdit ? <button type="button" className="inline-field" aria-label={'Edit ' + label}
    disabled={disabled} onClick={onEdit}>{data.text || 'Add value'}</button> : <FieldContent data={data}/>;
  return <div className="formatted-field-value">
    <FieldContent data={data}/>
    {onEdit && <button type="button" className="formatted-field-hit-area" aria-label={'Edit ' + label}
      disabled={disabled} onClick={onEdit}/>}
  </div>;
}

export default function FormattedFieldEditor({ value, label, limit, onSave, onCancel, onDraftChange, sourceUrl, focusSource, disabled }) {
  const id = useId();
  const root = useRef(null);
  const [draft,setDraft] = useState(() => readField(value));
  const [link,setLink] = useState(sourceUrl ?? '');
  const [paste,setPaste] = useState('');
  const [error,setError] = useState('');
  const changed = useRef(false);
  const finishing = useRef(false);
  const latest = useRef(draft);
  const pasteInvalid = useRef(false);

  useEffect(() => {
    if (!onDraftChange) root.current?.querySelector(focusSource ? 'input[type=url]' : 'textarea, input:not([type=radio])')?.focus();
  }, []);

  function serialise(data) {
    if (data.format !== 'table') return saveField(data);
    return saveField({ ...data, rows:data.rows.filter(row=>row.some(cell=>cell.trim())) });
  }
  function update(next) {
    changed.current = true;
    latest.current = next;
    setDraft(next);
    setError('');
    if (onDraftChange) {
      const encoded = serialise(next);
      const problem = next.format === 'table' && next.headers.some(header => !header.trim())
        ? 'Enter a name for every table column.'
        : encoded.length > limit ? 'This field exceeds the maximum length of ' + limit + ' characters.' : '';
      setError(problem);
      onDraftChange(problem ? null : encoded);
    }
  }
  function choose(format) {
    setPaste('');
    pasteInvalid.current = false;
    update(fieldAs(latest.current,format));
  }
  async function finish() {
    if (disabled || finishing.current) return;
    if (pasteInvalid.current) {
      setError('Check the pasted table or clear the paste box before leaving.');
      root.current?.querySelector('[data-markdown-paste]')?.focus();
      return;
    }
    if (link.trim() && !validLink(link.trim())) {
      setError('Enter a valid HTTP or HTTPS source URL.');
      root.current?.querySelector('input[type=url]')?.focus();
      return;
    }
    if (!changed.current && link.trim() === (sourceUrl ?? '')) { onCancel(); return; }
    const data = latest.current;
    if (data.format === 'table' && data.headers.some(header => !header.trim())) {
      setError('Enter a name for every table column.');
      root.current?.querySelector('.format-table-headers input')?.focus();
      return;
    }
    const next = changed.current ? serialise(data) : value;
    if (next.length > limit) {
      setError('This field exceeds the maximum length of ' + limit + ' characters.');
      root.current?.querySelector('textarea, input:not([type=radio])')?.focus();
      return;
    }
    finishing.current = true;
    try { await onSave(next,link.trim()); }
    finally { finishing.current = false; }
  }
  function updateTable(updateData) { update(updateData(latest.current)); }
  function importMarkdown(value) {
    setPaste(value);
    const parsed = parseMarkdownTable(value);
    pasteInvalid.current = Boolean(value.trim() && !parsed);
    if (parsed) update(parsed);
    else if (pasteInvalid.current) {
      setError('Paste a Markdown table with a header and separator row.');
      onDraftChange?.(null);
    } else if (onDraftChange) update(latest.current);
    else setError('');
  }

  return <div className="formatted-field-editor" ref={root} role="group" aria-label={'Format ' + label}
    onBlur={event => { if (!onDraftChange && !event.currentTarget.contains(event.relatedTarget)) finish(); }}
    onKeyDown={event => { if (event.key === 'Escape' && !finishing.current) { event.preventDefault(); onCancel(); } }}>
    <fieldset disabled={disabled}>
      <legend>Display as</legend>
      <div className="field-format-choices">{formats.map(([format,name]) => <label key={format}>
        <input type="radio" name={id} checked={draft.format === format} onChange={() => choose(format)}/>{name}
      </label>)}</div>
      {draft.format === 'table' ? <>
        <label>Paste Markdown table<textarea data-markdown-paste rows="2" value={paste}
          placeholder="| Subject | Published IB prerequisite |" onChange={event => importMarkdown(event.target.value)}/></label>
        <div className="format-table-headers">{draft.headers.map((heading,index) => <label key={index}>Column {index + 1}
          <input value={heading} onChange={event => {
            const value = event.target.value;
            updateTable(current => ({...current,headers:current.headers.map((cell,i)=>i === index ? value : cell)}));
          }}/></label>)}</div>
        <div className="format-table-rows">{draft.rows.map((row,index) => <div key={index} className="format-table-row">
          {row.map((cell,column) => <textarea key={column} rows="2" aria-label={'Row ' + (index + 1) + ', column ' + (column + 1)}
            value={cell} onChange={event => {
              const value = event.target.value;
              updateTable(current=>({...current,rows:current.rows.map((item,i)=>i === index ? item.map((item,j)=>j === column ? value : item) : item)}));
            }}/>)}
          <button type="button" aria-label={'Remove row ' + (index + 1)} onClick={() =>
            updateTable(current=>({...current,rows:current.rows.filter((_,i)=>i !== index)}))}>Remove</button>
        </div>)}</div>
        <div className="field-format-choices">
          <button type="button" disabled={draft.rows.length >= 40} onClick={() =>
            updateTable(current=>({...current,rows:[...current.rows,current.headers.map(()=> '')]}))}>+ Add row</button>
          <button type="button" disabled={draft.headers.length >= 12} onClick={() =>
            updateTable(current=>({...current,headers:[...current.headers,''],rows:current.rows.map(row=>[...row,''])}))}>+ Add column</button>
          {draft.headers.length > 2 && <button type="button" onClick={() =>
            updateTable(current=>({...current,headers:current.headers.slice(0,-1),rows:current.rows.map(row=>row.slice(0,-1))}))}>Remove last column</button>}
        </div>
      </> : <label>{draft.format === 'list' ? 'One bullet per line' : 'Text'}
        <textarea rows="3" value={draft.format === 'list' ? draft.items.join('\n') : draft.text}
          onChange={event => update(draft.format === 'list'
            ? { format:'list', items:event.target.value.split('\n') }
            : { format:'text', text:event.target.value })}/>
      </label>}
      {sourceUrl !== undefined && <label>Source URL (optional)<input type="url" value={link} maxLength={2000}
        placeholder="https://university.edu/guide.pdf#page=12" onChange={event => {
          setLink(event.target.value);
          setError('');
        }}/></label>}
      <div className="field-format-preview" aria-label="Preview"><strong>Preview</strong><FieldContent data={draft}/></div>
      {error && <p role="alert">{error}</p>}
    </fieldset>
  </div>;
}
