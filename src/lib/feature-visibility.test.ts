import { test, expect } from "bun:test";
import { visibleFeaturesByCategory } from "./feature-visibility";

const features = [
  {
    feature_key: "calendar_management",
    category: "host",
    is_active: true,
    title: "Calendar Management",
  },
  {
    feature_key: "guest_access",
    category: "host",
    is_active: false,
    title: "Guest Access",
  },
  {
    feature_key: "financial_tracking",
    category: "admin",
    is_active: true,
    title: "Financial Tracking",
  },
  {
    feature_key: "data_backup",
    category: "admin",
    is_active: false,
    title: "Data Backup",
  },
];

test("hidden features never appear in the public feature lists", () => {
  const { hostFeatures, adminFeatures } = visibleFeaturesByCategory(features);

  expect(hostFeatures.map((f) => f.feature_key)).toEqual(["calendar_management"]);
  expect(adminFeatures.map((f) => f.feature_key)).toEqual(["financial_tracking"]);
});

test("Guest Access remains hidden even when its managed flag is on", () => {
  const restored = features.map((f) =>
    f.feature_key === "guest_access" ? { ...f, is_active: true } : f
  );

  const { hostFeatures, adminFeatures } = visibleFeaturesByCategory(restored);

  expect(hostFeatures.map((f) => f.feature_key)).toEqual(["calendar_management"]);
  expect(adminFeatures.map((f) => f.feature_key)).toEqual(["financial_tracking"]);
});
