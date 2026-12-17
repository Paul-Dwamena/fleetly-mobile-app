export const VEHICLE_COMPONENT_LEVEL_KEYS = [
  'level1',
  'level2',
  'level3',
  'level4',
  'level5',
  'level6',
];

function isActive(component) {
  return component?.isActive !== false;
}

function getNodeById(components = [], id) {
  for (const component of components) {
    if (component.id === id) {
      return component;
    }

    const childMatch = getNodeById(component.children, id);
    if (childMatch) {
      return childMatch;
    }
  }

  return null;
}

export function getComponentPathById(components = [], id, ancestors = []) {
  for (const component of components) {
    const path = [...ancestors, component];
    if (component.id === id) {
      return path;
    }

    const childPath = getComponentPathById(
      component.children,
      id,
      path,
    );
    if (childPath.length > 0) {
      return childPath;
    }
  }

  return [];
}

export function getLevel1Options(hierarchy = []) {
  return hierarchy.filter(isActive);
}

export function getLevelOptions(
  hierarchy = [],
  levels = {},
  targetLevelKey,
) {
  const targetIndex = VEHICLE_COMPONENT_LEVEL_KEYS.indexOf(targetLevelKey);
  if (targetIndex < 0) {
    return [];
  }

  if (targetIndex === 0) {
    return getLevel1Options(hierarchy);
  }

  const parentId = levels[VEHICLE_COMPONENT_LEVEL_KEYS[targetIndex - 1]];
  if (!parentId) {
    return [];
  }

  const parent = getNodeById(hierarchy, parentId);
  return Array.isArray(parent?.children)
    ? parent.children.filter(isActive)
    : [];
}

export function isLevelEnabled(levels = {}, targetLevelKey) {
  const targetIndex = VEHICLE_COMPONENT_LEVEL_KEYS.indexOf(targetLevelKey);
  if (targetIndex < 0) {
    return false;
  }

  return targetIndex === 0
    ? true
    : Boolean(levels[VEHICLE_COMPONENT_LEVEL_KEYS[targetIndex - 1]]);
}

export function applyLevelChange(currentLevels = {}, changedKey, newValue) {
  const changedIndex = VEHICLE_COMPONENT_LEVEL_KEYS.indexOf(changedKey);
  if (changedIndex < 0) {
    return currentLevels;
  }

  const next = { ...currentLevels, [changedKey]: newValue };
  for (
    let index = changedIndex + 1;
    index < VEHICLE_COMPONENT_LEVEL_KEYS.length;
    index += 1
  ) {
    next[VEHICLE_COMPONENT_LEVEL_KEYS[index]] = '';
  }

  return next;
}

export function getSelectedComponentPath(hierarchy = [], levels = {}) {
  const path = [];
  let options = hierarchy;

  for (const key of VEHICLE_COMPONENT_LEVEL_KEYS) {
    const selectedId = levels[key];
    if (!selectedId) {
      break;
    }

    const selected = options.find(
      (component) => component.id === selectedId && isActive(component),
    );
    if (!selected) {
      break;
    }

    path.push(selected);
    options = Array.isArray(selected.children) ? selected.children : [];
  }

  return path;
}

export function getComponentLevelsFromPath(path = []) {
  return VEHICLE_COMPONENT_LEVEL_KEYS.reduce((levels, key, index) => {
    levels[key] = path[index]?.id ?? '';
    return levels;
  }, {});
}

export function getSelectedComponent(hierarchy = [], levels = {}) {
  const path = getSelectedComponentPath(hierarchy, levels);
  return path.length > 0 ? path[path.length - 1] : null;
}

export function getComponentPathLabel(path = []) {
  return path.map((component) => component.name).filter(Boolean).join(' / ');
}
