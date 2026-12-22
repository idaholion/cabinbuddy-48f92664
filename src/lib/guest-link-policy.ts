export function validGuestLinkHours(hours: number): boolean {
  return Number.isInteger(hours) && hours >= 1 && hours <= 8760;
}
