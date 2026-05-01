/**
 * HTML Includes
 * Loads partial HTML files into elements with [data-include] attribute.
 */

const Includes = (() => {
  async function loadInclude(el) {
    const file = el.getAttribute('data-include');
    if (!file) return;

    try {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`Failed to load ${file}`);
      el.innerHTML = await response.text();
    } catch (err) {
      console.warn(`Include failed: ${file}`, err);
    }
  }

  async function init() {
    const elements = document.querySelectorAll('[data-include]');
    await Promise.all(Array.from(elements).map(loadInclude));

    // Re-init components that depend on included content
    if (window.Presentation) Presentation.init();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', Includes.init);
