/**
 * Animated Starfield Background
 * Converted from React/SVG to vanilla JS canvas
 * Features: parallax layers, twinkling stars, constellation lines, nebulae
 */

const StarField = (() => {
  // Seeded random for deterministic placement
  function mulberry32(seed) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const NEBULA_COLORS = [
    '#006858', '#005068', '#304878', '#004848',
    '#283060', '#006050', '#402858', '#005870',
  ];

  const PARALLAX = [0.002, 0.006, 0.012];

  function generateStars(width, height, count, rng) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      const layer = rng() < 0.55 ? 0 : rng() < 0.7 ? 1 : 2;
      const baseR = layer === 0 ? 0.4 : layer === 1 ? 0.7 : 1.1;
      stars.push({
        x: rng() * width,
        y: rng() * height,
        r: baseR + rng() * (layer === 2 ? 0.8 : 0.4),
        opacity: 0.3 + rng() * 0.7,
        layer,
        twinkleSpeed: 2 + rng() * 5,
        twinkleOffset: rng() * Math.PI * 2,
      });
    }
    return stars;
  }

  function generateConstellations(stars, rng) {
    const constellations = [];
    const used = new Set();
    const candidates = stars
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s.layer >= 1);

    for (const { s: seed, i: seedIdx } of candidates) {
      if (used.has(seedIdx) || rng() > 0.15) continue;

      const group = [seedIdx];
      used.add(seedIdx);

      const nearby = candidates
        .filter(({ i }) => !used.has(i))
        .map(({ s: other, i }) => ({
          i,
          dist: Math.hypot(other.x - seed.x, other.y - seed.y),
        }))
        .filter(({ dist }) => dist < 180 && dist > 30)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 2 + Math.floor(rng() * 3));

      for (const { i } of nearby) {
        group.push(i);
        used.add(i);
      }

      if (group.length >= 2) {
        constellations.push({ stars: group, layer: seed.layer });
      }
    }
    return constellations;
  }

  function generateNebulae(width, height, rng) {
    const nebulae = [];

    const bgCount = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < bgCount; i++) {
      const size = 400 + rng() * 500;
      nebulae.push({
        x: rng() * width, y: rng() * height,
        rx: size + rng() * 200, ry: size * (0.4 + rng() * 0.5),
        rotation: rng() * 360,
        color: NEBULA_COLORS[Math.floor(rng() * NEBULA_COLORS.length)],
        opacity: 0.09 + rng() * 0.08,
      });
    }

    const midCount = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < midCount; i++) {
      const size = 180 + rng() * 320;
      nebulae.push({
        x: rng() * width, y: rng() * height,
        rx: size + rng() * 120, ry: size * (0.5 + rng() * 0.6),
        rotation: rng() * 360,
        color: NEBULA_COLORS[Math.floor(rng() * NEBULA_COLORS.length)],
        opacity: 0.12 + rng() * 0.08,
      });
    }

    const bloomCount = 3 + Math.floor(rng() * 2);
    for (let i = 0; i < bloomCount; i++) {
      const size = 60 + rng() * 140;
      nebulae.push({
        x: rng() * width, y: rng() * height,
        rx: size, ry: size * (0.6 + rng() * 0.4),
        rotation: rng() * 360,
        color: NEBULA_COLORS[Math.floor(rng() * NEBULA_COLORS.length)],
        opacity: 0.15 + rng() * 0.1,
      });
    }

    return nebulae;
  }

  function init() {
    const container = document.getElementById('starfield');
    if (!container) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const area = w * h;
    const count = Math.min(600, Math.max(200, Math.floor(area / 3500)));
    const rng = mulberry32(42);

    const stars = generateStars(w, h, count, rng);
    const constellations = generateConstellations(stars, rng);
    const nebulae = generateNebulae(w, h, rng);

    // Render nebulae as a single canvas (avoids expensive per-element blur/blend)
    const nebCanvas = document.createElement('canvas');
    nebCanvas.className = 'starfield-nebulae';
    nebCanvas.width = w;
    nebCanvas.height = h;
    nebCanvas.style.position = 'absolute';
    nebCanvas.style.inset = '0';
    nebCanvas.style.width = '100%';
    nebCanvas.style.height = '100%';
    const nCtx = nebCanvas.getContext('2d');
    nCtx.globalCompositeOperation = 'screen';
    nebulae.forEach((n) => {
      nCtx.save();
      nCtx.translate(n.x, n.y);
      nCtx.rotate((n.rotation * Math.PI) / 180);
      nCtx.globalAlpha = n.opacity;
      const grad = nCtx.createRadialGradient(0, 0, 0, 0, 0, Math.max(n.rx, n.ry));
      grad.addColorStop(0, n.color);
      grad.addColorStop(1, 'transparent');
      nCtx.fillStyle = grad;
      nCtx.scale(1, n.ry / n.rx);
      nCtx.beginPath();
      nCtx.arc(0, 0, n.rx, 0, Math.PI * 2);
      nCtx.fill();
      nCtx.restore();
    });
    container.appendChild(nebCanvas);

    // Render stars as SVG
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'starfield-svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');

    // Defs for glow gradients
    const defs = document.createElementNS(svgNS, 'defs');
    const glowColors = [
      { stops: [['#ffffff', '0.9', '0%'], ['#c8e8ff', '0.3', '50%'], ['#c8e8ff', '0', '100%']] },
      { stops: [['#ffffff', '1', '0%'], ['#d0f0ea', '0.4', '40%'], ['#d0f0ea', '0', '100%']] },
      { stops: [['#ffffff', '1', '0%'], ['#00e8d0', '0.5', '30%'], ['#00e8d0', '0', '100%']] },
    ];

    glowColors.forEach((gc, idx) => {
      const grad = document.createElementNS(svgNS, 'radialGradient');
      grad.id = `star-glow-${idx}`;
      gc.stops.forEach(([color, opacity, offset]) => {
        const stop = document.createElementNS(svgNS, 'stop');
        stop.setAttribute('offset', offset);
        stop.setAttribute('stop-color', color);
        stop.setAttribute('stop-opacity', opacity);
        grad.appendChild(stop);
      });
      defs.appendChild(grad);
    });
    svg.appendChild(defs);

    // Create layer groups
    const layers = [
      document.createElementNS(svgNS, 'g'),
      document.createElementNS(svgNS, 'g'),
      document.createElementNS(svgNS, 'g'),
    ];
    layers.forEach((g) => {
      g.classList.add('starfield-layer');
      svg.appendChild(g);
    });

    // Draw constellation lines
    constellations.forEach((c) => {
      const pathParts = [];
      for (let i = 0; i < c.stars.length - 1; i++) {
        const a = stars[c.stars[i]];
        const b = stars[c.stars[i + 1]];
        pathParts.push(`M${a.x},${a.y}L${b.x},${b.y}`);
      }
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', pathParts.join(''));
      path.setAttribute('stroke', 'rgba(100, 180, 200, 0.08)');
      path.setAttribute('stroke-width', c.layer === 2 ? '1' : '0.5');
      path.setAttribute('fill', 'none');
      layers[c.layer].appendChild(path);
    });

    // Draw stars
    stars.forEach((star) => {
      const g = document.createElementNS(svgNS, 'g');

      // Glow halo for mid/near stars (static opacity, no animate)
      if (star.layer >= 1) {
        const halo = document.createElementNS(svgNS, 'circle');
        halo.setAttribute('cx', star.x);
        halo.setAttribute('cy', star.y);
        halo.setAttribute('r', star.r * (star.layer === 2 ? 5 : 3));
        halo.setAttribute('fill', `url(#star-glow-${star.layer})`);
        halo.setAttribute('opacity', star.opacity * 0.5);
        g.appendChild(halo);
      }

      // Star core (static)
      const core = document.createElementNS(svgNS, 'circle');
      core.setAttribute('cx', star.x);
      core.setAttribute('cy', star.y);
      core.setAttribute('r', star.r);
      const fillColor = star.layer === 2 ? '#e0f8f4' : star.layer === 1 ? '#d8e8f0' : '#a0b0c0';
      core.setAttribute('fill', fillColor);
      core.setAttribute('opacity', star.opacity);
      g.appendChild(core);

      layers[star.layer].appendChild(g);
    });

    container.appendChild(svg);

    // Parallax on mouse move — uses CSS transition for smooth GPU-composited animation
    function onMouseMove(e) {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const mx = (e.clientX - cx) / cx;
      const my = (e.clientY - cy) / cy;

      for (let i = 0; i < 3; i++) {
        const px = mx * PARALLAX[i] * window.innerWidth;
        const py = my * PARALLAX[i] * window.innerHeight;
        layers[i].style.transform = `translate3d(${px}px, ${py}px, 0)`;
      }
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true });

    // Cleanup function (not needed for static pages, but good practice)
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
    };
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', StarField.init);
