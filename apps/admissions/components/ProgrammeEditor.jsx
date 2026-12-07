'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { detailKey, metadataFields } from '../lib/editorial.mjs';

async function editRequest(id, action, payload = {}, keepalive = false) {
  const response = await fetch('/api/programme-editor', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, action, ...payload }), keepalive,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Shared editing is unavailable.');
  return result;
}

export default function ProgrammeEditor({ course, pathwayLabels, sectionTitles, onStatus }) {
  const router = useRouter();
  const [lease, setLease] = useState(null);
  const [draft, setDraft] = useState({});
  const [reason, setReason] = useState('');
  const [hiding, setHiding] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const token = lease?.token;
  useEffect(() => {
    if (!token) return;
    const release = () => editRequest(course.id, 'release', { token }, true).catch(() => {});
    const interval = setInterval(() => {
      editRequest(course.id, 'renew', { token }).catch(error => setError(error.message));
    }, 60_000);
    window.addEventListener('pagehide', release);
    return () => {
      clearInterval(interval);
      window.removeEventListener('pagehide', release);
      release();
    };
  }, [course.id, token]);

  async function perform(action) {
    setPending(true);
    setError('');
    try {
      if (action === 'acquire') {
        const result = await editRequest(course.id, action);
        setLease(result);
        setDraft(result.values);
        return;
      }
      const fields = Object.fromEntries(Object.entries(draft).filter(([key, value]) => value !== lease.values[key]));
      await editRequest(course.id, action, { token, fields, reason });
      setLease(null);
      setDraft({});
      setHiding(false);
      setReason('');
      if (action === 'save' || action === 'hide') {
        onStatus(action === 'save' ? 'Changes saved to YAML.' : 'Programme hidden from the catalogue.');
        router.refresh();
      }
    } catch (error) {
      setError(error.message);
      if (action === 'acquire') router.refresh();
    } finally {
      setPending(false);
    }
  }

  function field(key, label) {
    return <label key={key}>{label}{key === 'pathway'
      ? <select value={draft[key]} onChange={event => setDraft({...draft, [key]:event.target.value})}>
        {pathwayLabels.map(option => <option key={option}>{option}</option>)}
      </select>
      : <textarea className="inline-value" maxLength={4000} value={draft[key]}
        onChange={event => setDraft({...draft, [key]:event.target.value})}/>}</label>;
  }

  return <div className="detail-section">
    {!lease ? <button disabled={pending} onClick={() => perform('acquire')}>Edit programme</button>
      : <form onSubmit={event => { event.preventDefault(); perform(hiding ? 'hide' : 'save'); }}>
        <fieldset disabled={pending}>
          <legend>{hiding ? 'Hide programme' : 'Edit programme details'}</legend>
          {hiding ? <label>Reason for hiding<textarea className="inline-value" required maxLength={1600}
            value={reason} onChange={event => setReason(event.target.value)}/></label>
            : <>
              {metadataFields.map(([key, label]) => field(key, label))}
              {course.groups.slice(0, 4).map((rows, section) => rows.length > 0 &&
                <details key={section}><summary>{sectionTitles[section]}</summary>
                  {rows.map(([label], index) => field(detailKey(section, index, label), label))}
                </details>)}
            </>}
          <div className="review-controls">
            <button type="submit" disabled={hiding && !reason.trim()}>{hiding ? 'Confirm hide' : 'Save changes'}</button>
            <button type="button" onClick={() => setHiding(!hiding)}>{hiding ? 'Back to editing' : 'Hide programme'}</button>
            <button type="button" onClick={() => { setLease(null); setDraft({}); setReason(''); setHiding(false); setError(''); }}>Cancel</button>
          </div>
        </fieldset>
      </form>}
    {error && <p role="status">{error}</p>}
  </div>;
}
