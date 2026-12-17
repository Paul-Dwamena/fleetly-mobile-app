import api from '../api/client';
import { getApiError } from '../utils/api/error';

function getCatalogItems(data) {
  if (Array.isArray(data)) {
    return data;
  }
  if (Array.isArray(data?.content)) {
    return data.content;
  }
  if (Array.isArray(data?.items)) {
    return data.items;
  }
  if (Array.isArray(data?.data)) {
    return data.data;
  }
  if (Array.isArray(data?.data?.content)) {
    return data.data.content;
  }
  return [];
}

export async function listCatalogItems(catalogType) {
  if (!catalogType) {
    throw new Error('A catalog type is required.');
  }

  try {
    const { data } = await api.get('/v1/catalogs/items', {
      params: { catalogType },
    });

    return getCatalogItems(data)
      .filter(item => item?.active !== false && item?.isActive !== false)
      .map(item => ({
        id: item.id ?? item.itemId ?? '',
        name:
          item.name ??
          item.label ??
          item.displayName ??
          item.value ??
          item.code ??
          '',
        label:
          item.name ??
          item.label ??
          item.displayName ??
          item.value ??
          item.code ??
          '',
        code: item.code ?? '',
        parentItemId: item.parentItemId ?? null,
      }))
      .filter(item => item.id && item.label);
  } catch (err) {
    throw new Error(getApiError(err));
  }
}
