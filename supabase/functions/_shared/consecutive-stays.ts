// Read-only visit projection shared by reminders and the app. Never merge saved stays.
export interface VisitReservation {
  id: string;
  start_date: string;
  end_date: string;
  family_group?: string | null;
  organization_id?: string | null;
  status?: string | null;
  transfer_type?: string | null;
  host_assignments?: unknown;
}

const normalize = (value: unknown): string => typeof value === 'string' ? value.trim().toLowerCase() : '';
const primaryHost = (r: VisitReservation): { email: string; name: string } => {
  const first = Array.isArray(r.host_assignments) ? r.host_assignments[0] : undefined;
  return { email: normalize(first?.host_email), name: normalize(first?.host_name) };
};

export const getPrimaryHostKey = (r: VisitReservation): string => {
  const host = primaryHost(r);
  return host.email ? `email:${host.email}` : host.name ? `name:${host.name}` : `fg:${normalize(r.family_group)}`;
};

export const isActiveVisitReservation = (r: VisitReservation): boolean =>
  (!r.status || r.status === 'confirmed') && r.transfer_type !== 'transferred_out' && r.end_date > r.start_date;

/** An unassigned host continues family occupancy; explicitly different hosts never do. */
export const sameVisitOccupants = (a: VisitReservation, b: VisitReservation): boolean => {
  const family = normalize(a.family_group);
  if (!family || family !== normalize(b.family_group) || a.organization_id !== b.organization_id) return false;
  const ah = primaryHost(a);
  const bh = primaryHost(b);
  if ((!ah.email && !ah.name) || (!bh.email && !bh.name)) return true;
  if (ah.email && bh.email) return ah.email === bh.email;
  if (ah.name && bh.name) return ah.name === bh.name;
  return false; // Incomparable explicit identities must not hide a real handoff.
};

const previousVisitSegments = (r: VisitReservation, all: VisitReservation[]): VisitReservation[] => {
  const chain = [r];
  const seen = new Set([r.id]);
  let start = r.start_date;
  for (let i = 0; i < all.length; i++) {
    const previous = all.find(candidate => !seen.has(candidate.id) && isActiveVisitReservation(candidate) &&
      candidate.end_date === start && chain.every(segment => sameVisitOccupants(segment, candidate)));
    if (!previous) break;
    chain.push(previous);
    seen.add(previous.id);
    start = previous.start_date;
  }
  return chain;
};

export const isContinuationOfPreviousStay = (r: VisitReservation, all: VisitReservation[]): boolean =>
  isActiveVisitReservation(r) && all.some(previous => previous.id !== r.id &&
    isActiveVisitReservation(previous) && previous.end_date === r.start_date &&
    previousVisitSegments(previous, all).every(segment => sameVisitOccupants(segment, r)));

export const hasConsecutiveNextStay = (r: VisitReservation, all: VisitReservation[]): boolean =>
  isActiveVisitReservation(r) && all.some(next => next.id !== r.id &&
    isActiveVisitReservation(next) && next.start_date === r.end_date &&
    previousVisitSegments(r, all).every(segment => sameVisitOccupants(segment, next)));

export const getChainedEndDate = (r: VisitReservation, all: VisitReservation[]): string => {
  let end = r.end_date;
  if (!isActiveVisitReservation(r)) return end;
  const chain = previousVisitSegments(r, all);
  const seen = new Set([r.id]);
  for (let i = 0; i < all.length; i++) {
    const next = all.find(candidate => !seen.has(candidate.id) && isActiveVisitReservation(candidate) &&
      candidate.start_date === end && chain.every(previous => sameVisitOccupants(previous, candidate)));
    if (!next) break;
    seen.add(next.id);
    chain.push(next);
    end = next.end_date;
  }
  return end;
};

/** Prefer the new segment on transition day without changing its billing dates. */
export const findActiveVisitReservation = <T extends VisitReservation>(all: T[], today: string): T | undefined =>
  all.filter(r => isActiveVisitReservation(r) && r.start_date <= today && today <= r.end_date)
    .sort((a, b) => b.start_date.localeCompare(a.start_date))[0];

export const shouldShowDepartureChecklist = (r: VisitReservation, all: VisitReservation[]): boolean =>
  !hasConsecutiveNextStay(r, all);