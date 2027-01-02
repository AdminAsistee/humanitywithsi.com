// Three samples per URL per profile. The CLI defaults to mobile emulation.
const desktop = process.env.AUDIT_PROFILE === 'desktop';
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
        'largest-contentful-paint': limit('error', 2500),
        'cumulative-layout-shift': limit('error', 0.10),
        'total-blocking-time': limit('warn', 300),
        'first-contentful-paint': limit('warn', 1800),
      },
    },
    upload: {target: 'temporary-public-storage'},
  },
};
