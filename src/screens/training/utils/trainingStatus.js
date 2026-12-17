export function getStatusBadge(status) {
  const normalized = status?.toUpperCase();

  if (normalized === 'COMPLETED' || normalized === 'APPROVED') {
    return { label: 'Completed', status: 'active' };
  }

  if (
    normalized === 'IN_REVIEW' ||
    normalized === 'PENDING_VERIFICATION' ||
    normalized === 'SUBMITTED' ||
    normalized === 'COMPLETION_SUBMITTED'
  ) {
    return { label: 'Pending Verification', status: 'review' };
  }

  if (normalized === 'CANCELLED' || normalized === 'CANCELED') {
    return { label: 'Cancelled', status: 'danger' };
  }

  if (normalized === 'SCHEDULED') {
    return { label: 'Scheduled', status: 'review' };
  }

  if (normalized === 'OVERDUE') {
    return { label: 'Overdue', status: 'danger' };
  }

  if (normalized === 'EXPIRED') {
    return { label: 'Expired', status: 'danger' };
  }

  if (normalized === 'IN_PROGRESS') {
    return { label: 'In progress', status: 'active' };
  }

  if (normalized === 'ASSIGNED') {
    return { label: 'Assigned', status: 'pending' };
  }

  return { label: status || 'Pending', status: 'pending' };
}

export function canSubmitCompletion(status) {
  const normalized = status?.toUpperCase();
  return Boolean(normalized) && ![
    'IN_REVIEW',
    'PENDING_VERIFICATION',
    'SUBMITTED',
    'COMPLETION_SUBMITTED',
    'COMPLETED',
    'APPROVED',
    'CANCELLED',
    'CANCELED',
  ].includes(normalized);
}
