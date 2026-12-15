// Stamps the theme before first paint (D-43). Same logic as src/app/theme.ts; the key is pinned by tests/config.test.ts.
(() => {
  try {
    const stored = localStorage.getItem('acda.theme');
    const theme = stored === 'dark' || stored === 'light' ? stored : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
  } catch {
    // No storage or no matchMedia: the bundle stamps the theme when it runs.
  }
})();
