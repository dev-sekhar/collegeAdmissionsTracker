const marker = '@atlas-format/1:';

function cells(line) {
  const value = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  return value.split(/(?<!\\)\|/).map(cell => cell.trim().replace(/\\\|/g, '|'));
}

export function parseMarkdownTable(value) {
  let source = value.trim();
  if (!source.includes('\n')) source = source.replace(/\|[ \t]+\|/g, '|\n|');
  const lines = source.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length < 2 || lines.some(line => !line.includes('|'))) return null;
  const [headers, separator, ...rows] = lines.map(cells);
  if (headers.length < 2 || headers.length > 12 || rows.length > 40 || headers.some(heading => !heading)
    || separator.length !== headers.length || separator.some(cell => !/^:?-{3,}:?$/.test(cell))
    || rows.some(row => row.length !== headers.length)) return null;
  return { format:'table', headers, rows };
}

export function readField(value = '') {
  if (typeof value !== 'string') return { format:'text', text:'' };
  if (value.startsWith(marker)) {
    try {
      const data = JSON.parse(value.slice(marker.length));
      if (data?.format === 'text' && typeof data.text === 'string') return data;
      if (data?.format === 'list' && Array.isArray(data.items) && data.items.every(item => typeof item === 'string')) return data;
      if (data?.format === 'table' && Array.isArray(data.headers) && data.headers.length >= 2 && data.headers.length <= 12 &&
        data.headers.every(heading => typeof heading === 'string') && Array.isArray(data.rows) && data.rows.length <= 40 &&
        data.rows.every(row => Array.isArray(row) && row.length === data.headers.length && row.every(cell => typeof cell === 'string'))) return data;
    } catch { /* Show unreadable older data as text. */ }
  }
  return parseMarkdownTable(value) ?? { format:'text', text:value };
}

export function fieldText(data) {
  if (data.format === 'list') return data.items.join('\n');
  if (data.format === 'table') {
    const line = row => '| ' + row.map(cell => cell.replace(/\|/g,'\\|').replace(/\r?\n/g,' ')).join(' | ') + ' |';
    return [data.headers, data.headers.map(() => '---'), ...data.rows].map(line).join('\n');
  }
  return data.text;
}

export function saveField(data) {
  if (data.format === 'text' && !data.text.startsWith(marker) && !parseMarkdownTable(data.text)) return data.text;
  return marker + JSON.stringify(data);
}

export function fieldAs(data, format) {
  if (data.format === format) return data;
  if (data.format === 'table') {
    const lines = data.rows.filter(row => row.some(cell => cell.trim()))
      .map(row => row.filter(Boolean).join(': '));
    return format === 'list' ? { format, items:lines } : { format, text:lines.join('\n') };
  }
  const text = fieldText(data);
  if (format === 'list') return { format, items:text.split(/\r?\n/).map(line=>line.replace(/^\s*[-*+]\s+/, '').trim()).filter(Boolean) };
  if (format === 'table') return parseMarkdownTable(text) ?? {
    format, headers:['Subject','Details'], rows:data.format === 'list' ? data.items.filter(Boolean).map(item => ['',item]) : [['',text]],
  };
  return { format, text };
}
