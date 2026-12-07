import { connection } from 'next/server';
import Explorer from '../components/Explorer';
import catalogue from '../data/catalogue.generated.json';
import directories from '../data/directories.json';
import { currentCatalogue, editorEnabled } from '../lib/yaml-editor.mjs';

export default async function Home() {
  const editable = editorEnabled();
  if (editable) await connection();
  return <Explorer catalogue={currentCatalogue(catalogue)} directories={directories} editable={editable} />;
}
