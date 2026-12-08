'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { editableFields } from '../lib/editorial.mjs';

import ProgrammeVisibilityButton from './ProgrammeVisibilityButton';
import FormattedFieldEditor, { FormattedValue } from './FormattedField';
import { editRequest } from '../lib/edit-request.mjs';

export default function ProgrammeEditor({ course, pathwayLabels, editable, overviewVisible, cardExpanded, onStatus, children }) {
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
    if ((!overviewVisible && activeField === 'overview' || !cardExpanded && lease && !hiding) && !pending) cancel();
  }, [overviewVisible, cardExpanded, activeField, pending, lease, hiding]);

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
  function field(key, label, display = values[key], formatted = false) {
    if (!editable) return formatted ? <FormattedValue value={display} label={label}/> : display;
    const value = lease ? draft[key] : values[key];
    const update = event => {
      const next = event.target.value;
      setDraft(previous => ({ ...previous, [key]: next }));
    };
    if (lease && activeField === key && !hiding) {
      if (formatted) return <FormattedFieldEditor value={value} label={label} limit={4000} disabled={pending}
        onSave={next => perform('save',key,next)} onCancel={cancel}/>;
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
    if (formatted) return <FormattedValue value={display} label={label} disabled={pending || hiding}
      onEdit={() => lease ? setActiveField(key) : perform('acquire', key)}/>;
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
    <ProgrammeVisibilityButton disabled={pending} onClick={() => {
      if (lease) setHiding(true);
      else perform('acquire');
    }}/>;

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
