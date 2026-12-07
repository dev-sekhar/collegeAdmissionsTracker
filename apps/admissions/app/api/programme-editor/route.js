import catalogue from '../../../data/catalogue.generated.json';
import { editProgramme, editorEnabled } from '../../../lib/yaml-editor.mjs';

export async function POST(request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!editorEnabled() || host !== '127.0.0.1:4180' || origin !== 'http://' + host) {
    return new Response(null, { status: 404 });
  }
  try {
    const body = await request.text();
    if (body.length > 100000) return Response.json({ error: 'Edit is too large.' }, { status: 413 });
    return Response.json(editProgramme(catalogue, JSON.parse(body)));
  } catch (error) {
    if (!error.status && !(error instanceof SyntaxError)) console.error(error);
    return Response.json({ error: error.status ? error.message : 'Could not process the YAML edit.' }, { status: error.status ?? (error instanceof SyntaxError ? 400 : 500) });
  }
}
