'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { editableFields } from '../lib/editorial.mjs';

async function editRequest(id, action, payload = {}, keepalive = false) {
  const response = await fetch('/api/programme-editor', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, action, ...payload }), keepalive,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Shared editing is unavailable.');
  return result;
}

export default function ProgrammeEditor({ course, pathwayLabels, editable, overviewVisible, onStatus, children }) {
  const router = useRouter();
  const [lease, setLease] = useState(null);
  const [draft, setDraft] = useState({});
  const [reason, setReason] = useState('');
  const [hiding, setHiding] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [undo, setUndo] = useState(null);
  const [activeField, setActiveField] = useState(null);
  const writing = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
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
      if (!writing.current) release();
    };
  }, [course.id, token]);

  useEffect(() => {
    if (!overviewVisible && activeField === 'overview' && !pending) cancel();
  }, [overviewVisible, activeField, pending]);

  async function perform(action, target, nextValue) {
    if (writing.current) return;
    writing.current = true;
    setPending(true);
    setError('');
    try {
      if (action === 'acquire') {
        const result = await editRequest(course.id, action);
        if (!mounted.current) {
          await editRequest(course.id, 'release', { token: result.token }, true);
          return;
        }
        if (target === 'overview' && result.values.overview !== (course.overviewEdit ?? '')) {
          await editRequest(course.id, 'release', { token: result.token }, true);
          throw new Error('The overview has changed. Review the latest version before editing.');
        }
        setLease(result);
        setActiveField(target ?? null);
        setHiding(target === undefined);
        setDraft(result.values);
        return true;
      }
      if (action === 'revert') {
        const lock = await editRequest(course.id, 'acquire');
        try {
          await editRequest(course.id, 'revert', { token: lock.token, undo });
        } finally {
          await editRequest(course.id, 'release', { token: lock.token }, true).catch(() => {});
        }
        setUndo(null);
        onStatus('Change reverted.');
        router.refresh();
        return;
      }
      const value = nextValue ?? draft[target];
      const unchanged = action === 'save' && value === lease.values[target];
      const fields = action === 'save' ? { [target]: value } : undefined;
      const result = await editRequest(course.id, unchanged ? 'release' : action, { token, fields, reason }, true);
      cancel();
      if (!unchanged) {
        if (result.undo) setUndo(result.undo);
        onStatus(action === 'save' ? 'Change saved to YAML.' : 'Programme hidden from the catalogue.');
        router.refresh();
      }
      return true;
    } catch (error) {
      if (!mounted.current && token) await editRequest(course.id, 'release', { token }, true).catch(() => {});
      setError(error.message);
      if (action === 'acquire') router.refresh();
    } finally {
      writing.current = false;
      setPending(false);
    }
  }

  const values = editableFields(course, pathwayLabels);
  function field(key, label, display = values[key]) {
    if (!editable) return display;
    const value = lease ? draft[key] : values[key];
    const update = event => {
      const next = event.target.value;
      setDraft(previous => ({ ...previous, [key]: next }));
    };
    if (lease && activeField === key && !hiding) {
      const events = {
        onBlur: () => perform('save', key),
        onKeyDown: event => {
          if (event.key === 'Escape' && !writing.current) {
            event.preventDefault();
            cancel();
          }
        },
      };
      return key === 'pathway'
        ? <select autoFocus aria-label={label} value={value} disabled={pending} onChange={update} {...events}>
          {pathwayLabels.map(option => <option key={option}>{option}</option>)}
        </select>
        : <textarea autoFocus className="inline-value" aria-label={label} maxLength={4000}
          value={value} readOnly={pending} onChange={update} {...events}/>;
    }
    return <button type="button" className="inline-field" aria-label={'Edit ' + label}
      disabled={pending || hiding} onClick={() => lease ? setActiveField(key) : perform('acquire', key)}>
      {lease && value !== lease.values[key] ? value || 'Add value' : display || 'Add value'}
    </button>;
  }

  function cancel() {
    if (token) editRequest(course.id, 'release', { token }, true).catch(() => {});
    setLease(null);
    setDraft({});
    setReason('');
    setHiding(false);
    setActiveField(null);
    setError('');
  }

  const hideControl = editable && !hiding &&
    <button type="button" className="hide-programme-icon" aria-label="Hide programme" title="Hide programme"
        disabled={pending} onClick={event => {
          event.preventDefault();
          if (lease) setHiding(true);
          else perform('acquire');
        }}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m3 3 18 18M10 10a3 3 0 0 0 4 4M9 5.5a11 11 0 0 1 3-.5c5 0 8.5 4.1 10 7a16 16 0 0 1-2.4 3.4M6 6.8A17 17 0 0 0 2 12c1.5 2.9 5 7 10 7 1.7 0 3.2-.5 4.6-1.2"/>
        </svg>
      </button>;

  const actions = editable && (hiding || undo || error) && <div className="review-controls programme-actions">
    {hiding ? <form onSubmit={event => { event.preventDefault(); perform('hide'); }}>
      <label>Reason for hiding<textarea autoFocus className="inline-value" required maxLength={1600}
        value={reason} readOnly={pending} onChange={event => setReason(event.target.value)}/></label>
      <button type="submit" disabled={pending || !reason.trim()}>Confirm hide</button>
      <button type="button" disabled={pending} onClick={cancel}>Cancel</button>
    </form> : <>
      {undo && <button type="button" disabled={pending || Boolean(lease)} onClick={() => perform('revert')}>Revert last change</button>}

    </>}
    {error && <p role="status">{error}</p>}
  </div>;

  return children(field, actions, editable ? {
    active: activeField === 'overview' && Boolean(lease), busy:pending,
    begin: () => perform('acquire', 'overview'),
    save: value => perform('save', 'overview', JSON.stringify(value)),
    cancel,
  } : null, hideControl);
}
