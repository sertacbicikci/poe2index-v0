// Level bands are local navigation hints. Equipment-dependent swaps stay manual.
export function byLevel(plan, level) {
  return plan.route.reduce((selected, [min, index]) =>
    level >= min ? index : selected, plan.route[0][1]);
}

export function exampleAt(buildId, variant, level) {
  const key = variant.label;
  if (buildId === "ronarray-cyclone-master-at-arms") {
    if (key === "Lvl 1-23") return level <= 10 ? 0 : level <= 20 ? 1 : 2;
    if (key === "Lvl 23-46") return level < 31 ? 2 : 3;
  }
  if (buildId === "ronarray-whirling-martial-artist" && key === "Lvl 1-23")
    return level <= 10 ? 0 : 1;
  if (buildId === "screamheart-shadow-daggers" && key.includes("Start Here"))
    return level <= 10 ? 0 : 1;
  if (buildId === "ice-strike-invoker") {
    if (key === "ACT 1") return level < 14 ? 0 : 1;
    if (key === "ACT 2") return level < 22 ? 1 : 2;
    if (key === "ACT 3") return level < 41 ? 3 : 4;
  }
  return variant.example;
}

export function guideUrl(base, sourceId) {
  const url = new URL(base);
  if (sourceId) url.searchParams.set("ws-ngf5-f7d82102-7e77-4a44-ad24-33b67e8ae7bf", "activeVariantId," + sourceId);
  return url.href;
}
