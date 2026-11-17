/**
 * cstream (TEAstream) — Lenis Smooth Scroll + GSAP ScrollTrigger Choreography
 */
(function () {
  // 1. Initialize Lenis Smooth Scrolling
  let lenis = null;
  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95
    });

    // Anchor link smooth scroll integration
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const targetId = anchor.getAttribute('href');
        if (targetId && targetId.length > 1) {
          const el = document.querySelector(targetId);
          if (el) {
            e.preventDefault();
            lenis.scrollTo(el, { offset: -64 });
          }
        }
      });
    });
  }

  // Sticky navbar background state
  const navbar = document.getElementById('navbar');
  const updateNav = (scrollY) => {
    if (!navbar) return;
    if (scrollY > 36) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');
  };

  if (lenis) {
    lenis.on('scroll', ({ scroll }) => {
      updateNav(scroll);
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
    });
  } else {
    window.addEventListener('scroll', () => updateNav(window.scrollY), { passive: true });
  }

  // 2. GSAP + ScrollTrigger Setup
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);

  // Sync GSAP Ticker with Lenis
  if (lenis) {
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  // Hero Entrance Animation
  gsap.from('.reveal-hero', {
    y: 28,
    opacity: 0,
    duration: 0.85,
    stagger: 0.1,
    ease: 'power3.out',
    clearProps: 'transform'
  });

  // Section Header Reveals
  gsap.utils.toArray('.gs-reveal').forEach((el) => {
    gsap.from(el, {
      y: 32,
      opacity: 0,
      duration: 0.8,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 84%',
        toggleActions: 'play none none reverse'
      }
    });
  });

  // Staggered Grids
  gsap.utils.toArray('.comparison-grid, .security-grid, .downloads-grid').forEach((grid) => {
    const cards = grid.querySelectorAll('.gs-stagger');
    gsap.from(cards, {
      y: 36,
      opacity: 0,
      duration: 0.7,
      stagger: 0.12,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: grid,
        start: 'top 82%',
        toggleActions: 'play none none reverse'
      }
    });
  });

  // Pipeline Steps Animation
  gsap.from('.gs-step', {
    y: 40,
    opacity: 0,
    scale: 0.96,
    duration: 0.7,
    stagger: 0.12,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '.pipeline-steps',
      start: 'top 80%',
      toggleActions: 'play none none reverse'
    }
  });

  // Platform Pills Wave
  gsap.from('.gs-platform', {
    x: -24,
    opacity: 0,
    duration: 0.55,
    stagger: 0.05,
    ease: 'power2.out',
    scrollTrigger: {
      trigger: '.platforms-grid',
      start: 'top 82%',
      toggleActions: 'play none none reverse'
    }
  });

  // 3. Scroll-Driven Three.js Scene Choreography
  const s = window.TEAStreamSceneState;
  if (!s) return;

  const phases = [
    {
      trigger: '#features',
      to: { groupX: 0.0, groupY: 0.3, camX: -0.8, camZ: 9.4, orbitRadius: 3.6, packetSpeed: 1.4, shieldOpacity: 0.25 }
    },
    {
      trigger: '#architecture',
      to: { groupX: -2.1, groupY: -0.1, camX: 0.8, camZ: 7.4, orbitRadius: 3.1, packetSpeed: 2.2, coreScale: 1.15, shieldOpacity: 0.38 }
    },
    {
      trigger: '#platforms',
      to: { groupX: 2.2, groupY: 0.1, camX: -1.1, camZ: 8.2, orbitRadius: 4.1, packetSpeed: 1.8, coreScale: 0.95, shieldOpacity: 0.22 }
    },
    {
      trigger: '#security',
      to: { groupX: 0.0, groupY: 0.0, camX: 0.0, camZ: 6.4, orbitRadius: 2.7, packetSpeed: 1.0, coreScale: 1.2, shieldOpacity: 0.65 }
    },
    {
      trigger: '#downloads',
      to: { groupX: 0.0, groupY: 0.4, camX: 0.0, camZ: 8.8, orbitRadius: 3.8, packetSpeed: 1.6, coreScale: 1.0, shieldOpacity: 0.3 }
    }
  ];

  phases.forEach((p) => {
    gsap.to(s, {
      ...p.to,
      ease: 'none',
      scrollTrigger: {
        trigger: p.trigger,
        start: 'top bottom',
        end: 'center center',
        scrub: 1.1
      }
    });
  });
})();
