/**
 * Public feature lists must only show capabilities the app actually offers
 * today. The feature admin screen keeps the full list so a hidden entry can
 * be turned back on later.
 */

export interface VisibilityFeature {
  feature_key: string;
  category: string;
  is_active: boolean;
}

export interface VisibleFeaturesByCategory<T> {
  hostFeatures: T[];
  adminFeatures: T[];
}

export function visibleFeaturesByCategory<T extends VisibilityFeature>(
  features: readonly T[]
): VisibleFeaturesByCategory<T> {
  // Guest Access is deliberately withheld during supervisor-only development,
  // even if the managed feature row was previously switched on.
  const active = features.filter((feature) => feature.is_active && feature.feature_key !== 'guest_access');

  return {
    hostFeatures: active.filter((feature) => feature.category === 'host'),
    adminFeatures: active.filter((feature) => feature.category === 'admin'),
  };
}
