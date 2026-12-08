export const overviewLimit = 24000;
const idPattern = /^[a-z0-9][a-z0-9-]{0,100}$/;
const id = value => typeof value === 'string' && idPattern.test(value);
const text = (value, limit) => typeof value === 'string' && value.length <= limit;
const keys = (object, names) => object && typeof object === 'object' && !Array.isArray(object) && Object.keys(object).every(key => names.includes(key));

function validSource(value) {
  if (value === undefined || value === '') return true;
  if (!text(value,2000)) return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validOverview(value) {
  if (!text(value, overviewLimit)) return false;
  try {
    const model = JSON.parse(value);
    const option = item => keys(item, ['id', 'label']) && id(item.id) && text(item.label, 100) && Boolean(item.label.trim());
    const row = item => keys(item, ['id', 'title', 'value', 'status', 'sourceUrl']) && id(item.id) &&
      text(item.title, 160) && Boolean(item.title.trim()) && text(item.value, 1600) && text(item.status, 100) && validSource(item.sourceUrl);
    const list = (items, check) => Array.isArray(items) && items.length <= 60 &&
      items.every(check) && new Set(items.map(item => item.id)).size === items.length;
    return keys(model, ['routes', 'intakes', 'scopes']) && list(model.routes, option) && list(model.intakes, option) &&
      Array.isArray(model.scopes) && model.scopes.length <= 60 &&
      new Set(model.scopes.map(scope => JSON.stringify([scope?.route, scope?.intake]))).size === model.scopes.length &&
      model.scopes.every(scope => keys(scope, ['route', 'intake', 'dates', 'prerequisites', 'steps', 'prerequisiteSourceUrl']) &&
        id(scope.route) && id(scope.intake) &&
        validSource(scope.prerequisiteSourceUrl) &&
        ['dates', 'prerequisites', 'steps'].every(key => scope[key] === undefined || list(scope[key], row)));
  } catch {
    return false;
  }
}
