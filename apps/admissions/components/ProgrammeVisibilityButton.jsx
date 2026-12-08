export default function ProgrammeVisibilityButton({ hidden = false, disabled, onClick }) {
  const label = hidden ? 'Unhide programme' : 'Hide programme';
  return <button type="button" className="hide-programme-icon" aria-label={label} title={label}
    disabled={disabled} onClick={event => { event.preventDefault(); onClick(); }}>
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {hidden ? <>
        <path d="M2 12c1.5-2.9 5-7 10-7s8.5 4.1 10 7c-1.5 2.9-5 7-10 7S3.5 14.9 2 12Z"/>
        <circle cx="12" cy="12" r="3"/>
      </> : <path d="m3 3 18 18M10 10a3 3 0 0 0 4 4M9 5.5a11 11 0 0 1 3-.5c5 0 8.5 4.1 10 7a16 16 0 0 1-2.4 3.4M6 6.8A17 17 0 0 0 2 12c1.5 2.9 5 7 10 7 1.7 0 3.2-.5 4.6-1.2"/>}
    </svg>
  </button>;
}
