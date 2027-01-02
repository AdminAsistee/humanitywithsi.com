// Three samples per URL per profile. The CLI defaults to mobile emulation.
const desktop = process.env.AUDIT_PROFILE === 'desktop';
// Slowest three-run median across home, guide and portal for each metric.
// First green run: https://github.com/AdminAsistee/humanitywithsi.com/actions/runs/53241606591
const baseline = desktop
  ? {lcp: 584.8463, cls: 0.0444, tbt: 0, fcp: 327.2695}
  : {lcp: 2104.0971, cls: 0.0933, tbt: 0, fcp: 1356.1456};
// Keep failure limits within the release ceilings and allow timing variation on hosted runners.
// Round LCP up to the next 50 ms after a 300 ms allowance. Round CLS up in 0.005 steps.
const lcp = Math.min(2500, Math.ceil((baseline.lcp + 300) / 50) * 50);
const cls = Math.min(0.10, Math.ceil(baseline.cls * 200) / 200);
const limit = (level, maxNumericValue) => [level, {maxNumericValue, aggregationMethod: 'median'}];
const score = (level, minScore) => [level, {minScore, aggregationMethod: 'median'}];
module.exports = {
  ci: {
    collect: {numberOfRuns: 3, settings: desktop ? {preset: 'desktop'} : {}},
    assert: {
      assertions: {
        'categories:performance': score('error', 0.90),
        'categories:accessibility': score('error', 0.95),
        'categories:best-practices': score('error', 0.95),
        'categories:seo': score('warn', 0.90),
        'largest-contentful-paint': limit('error', lcp),
        'cumulative-layout-shift': limit('error', cls),
        'total-blocking-time': limit('warn', baseline.tbt),
        'first-contentful-paint': limit('warn', baseline.fcp),
      },
    },
    upload: {target: 'temporary-public-storage'},
  },
};
