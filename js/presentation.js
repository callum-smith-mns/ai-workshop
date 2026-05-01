/**
 * Presentation Mode & Part Navigation
 * Toggles between blog-style reading and full-screen slide presentation.
 * Supports multiple parts with hash-based navigation.
 * Keyboard: ArrowRight/Space/Click = next, ArrowLeft = prev, Escape = exit
 */

const Presentation = (() => {
  let currentSlide = 0;
  let slides = [];
  let isActive = false;

  function getActivePartSlides() {
    const activePart = document.querySelector('.part--active');
    return activePart ? activePart.querySelectorAll('.slide') : [];
  }

  function showSlide(index) {
    slides.forEach((s, i) => {
      s.classList.toggle('slide--active', i === index);
    });
    currentSlide = index;
    updateCounter();
  }

  function updateCounter() {
    const counter = document.querySelector('.presentation-controls__counter');
    if (counter) {
      counter.textContent = `${currentSlide + 1} / ${slides.length}`;
    }
  }

  function next() {
    if (currentSlide < slides.length - 1) {
      showSlide(currentSlide + 1);
    }
  }

  function prev() {
    if (currentSlide > 0) {
      showSlide(currentSlide - 1);
    }
  }

  function enter() {
    slides = Array.from(getActivePartSlides());
    if (slides.length === 0) return;

    isActive = true;
    document.body.classList.add('presentation-mode');
    showSlide(0);
    updateToggleButton();
  }

  function exit() {
    isActive = false;
    document.body.classList.remove('presentation-mode');
    slides.forEach((s) => s.classList.remove('slide--active'));
    updateToggleButton();
  }

  function toggle() {
    if (isActive) {
      exit();
    } else {
      enter();
    }
  }

  function updateToggleButton() {
    const btn = document.getElementById('presentation-toggle');
    if (btn) {
      btn.textContent = isActive ? '✕ Exit' : '▶ Present';
      btn.classList.toggle('btn--active', isActive);
    }
  }

  function onKeyDown(e) {
    if (!isActive) return;

    switch (e.key) {
      case 'ArrowRight':
      case ' ':
        e.preventDefault();
        next();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        prev();
        break;
      case 'Escape':
        exit();
        break;
    }
  }

  function init() {
    const toggleBtn = document.getElementById('presentation-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', toggle);
    }

    const prevBtn = document.getElementById('pres-prev');
    const nextBtn = document.getElementById('pres-next');
    const exitBtn = document.getElementById('pres-exit');
    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);
    if (exitBtn) exitBtn.addEventListener('click', exit);

    // Left click advances slide (except on buttons)
    document.addEventListener('click', (e) => {
      if (!isActive) return;
      if (e.target.closest('button, a, .presentation-controls')) return;
      next();
    });

    document.addEventListener('keydown', onKeyDown);
  }

  return { init, toggle, next, prev };
})();

/**
 * Part Navigation
 * Switches between content parts and syncs with URL hash.
 */
const Parts = (() => {
  function switchTo(partId) {
    // Update parts
    document.querySelectorAll('.part').forEach((p) => {
      p.classList.toggle('part--active', p.id === partId);
    });

    // Update nav tabs
    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.classList.toggle('nav-tab--active', tab.getAttribute('data-part') === partId);
    });

    // Update hash without scrolling
    history.replaceState(null, '', `#${partId}`);

    // If in presentation mode, reload slides for new part
    if (document.body.classList.contains('presentation-mode')) {
      Presentation.toggle(); // exit
      Presentation.toggle(); // re-enter with new part
    }
  }

  function onHashChange() {
    const hash = window.location.hash.replace('#', '');
    if (hash && document.getElementById(hash)) {
      switchTo(hash);
    }
  }

  function init() {
    // Tab click handlers
    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        const partId = tab.getAttribute('data-part');
        switchTo(partId);
      });
    });

    // Handle initial hash on page load
    window.addEventListener('hashchange', onHashChange);
    const initialHash = window.location.hash.replace('#', '');
    if (initialHash && document.getElementById(initialHash)) {
      switchTo(initialHash);
    }
  }

  return { init, switchTo };
})();

document.addEventListener('DOMContentLoaded', () => {
  Presentation.init();
  Parts.init();
});
