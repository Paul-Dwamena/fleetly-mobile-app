import api from '../api/client';
import { getApiError } from '../utils/api/error';

function throwServiceError(err, fallback) {
  const error = new Error(getApiError(err) || fallback);
  error.status = err?.response?.status;
  error.cause = err;
  throw error;
}

export function mapVehicleComponent(row = {}) {
  return {
    id: row.id,
    name: row.name || '',
    code: row.code || '',
    description: row.description || '',
    parentId: row.parentId || null,
    level: row.level ?? 1,
    categoryRoot: row.categoryRoot || '',
    isActive: row.active !== false && row.isActive !== false,
    children: Array.isArray(row.children)
      ? row.children.map(mapVehicleComponent)
      : [],
  };
}

function asComponentList(data) {
  if (Array.isArray(data)) {
    return data;
  }
  if (Array.isArray(data?.content)) {
    return data.content;
  }
  if (Array.isArray(data?.data)) {
    return data.data;
  }
  if (Array.isArray(data?.data?.content)) {
    return data.data.content;
  }
  return [];
}

function buildComponentTree(components) {
  const nodes = components.map((component) => ({
    ...component,
    children: [],
  }));
  const nodesById = new Map(nodes.map((component) => [component.id, component]));
  const roots = [];

  nodes.forEach((component) => {
    const parent = nodesById.get(component.parentId);
    if (parent && parent.id !== component.id) {
      parent.children.push(component);
    } else {
      roots.push(component);
    }
  });

  return roots;
}

/** GET /api/v1/admin/vehicle-components/level-one-tree/client */
export async function listVehicleComponentTree({ activeOnly = true } = {}) {
  try {
    const { data } = await api.get(
      '/v1/admin/vehicle-components/level-one-tree/client',
      {
        params: activeOnly == null ? undefined : { activeOnly },
      },
    );
    const rows = asComponentList(data);
    const hasNestedChildren = rows.some(
      (row) => Array.isArray(row.children) && row.children.length > 0,
    );
    const components = rows.map(mapVehicleComponent);
    return hasNestedChildren ? components : buildComponentTree(components);
  } catch (err) {
    throwServiceError(err, 'Unable to load vehicle component tree.');
  }
}

/** GET /api/v1/admin/vehicle-components/client */
export async function listVehicleComponents({ activeOnly = true } = {}) {
  try {
    const { data } = await api.get('/v1/admin/vehicle-components/client', {
      params: activeOnly == null ? undefined : { activeOnly },
    });
    return asComponentList(data).map(mapVehicleComponent);
  } catch (err) {
    throwServiceError(err, 'Unable to load vehicle components.');
  }
}

/** GET /api/v1/admin/vehicle-components/{id}/client */
export async function getVehicleComponent(id) {
  try {
    const { data } = await api.get(
      `/v1/admin/vehicle-components/${id}/client`,
    );
    return mapVehicleComponent(data);
  } catch (err) {
    throwServiceError(err, 'Unable to load vehicle component.');
  }
}

/** GET /api/v1/admin/vehicle-components/{id}/client/children */
export async function listVehicleComponentChildren(
  id,
  { activeOnly = true } = {},
) {
  try {
    const { data } = await api.get(
      `/v1/admin/vehicle-components/${id}/client/children`,
      {
        params: activeOnly == null ? undefined : { activeOnly },
      },
    );
    return asComponentList(data).map(mapVehicleComponent);
  } catch (err) {
    throwServiceError(err, 'Unable to load vehicle component children.');
  }
}

export async function loadVehicleComponentSelectorData(options) {
  const hierarchy = await listVehicleComponentTree(options);
  return { hierarchy };
}
