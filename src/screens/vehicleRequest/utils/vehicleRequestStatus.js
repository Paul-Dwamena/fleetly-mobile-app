export function getStatusBadge(status) {
  const normalized = status?.toUpperCase();

  if (normalized === 'APPROVED') {
    return { label: 'Approved', status: 'active' };
  }

  if (normalized === 'REJECTED') {
    return { label: 'Rejected', status: 'danger' };
  }

  if (normalized === 'IN_REVIEW') {
    return { label: 'In review', status: 'review' };
  }

  return { label: 'Pending', status: 'pending' };
}

export function isPendingVehicleRequest(request) {
  const normalized = request?.status?.toUpperCase();
  return normalized === 'PENDING' || normalized === 'IN_REVIEW';
}

export function formatVehicleLabel(vehicle) {
  if (!vehicle) {
    return '—';
  }

  const name = vehicle.name;
  const plate = vehicle.registrationNumber ?? vehicle.plateNumber ?? vehicle.plate;
  const details = [vehicle.make, vehicle.model].filter(Boolean).join(' ');

  if (name && plate) {
    return `${name} · ${plate}`;
  }

  if (plate && details) {
    return `${plate} · ${details}`;
  }

  return name ?? plate ?? details ?? '—';
}
