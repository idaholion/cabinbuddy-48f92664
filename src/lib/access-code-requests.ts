export const ACCESS_REQUEST_STATUSES = {
  new: 'New',
  reviewed: 'In Review',
  code_sent: 'Code Sent',
  declined: 'Declined',
} as const;

export type AccessRequestStatus = keyof typeof ACCESS_REQUEST_STATUSES;

export function isPendingAccessRequest(status: string): boolean {
  return status === 'new' || status === 'reviewed';
}

export function accessRequestStatusLabel(status: string): string {
  return ACCESS_REQUEST_STATUSES[status as AccessRequestStatus] || (status === 'resolved' ? 'Resolved' : status);
}