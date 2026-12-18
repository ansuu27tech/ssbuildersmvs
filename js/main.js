/* ═══════════════════════════════════════════════════════════════
   SS BUILDERS MVS — Main Application Script
   ═══════════════════════════════════════════════════════════════ */

if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

// ── Shared site helpers (used by every page script) ────────────
var SSB = window.SSB = window.SSB || {};
SSB.prefersReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
SSB.lenis = null;

/** Height of the fixed navbar, used as the scroll offset for anchors. */
SSB.navOffset = function () {
  var nav = document.querySelector('.navbar');
  return nav ? nav.offsetHeight : 80;
};

/**
 * Scroll to a number (px), an element or a selector. Goes through Lenis when it
 * is running, so smooth scrolling never fights the native scroll.
 */
SSB.scrollTo = function (target, opts) {
  opts = opts || {};
  var top;
  if (typeof target === 'number') {
    top = target;
  } else {
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return;
    var offset = opts.offset != null ? opts.offset : SSB.navOffset();
    if (opts.center) {
      var r = el.getBoundingClientRect();
      top = r.top + window.scrollY - (window.innerHeight - r.height) / 2;
    } else {
      top = el.getBoundingClientRect().top + window.scrollY - offset;
    }
  }
  top = Math.max(0, top);
  if (SSB.lenis) {
    SSB.lenis.scrollTo(top, { duration: opts.duration || 1.4, force: true });
  } else {
    window.scrollTo({ top: top, behavior: SSB.prefersReducedMotion ? 'auto' : 'smooth' });
  }
};

// ── BFCache / Back-Navigation Restoration Handler ──────────────
// On bfcache restore, just refresh ScrollTrigger positions.
// Do NOT re-create animations — once:true must stay respected.
window.addEventListener('pageshow', function (event) {
  if (!event.persisted) return;
  if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh(true);
  if (SSB.lenis) SSB.lenis.start();
  document.body.style.overflow = '';
});

document.addEventListener('DOMContentLoaded', function () {
  // ── Accessibility: Mark decorative SVG icons as aria-hidden ──
  document.querySelectorAll('.navbar__link svg, .quick-action svg, .service-card svg, .luxury-footer svg, .btn svg, .feature-card svg, .bento-card svg')
    .forEach(function (svg) { svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); });

  // ── Footer year stays current without a redeploy ──
  document.querySelectorAll('[data-current-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /**
   * Builds every scroll animation once the page is visible. Declared as a
   * function statement so it exists before the loader logic below calls it.
   * Runs once per page load: ScrollTriggers created by other modules
   * (hero pin, About 3D, parallax) are kept, not killed.
   */
  function initAnimations() {
    // Each module starts on its own, so a failure in one (for example a rare
    // ScrollTrigger timing race) never stops the others from initialising.
    function safely(name, fn) {
      if (typeof fn !== 'function') return;
      try { fn(); } catch (e) { console.error('[' + name + '] init failed:', e); }
    }
    // The hero pin must exist first: every trigger below it depends on its spacer.
    safely('hero', window.initHeroCinematicGSAP);
    safely('animations', typeof initGSAPAnimations === 'function' ? initGSAPAnimations : null);
    safely('components', typeof initComponents === 'function' ? initComponents : null);
    safely('pages', window.initPagesAnimations);
    safely('kitchen', window.initKitchenSequence);

    // Refresh after lazy-loaded images settle so trigger positions stay exact
    if (typeof ScrollTrigger !== 'undefined') {
      var refresh = function () {
        try { ScrollTrigger.refresh(); } catch (e) { console.error('ScrollTrigger refresh failed:', e); }
      };
      safely('sort', function () { ScrollTrigger.sort(); });
      refresh();
      setTimeout(refresh, 600);
      window.addEventListener('load', refresh, { once: true });
    }
  }
  window.initAnimations = initAnimations;

  var _animationsInitCalled = false;
  function startAnimationsOnce() {
    if (_animationsInitCalled) return;
    _animationsInitCalled = true;
    var run = function () {
      try { initAnimations(); } catch (e) { console.error('Animation init error:', e); }
    };
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      run();
    } else {
      // CDN scripts can lag behind; give them a moment before falling back
      setTimeout(run, 500);
    }
  }

  function handleHashNavigation() {
    if (!window.location.hash || window.location.hash.length < 2) return;
    var target;
    try { target = document.querySelector(window.location.hash); } catch (e) { return; }
    if (!target) return;
    setTimeout(function () {
      if (window.location.hash === '#hero' || window.location.hash === '#top') {
        SSB.scrollTo(0);
      } else {
        SSB.scrollTo(target, { duration: 1.5 });
      }
    }, 150);
  }

  // ── Page Loader ──────────────────────────────────────────────
  var loader = document.querySelector('.loader');
  if (loader) {
    var hideLoader = function () {
      if (loader.classList.contains('hidden')) return;
      loader.classList.add('hidden');
      loader.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      startAnimationsOnce();
      try { handleHashNavigation(); } catch (e) { console.error('Hash nav error:', e); }
    };

    if (document.readyState === 'complete') {
      setTimeout(hideLoader, 100);
    } else {
      var loaderDelay = SSB.prefersReducedMotion ? 100 : 600;
      window.addEventListener('load', function () { setTimeout(hideLoader, loaderDelay); });
    }
    // Safety fallback: never hold the visitor behind the loader on slow networks
    setTimeout(hideLoader, 2500);
  } else {
    startAnimationsOnce();
    try { handleHashNavigation(); } catch (e) { console.error('Hash nav error:', e); }
  }

  // ── Lenis Smooth Scroll ──────────────────────────────────────
  // Off on touch devices (native momentum is better there) and for
  // visitors who ask for reduced motion.
  var isTouch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768;
  if (!isTouch && !SSB.prefersReducedMotion && typeof Lenis !== 'undefined') {
    try {
      SSB.lenis = new Lenis({
        duration: 1.2,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        orientation: 'vertical',
        smoothWheel: true,
      });

      if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        SSB.lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(function (time) { SSB.lenis.raf(time * 1000); });
        gsap.ticker.lagSmoothing(0);
      } else {
        var raf = function (time) {
          SSB.lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    } catch (e) {
      SSB.lenis = null;
      console.warn('Lenis unavailable, using native scroll');
    }
  }

  // ── Navbar ───────────────────────────────────────────────────
  var navbar = document.querySelector('.navbar');
  var navInner = navbar ? navbar.querySelector('.navbar__inner') : null;
  var navToggle = document.querySelector('.navbar__toggle');
  var mobileMenu = document.querySelector('.navbar__mobile-menu');
  var mobileOverlay = document.querySelector('.navbar__mobile-overlay');
  var navLinks = document.querySelectorAll('.navbar__link');

  function handleNavScroll() {
    if (!navbar) return;
    navbar.classList.toggle('scrolled', window.scrollY > 50);
  }
  handleNavScroll();

  /**
   * Collapse the desktop links into the menu button whenever they would not
   * fit on one line (any page, any width, any font), instead of letting them
   * run off the edge of the screen.
   */
  function updateNavCollapse() {
    if (!navbar || !navInner) return;
    navbar.classList.remove('navbar--collapsed');
    var overflowing = navInner.scrollWidth > navInner.clientWidth + 1;
    navbar.classList.toggle('navbar--collapsed', overflowing);
    if (!overflowing && window.innerWidth > 850 && mobileMenu && mobileMenu.classList.contains('open')) {
      closeMobileMenu(false);
    }
  }
  updateNavCollapse();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateNavCollapse);
  var navResizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(navResizeTimer);
    navResizeTimer = setTimeout(updateNavCollapse, 120);
  });

  // Active section highlighting (accounts for pinned containers)
  var sections = document.querySelectorAll('section[id]');
  function highlightNav() {
    if (!sections.length) return;
    var scrollPos = window.scrollY + 200;
    var currentId = '';
    sections.forEach(function (section) {
      var el = section.closest('.pin-spacer') || section;
      var top = el.offsetTop;
      if (scrollPos >= top && scrollPos < top + el.offsetHeight) {
        currentId = section.getAttribute('id');
      }
    });
    if (!currentId) return;
    navLinks.forEach(function (link) {
      var isActive = link.getAttribute('href') === '#' + currentId;
      link.classList.toggle('active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  // Smooth scroll to section (handles both anchor links and page links)
  function scrollToSection(e) {
    var href = this.getAttribute('href');
    if (!href) return;

    if (mobileMenu && mobileMenu.classList.contains('open')) {
      closeMobileMenu(false);
    }

    // Links to other pages (kitchen.html, index.html#contact…) navigate normally
    if (href.charAt(0) !== '#') {
      document.body.style.overflow = '';
      return;
    }

    e.preventDefault();
    if (href === '#hero' || href === '#top') {
      SSB.scrollTo(0, { duration: 1.2 });
    } else {
      SSB.scrollTo(href, { duration: 1.5 });
    }
    if (history.replaceState) history.replaceState(null, '', href);
  }

  navLinks.forEach(function (link) { link.addEventListener('click', scrollToSection); });

  // ── Mobile menu ─────────────────────────────────────────────
  var lastFocused = null;

  function openMobileMenu() {
    if (!mobileMenu || !navToggle) return;
    lastFocused = document.activeElement;
    navToggle.classList.add('active');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close navigation menu');
    mobileMenu.classList.add('open');
    if (mobileOverlay) mobileOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (SSB.lenis) SSB.lenis.stop();
    var firstLink = mobileMenu.querySelector('a');
    if (firstLink) setTimeout(function () { firstLink.focus({ preventScroll: true }); }, 50);
  }

  function closeMobileMenu(restoreFocus) {
    if (navToggle) {
      navToggle.classList.remove('active');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Open navigation menu');
    }
    if (mobileMenu) mobileMenu.classList.remove('open');
    if (mobileOverlay) mobileOverlay.classList.remove('open');
    document.body.style.overflow = '';
    if (SSB.lenis) SSB.lenis.start();
    if (restoreFocus !== false) {
      // Back to whatever opened the menu (Safari doesn't focus buttons on
      // click, so fall back to the menu button itself)
      var target = lastFocused && lastFocused !== document.body && document.contains(lastFocused) ? lastFocused : navToggle;
      if (target && target.focus) target.focus({ preventScroll: true });
    }
  }

  if (mobileOverlay) mobileOverlay.addEventListener('click', function () { closeMobileMenu(); });

  if (navToggle) {
    navToggle.setAttribute('aria-label', 'Open navigation menu');
    navToggle.addEventListener('click', function () {
      if (mobileMenu && mobileMenu.classList.contains('open')) closeMobileMenu();
      else openMobileMenu();
    });
  }

  // Escape closes the menu; Tab stays inside it while it is open
  document.addEventListener('keydown', function (e) {
    if (!mobileMenu || !mobileMenu.classList.contains('open')) return;
    if (e.key === 'Escape') {
      closeMobileMenu();
      return;
    }
    if (e.key === 'Tab') {
      var focusables = [navToggle].concat(Array.prototype.slice.call(mobileMenu.querySelectorAll('a, button')));
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // ── Scroll progress bar ─────────────────────────────────────
  var scrollProgress = document.querySelector('.scroll-progress');
  function updateScrollProgress() {
    if (!scrollProgress) return;
    var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    var progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    scrollProgress.style.transform = 'scaleX(' + progress + ')';
  }

  // ── Back to Top (legacy button, if a page still has one) ────
  var backToTop = document.querySelector('.back-to-top');
  function updateBackToTop() {
    if (!backToTop) return;
    backToTop.classList.toggle('visible', window.scrollY > 600);
  }
  if (backToTop) {
    backToTop.addEventListener('click', function () { SSB.scrollTo(0, { duration: 2 }); });
  }

  // ── Centralized Scroll Listener (rAF) ────────────────────────
  var scrollTicking = false;
  window.addEventListener('scroll', function () {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(function () {
      handleNavScroll();
      highlightNav();
      updateScrollProgress();
      updateBackToTop();
      scrollTicking = false;
    });
  }, { passive: true });
  updateScrollProgress();

  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ── Magnetic Buttons ─────────────────────────────────────────
  if (canHover && !SSB.prefersReducedMotion) {
    document.querySelectorAll('.magnetic-wrap').forEach(function (wrap) {
      var btn = wrap.querySelector('.btn');
      if (!btn) return;
      wrap.addEventListener('mousemove', function (e) {
        var rect = wrap.getBoundingClientRect();
        var x = e.clientX - rect.left - rect.width / 2;
        var y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = 'translate(' + (x * 0.3) + 'px, ' + (y * 0.3) + 'px)';
      });
      wrap.addEventListener('mouseleave', function () {
        btn.style.transition = 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
        btn.style.transform = 'translate(0, 0)';
        setTimeout(function () { btn.style.transition = ''; }, 400);
      });
    });
  }

  // ── Service Card Mouse Glow ──────────────────────────────────
  if (canHover) {
    document.querySelectorAll('.service-card').forEach(function (card) {
      var glow = card.querySelector('.service-card__glow');
      if (!glow) return;
      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        glow.style.left = (e.clientX - rect.left) + 'px';
        glow.style.top = (e.clientY - rect.top) + 'px';
      });
    });
  }

  // ── 3D Card Tilt Effect ──────────────────────────────────────
  if (canHover && !SSB.prefersReducedMotion) {
    document.querySelectorAll('.feature-card, .leader-card').forEach(function (card) {
      var frame = null;
      card.addEventListener('mousemove', function (e) {
        if (frame) return;
        frame = requestAnimationFrame(function () {
          frame = null;
          var rect = card.getBoundingClientRect();
          var x = (e.clientX - rect.left) / rect.width;
          var y = (e.clientY - rect.top) / rect.height;
          card.style.transform = 'perspective(1000px) rotateX(' + ((y - 0.5) * 8) + 'deg) rotateY(' + ((x - 0.5) * -8) + 'deg) translateY(-4px)';
        });
      });
      card.addEventListener('mouseleave', function () {
        if (frame) { cancelAnimationFrame(frame); frame = null; }
        card.style.transition = 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)';
        card.style.transform = '';
        setTimeout(function () { card.style.transition = ''; }, 600);
      });
    });
  }

  // ── Visibility Change Handler ────────────────────────────────
  // When the visitor returns to the tab, re-measure trigger positions
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.refresh();
    }
  });
});
