// Bundle components keep their own flavor choices. Values are keyed by
// component.key and each entry is the list of chosen flavor ids.
export function componentIsAuto(component) {
  const options = component?.flavorOptions || [];
  if (component?.distribute) return options.length === 1;
  return Boolean(component?.choose) && options.length > 0 && options.length === component.choose;
}

// Ids for an auto component (one per piece for "distribute", one per pick otherwise)
function autoIds(component) {
  const options = component.flavorOptions || [];
  if (component.distribute) return Array(component.choose).fill(options[0].id);
  return options.slice(0, component.choose).map((option) => option.id);
}

export function autoBundleValues(components = []) {
  return Object.fromEntries(components.map((component) => {
    if (!component.choose) return [component.key, []];
    if (componentIsAuto(component)) return [component.key, autoIds(component)];
    return [component.key, []];
  }));
}

export function emptyBundleValues(components = []) {
  // "distribute" components start already filled, spread evenly over the flavors
  // (e.g. 30 cans over 5 flavors = 6 each) — the customer just adjusts.
  const auto = autoBundleValues(components);
  components.forEach((component) => {
    const options = component.flavorOptions || [];
    if (component.distribute && options.length && !(auto[component.key] || []).length) {
      auto[component.key] = Array.from({ length: component.choose }, (_, i) => options[i % options.length].id);
    }
  });
  return auto;
}

export function normalizeBundleValues(components = [], saved) {
  const source = saved && typeof saved === 'object' ? saved : {};
  return Object.fromEntries(components.map((component) => {
    if (!component.choose) return [component.key, []];
    const options = component.flavorOptions || [];
    if (componentIsAuto(component)) return [component.key, autoIds(component)];
    const valid = new Set(options.map((option) => option.id));
    const picked = Array.isArray(source[component.key])
      ? source[component.key].filter((id) => valid.has(id))
      : [];
    if (component.distribute) return [component.key, picked.slice(0, component.choose)];
    return [component.key, [...new Set(picked)].slice(0, component.choose)];
  }));
}

export function bundleValuesComplete(components = [], values) {
  if (!values || typeof values !== 'object') return false;
  return components.every((component) => (
    component.choose === 0 ||
    componentIsAuto(component) ||
    (Array.isArray(values[component.key]) && values[component.key].length === component.choose)
  ));
}

export function describeBundleValues(components = [], values) {
  return components
    .map((component) => {
      const options = component.flavorOptions || [];
      const picked = componentIsAuto(component)
        ? autoIds(component)
        : values?.[component.key] || [];
      if (component.distribute) {
        const counts = {};
        picked.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
        const parts = Object.entries(counts)
          .map(([id, n]) => `${options.find((option) => option.id === id)?.name || id} ×${n}`);
        return parts.length ? `${component.label}: ${parts.join(' + ')}` : `${component.label} ×${component.qty}`;
      }
      const names = picked
        .map((id) => options.find((option) => option.id === id)?.name)
        .filter(Boolean);
      const qtySuffix = component.qty > 1 ? ` ×${component.qty}` : '';
      if (!component.choose) return `${component.label}${qtySuffix}`;
      if (names.length === 0) return `${component.label}${qtySuffix}`;
      if (names.length === 1) {
        const sameName = names[0].trim() === String(component.label).trim();
        return sameName
          ? `${component.label}${qtySuffix}`
          : `${component.label}: ${names[0]}${qtySuffix}`;
      }
      return `${component.label}: ${names.join(' + ')}`;
    })
    .filter(Boolean)
    .join(' | ');
}
