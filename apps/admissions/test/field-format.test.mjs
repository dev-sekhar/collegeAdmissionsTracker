import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldAs, parseMarkdownTable, readField, saveField } from '../lib/field-format.mjs';

test('pasted tables support Markdown alignment, bold, escaped pipes and flattened rows', () => {
  const pasted = '| Subject | Published IB prerequisite |\n| --- | :--- |\n| Maths | **4** at SL \\| **3** at HL |\n| Science | None listed |';
  const table = parseMarkdownTable(pasted);
  assert.deepEqual(table, {format:'table',headers:['Subject','Published IB prerequisite'],rows:[
    ['Maths','**4** at SL | **3** at HL'],['Science','None listed'],
  ]});
  assert.deepEqual(parseMarkdownTable(pasted.replaceAll('\n',' ')), table);
  assert.deepEqual(readField(saveField(table)),table);
  assert.equal(parseMarkdownTable('| Subject | Details |\n| Maths | 4 |'),null);
});

test('plain text and bullets retain their selected display format', () => {
  const raw = '| Name | Details |\n| --- | --- |\n| Maths | 4 |';
  assert.deepEqual(readField(saveField({format:'text',text:raw})),{format:'text',text:raw});
  const list = fieldAs(readField(raw),'list');
  assert.deepEqual(list,{format:'list',items:['Maths: 4']});
  assert.deepEqual(readField(saveField(list)),list);
  assert.equal(saveField({format:'text',text:'A simple note'}),'A simple note');
});
