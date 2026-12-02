(() => {
  try {
    if (localStorage.getItem('bimdev-theme') === 'dark') {
      document.documentElement.dataset.theme = 'dark';
    }
  } catch {
    // A blocked preference store still leaves the light theme usable.
  }
})();
