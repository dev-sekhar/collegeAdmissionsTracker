import { safeUrl } from '../lib/model.mjs';

export function ExternalLink({url,children,...props}) {
  const href=safeUrl(url);
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children} ↗</a> : <span>{children}</span>;
}
export function SelectField({label,value,onChange,options}) {
  return <label>{label}<select value={value} onChange={event=>onChange(event.target.value)}>{options.map(([v,text])=><option key={v} value={v}>{text}</option>)}</select></label>;
}
export function ViewButton({active,children,...props}) {
  return <button type="button" aria-pressed={active} {...props}>{children}</button>;
}
