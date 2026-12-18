/* ═══════════════════════════════════════════════════════════════
   SS BUILDERS MVS — Extended Pages & Sections Scripts
   Safe for re-initialization: guards against duplicate listeners
   ═══════════════════════════════════════════════════════════════ */

(function() {
  'use strict';

  var _pagesInitialized = false;
  var _pagesAnimationsInitialized = false;

  document.addEventListener('DOMContentLoaded', function() {
    if (!_pagesInitialized) {
      initQuickActions();
      initConstructionCalculator();
      initProjectModals();
      _pagesInitialized = true;
    }
  });

  window.initPagesAnimations = function() {
    initWorkflowAnimations();
    initWhyUsAnimations();
    initBrandsAnimations();

    // Page-specific inits
    if (document.querySelector('.process-timeline')) {
      initProcessPage();
    }
    if (document.querySelector('.materials-hero') || document.querySelector('.materials__grid')) {
      initMaterialsPage();
    }
    if (document.querySelector('.gallery__masonry')) {
      initGalleryPage();
    }

    _pagesAnimationsInitialized = true;
  };

  // ══════════════════════════════════════════════════════════════
  // FLOATING QUICK ACTIONS
  // ══════════════════════════════════════════════════════════════
  function initQuickActions() {
    var quickActions = document.querySelector('.quick-actions');
    if (!quickActions) return;

    // Also hide the old back-to-top button if quick actions exist
    var oldBackToTop = document.querySelector('.back-to-top');
    if (oldBackToTop) oldBackToTop.style.display = 'none';

    var isQuickActionsScrolling = false;
    var hero = document.querySelector('#hero.ch, .ch');

    // Show the buttons once the visitor has scrolled past the (pinned) hero
    function quickActionsThreshold() {
      if (!hero) return 300; // sub-pages: after 300px
      var spacer = hero.parentElement && hero.parentElement.classList.contains('pin-spacer') ? hero.parentElement : hero;
      return Math.max(300, spacer.offsetTop + spacer.offsetHeight - window.innerHeight * 0.6);
    }

    // Step aside while the footer's last lines (copyright, legal links,
    // studio credit) are on screen, so the floating buttons never cover them.
    var footerEndInView = false;
    var footerEnds = document.querySelectorAll('.luxury-footer__bottom, .pm-credit-row');
    if (footerEnds.length && 'IntersectionObserver' in window) {
      var seen = new Set();
      var footerObserver = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) seen.add(entry.target);
          else seen.delete(entry.target);
        });
        footerEndInView = seen.size > 0;
        updateQuickActions();
      });
      footerEnds.forEach(function(el) { footerObserver.observe(el); });
    }

    function updateQuickActions() {
      quickActions.classList.toggle('visible', !footerEndInView && window.scrollY > quickActionsThreshold());
      isQuickActionsScrolling = false;
    }

    window.addEventListener('scroll', function() {
      if (isQuickActionsScrolling) return;
      isQuickActionsScrolling = true;
      window.requestAnimationFrame(updateQuickActions);
    }, { passive: true });

    function scrollTo(target) {
      if (window.SSB && SSB.scrollTo) SSB.scrollTo(target);
      else window.scrollTo({ top: typeof target === 'number' ? target : 0, behavior: 'smooth' });
    }

    // Scroll to top
    var topBtn = quickActions.querySelector('.quick-action--top');
    if (topBtn) {
      topBtn.addEventListener('click', function() { scrollTo(0); });
    }

    // Book consultation — scroll to contact
    var consultBtn = quickActions.querySelector('.quick-action--consult');
    if (consultBtn) {
      consultBtn.addEventListener('click', function() {
        if (document.querySelector('#contact')) scrollTo('#contact');
      });
    }

    // Calculator toggle
    var calcBtn = quickActions.querySelector('.quick-action--calc');
    var panel = document.querySelector('.calc-panel');
    if (calcBtn && panel) {
      calcBtn.setAttribute('aria-expanded', 'false');
      calcBtn.setAttribute('aria-controls', panel.id || 'calc-panel');
      calcBtn.addEventListener('click', function() {
        var willOpen = !panel.classList.contains('open');
        panel.classList.toggle('open', willOpen);
        calcBtn.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) {
          var area = panel.querySelector('#calc-area');
          if (area) setTimeout(function() { area.focus({ preventScroll: true }); }, 250);
        }
      });
    }
  }

  // ══════════════════════════════════════════════════════════════
  // CONSTRUCTION CALCULATOR
  // ══════════════════════════════════════════════════════════════
  function initConstructionCalculator() {
    var panel = document.querySelector('.calc-panel');
    if (!panel) return;

    var calcBtn = document.querySelector('.quick-action--calc');
    function closePanel(returnFocus) {
      if (!panel.classList.contains('open')) return;
      panel.classList.remove('open');
      if (calcBtn) {
        calcBtn.setAttribute('aria-expanded', 'false');
        if (returnFocus) calcBtn.focus({ preventScroll: true });
      }
    }

    var closeBtn = panel.querySelector('.calc-panel__close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function() { closePanel(true); });
    }

    // Close on ESC
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') closePanel(true);
    });

    // Calculate
    var areaInput = panel.querySelector('#calc-area');
    var typeSelect = panel.querySelector('#calc-type');
    var interiorCheck = panel.querySelector('#calc-interior');
    var exteriorCheck = panel.querySelector('#calc-exterior');
    var resultValue = panel.querySelector('.calc-result__value');

    function calculate() {
      if (!areaInput || !resultValue) return;
      var area = parseFloat(areaInput.value) || 0;
      if (area <= 0) {
        resultValue.textContent = '₹0';
        return;
      }
      area = Math.min(area, 1000000); // keep absurd inputs from producing nonsense totals

      var rate = 1550; // base rate per sq.ft.
      var type = typeSelect ? typeSelect.value : 'residential';

      switch(type) {
        case 'commercial': rate = 1750; break;
        case 'luxury-villa': rate = 2200; break;
        case 'renovation': rate = 1200; break;
        default: rate = 1550;
      }

      if (interiorCheck && interiorCheck.checked) rate += 350;
      if (exteriorCheck && exteriorCheck.checked) rate += 200;

      var total = area * rate;
      var formatted = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(total);

      resultValue.textContent = formatted;
    }

    if (areaInput) areaInput.addEventListener('input', calculate);
    if (typeSelect) typeSelect.addEventListener('change', calculate);
    if (interiorCheck) interiorCheck.addEventListener('change', calculate);
    if (exteriorCheck) exteriorCheck.addEventListener('change', calculate);
  }

  // ══════════════════════════════════════════════════════════════
  // PROJECT DETAIL MODALS
  // ══════════════════════════════════════════════════════════════
  function initProjectModals() {
    var overlay = document.querySelector('.project-modal-overlay');
    if (!overlay) return;

    var modal = overlay.querySelector('.project-modal');
    var closeBtn = overlay.querySelector('.project-modal__close');

    // Project data
    var projectData = {
      'luxury-villa': {
        type: 'Luxury Villa',
        title: 'Luxury Villa Project',
        area: '4,200 sq.ft.',
        location: 'Bengaluru',
        completion: 'December 2024',
        timeline: '14 months',
        materials: ['UltraTech Cement', 'JSW Steel', 'Kajaria Tiles', 'Asian Paints', 'Havells Electricals'],
        review: '"Building our luxury villa with SS BUILDERS was the best decision we made. The quality of construction is phenomenal!"',
        reviewer: 'Suresh Menon — Villa Client'
      },
      'commercial': {
        type: 'Commercial',
        title: 'Commercial Complex',
        area: '8,000 sq.ft.',
        location: 'Chennai',
        completion: 'March 2025',
        timeline: '18 months',
        materials: ['ACC Cement', 'JSW Steel', 'Finolex Wiring', 'Astral Pipes', 'Havells Electricals'],
        review: '"The team\'s professionalism was outstanding. They delivered our commercial space on time and within budget."',
        reviewer: 'Priya Natarajan — Commercial Client'
      },
      'interior': {
        type: 'Interior Design',
        title: 'Luxury Interior Design',
        area: '1,800 sq.ft.',
        location: 'Ranipet',
        completion: 'June 2024',
        timeline: '4 months',
        materials: ['Asian Paints', 'Kajaria Tiles', 'Havells Lighting', 'Designer Doors', 'UPVC Windows'],
        review: '"They transformed our old home into a modern, elegant space with minimal disruption."',
        reviewer: 'Abdul Rahman — Renovation Client'
      },
      'exterior': {
        type: 'Exterior Design',
        title: 'Modern Exterior Design',
        area: '3,000 sq.ft.',
        location: 'Melvisharam',
        completion: 'August 2024',
        timeline: '3 months',
        materials: ['Asian Paints Apex', 'Natural Stone', 'Weather-resistant Cladding', 'Landscape Materials'],
        review: '"The exterior transformation exceeded our expectations. Our home looks brand new!"',
        reviewer: 'Fathima Begum — Residential Client'
      }
    };

    var lastTrigger = null;

    /**
     * Fill the modal from the card the visitor clicked. The card's own data-*
     * attributes win, so the popup always matches what the card shows; the
     * table above only fills in what a card does not carry (the review).
     */
    function openModal(projectKey, card) {
      var base = projectData[projectKey] || {};
      var ds = card ? card.dataset : {};
      var cardTitle = card && card.querySelector('.project-card__title');
      var cardType = card && card.querySelector('.project-card__type');
      var data = {
        type: cardType ? cardType.textContent.trim() : base.type,
        title: cardTitle ? cardTitle.textContent.trim() : base.title,
        area: ds.area || base.area,
        location: ds.location || base.location,
        completion: ds.completion || base.completion,
        timeline: ds.timeline || base.timeline,
        materials: ds.materials ? ds.materials.split(',').map(function(m) { return m.trim(); }).filter(Boolean) : (base.materials || []),
        review: base.review,
        reviewer: base.reviewer
      };

      var typeEl = modal.querySelector('.project-modal__type');
      var titleEl = modal.querySelector('.project-modal__title');
      var details = modal.querySelectorAll('.project-modal__detail-value');
      var tagsContainer = modal.querySelector('.project-modal__material-tags');
      var reviewBox = modal.querySelector('.project-modal__review');
      var reviewText = modal.querySelector('.project-modal__review-text');
      var reviewAuthor = modal.querySelector('.project-modal__review-author');

      if (typeEl) typeEl.textContent = data.type || '';
      if (titleEl) titleEl.textContent = data.title || '';
      [data.area, data.location, data.completion, data.timeline].forEach(function(value, i) {
        if (details[i]) details[i].textContent = value || '—';
      });

      if (tagsContainer) {
        tagsContainer.textContent = '';
        data.materials.forEach(function(m) {
          var tag = document.createElement('span');
          tag.className = 'project-modal__material-tag';
          tag.textContent = m;
          tagsContainer.appendChild(tag);
        });
      }

      if (reviewBox) reviewBox.style.display = data.review ? '' : 'none';
      if (reviewText) reviewText.textContent = data.review || '';
      if (reviewAuthor) reviewAuthor.textContent = data.reviewer || '';

      lastTrigger = card || document.activeElement;
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (window.SSB && SSB.lenis) SSB.lenis.stop();
      if (closeBtn) setTimeout(function() { closeBtn.focus({ preventScroll: true }); }, 60);
    }

    function closeModal() {
      if (!overlay.classList.contains('open')) return;
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (window.SSB && SSB.lenis) SSB.lenis.start();
      if (lastTrigger && lastTrigger.focus) lastTrigger.focus({ preventScroll: true });
    }

    var keyMap = {
      'luxury villa': 'luxury-villa',
      'commercial': 'commercial',
      'interior design': 'interior',
      'exterior design': 'exterior'
    };

    // Cards open the modal by click, Enter or Space
    document.querySelectorAll('.project-card[data-modal-target]').forEach(function(card) {
      var typeEl = card.querySelector('.project-card__type');
      var titleEl = card.querySelector('.project-card__title');
      var typeText = typeEl ? typeEl.textContent.trim().toLowerCase() : '';
      var key = keyMap[typeText] || typeText.replace(/\s+/g, '-');

      card.style.cursor = 'pointer';
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-haspopup', 'dialog');
      if (titleEl) card.setAttribute('aria-label', 'View details: ' + titleEl.textContent.trim());

      card.addEventListener('click', function() { openModal(key, card); });
      card.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(key, card);
        }
      });
    });

    // Close handlers
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) closeModal();
    });
    document.addEventListener('keydown', function(e) {
      if (!overlay.classList.contains('open')) return;
      if (e.key === 'Escape') closeModal();
      // Keep keyboard focus inside the dialog
      if (e.key === 'Tab') {
        var focusables = modal.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!modal.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // ══════════════════════════════════════════════════════════════
  // WORKFLOW ANIMATIONS (GSAP)
  // ══════════════════════════════════════════════════════════════
  function initWorkflowAnimations() {
    var steps = document.querySelectorAll('.workflow__step');
    if (!steps.length || typeof gsap === 'undefined') {
      // Fallback: just reveal them
      steps.forEach(function(s) { s.classList.add('revealed'); });
      return;
    }

    steps.forEach(function(step, i) {
      gsap.fromTo(step, {
        opacity: 0,
        y: 40,
      }, {
        opacity: 1,
        y: 0,
        duration: 0.6,
        delay: i * 0.15,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: step,
          start: 'top 85%',
          once: true
        },
        onComplete: function() {
          // Add CSS class to maintain visibility, then safely clear inline styles
          step.classList.add('revealed');
          gsap.set(step, { clearProps: 'opacity,transform' });
        }
      });
    });
  }

  // ══════════════════════════════════════════════════════════════
  // WHY US ANIMATIONS
  // ══════════════════════════════════════════════════════════════
  function initWhyUsAnimations() {
    var cards = document.querySelectorAll('.why-us__card');
    var vsBadge = document.querySelector('.why-us__vs-badge');
    var triggerEl = document.querySelector('.why-us__versus');
    if (!cards.length || typeof gsap === 'undefined' || !triggerEl) return;

    gsap.fromTo(cards[0], { opacity: 0, x: -60 }, {
      opacity: 1, clearProps: 'opacity,transform', x: 0, duration: 0.8, ease: 'power2.out',
      scrollTrigger: { trigger: triggerEl, start: 'top 80%', once: true }
    });

    if (vsBadge) {
      gsap.fromTo(vsBadge, { opacity: 0, scale: 0 }, {
        opacity: 1, clearProps: 'opacity,transform', scale: 1, duration: 0.5, delay: 0.3, ease: 'back.out(1.7)',
        scrollTrigger: { trigger: triggerEl, start: 'top 80%', once: true }
      });
    }

    if (cards[1]) {
      gsap.fromTo(cards[1], { opacity: 0, x: 60 }, {
        opacity: 1, clearProps: 'opacity,transform', x: 0, duration: 0.8, delay: 0.2, ease: 'power2.out',
        scrollTrigger: { trigger: triggerEl, start: 'top 80%', once: true }
      });
    }
  }

  // ══════════════════════════════════════════════════════════════
  // BRANDS ANIMATIONS
  // ══════════════════════════════════════════════════════════════
  function initBrandsAnimations() {
    var brandCards = document.querySelectorAll('.brand-card');
    if (!brandCards.length || typeof gsap === 'undefined') return;

    brandCards.forEach(function(card, i) {
      gsap.fromTo(card, {
        opacity: 0,
        y: 30,
        scale: 0.9
      }, {
        opacity: 1, clearProps: 'opacity,transform',
        y: 0,
        scale: 1,
        duration: 0.5,
        delay: i * 0.08,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 90%',
          once: true
        }
      });
    });
  }

  // ══════════════════════════════════════════════════════════════
  // PROCESS PAGE
  // ══════════════════════════════════════════════════════════════
  function initProcessPage() {
    var timeline = document.querySelector('.process-timeline');
    var progressBar = timeline ? timeline.querySelector('.process-timeline__progress') : null;
    var steps = timeline ? timeline.querySelectorAll('.process-step') : [];
    if (!steps.length) return;

    // GSAP stagger entrance
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      steps.forEach(function(step, i) {
        gsap.fromTo(step, {
          opacity: 0,
          x: -40,
        }, {
          opacity: 1, clearProps: 'opacity,transform',
          x: 0,
          duration: 0.6,
          delay: i * 0.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: step,
            start: 'top 85%',
            once: true
          }
        });
      });
    }

    // Progress bar follows scroll via GSAP ScrollTrigger
    if (progressBar && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.to(progressBar, {
        height: '100%',
        ease: 'none',
        scrollTrigger: {
          trigger: timeline,
          start: 'top center',
          end: 'bottom center',
          scrub: true
        }
      });
    }

    // Expand on click (mobile-friendly) - Guarded for re-initialization
    if (!_pagesAnimationsInitialized) {
      steps.forEach(function(step) {
        var content = step.querySelector('.process-step__content');
        if (content) {
          content.addEventListener('click', function() {
            // Close others
            steps.forEach(function(s) {
              if (s !== step) {
                var otherContent = s.querySelector('.process-step__content');
                if (otherContent) otherContent.classList.remove('expanded');
              }
            });
            content.classList.toggle('expanded');
          });
        }
      });
    }
  }

  // ══════════════════════════════════════════════════════════════
  // MATERIALS PAGE REDESIGN
  // ══════════════════════════════════════════════════════════════
  function initMaterialsPage() {
    // 1. Statistics Counter Animation
    var statNumbers = document.querySelectorAll('.stat-number');
    if (statNumbers.length && typeof gsap !== 'undefined') {
      statNumbers.forEach(function(stat) {
        var targetValue = parseInt(stat.getAttribute('data-target'), 10) || parseInt(stat.getAttribute('data-count'), 10) || parseInt(stat.textContent, 10);
        stat.textContent = '0';
        
        var statsTrigger = document.querySelector('.materials-stats');
        if (statsTrigger) {
          gsap.to(stat, {
            textContent: targetValue,
            duration: 2.5,
            ease: 'power3.out',
            snap: { textContent: 1 },
            scrollTrigger: {
              trigger: statsTrigger,
              start: 'top 85%',
              once: true
            }
          });
        }
      });
    }

    // 2. 3D Tilt effect for brand cards - Guarded for re-init
    var brandCards = document.querySelectorAll('.brand-card');
    if (brandCards.length && window.innerWidth > 768 && !_pagesAnimationsInitialized) {
      brandCards.forEach(function(card) {
        var inner = card.querySelector('.brand-card__inner');
        if (!inner) return;

        card.addEventListener('mousemove', function(e) {
          var rect = card.getBoundingClientRect();
          var x = (e.clientX - rect.left) / rect.width;
          var y = (e.clientY - rect.top) / rect.height;
          // Stronger tilt for luxury feel
          var tiltX = (y - 0.5) * 15;
          var tiltY = (x - 0.5) * -15;
          
          inner.style.transform = 'perspective(1000px) rotateX(' + tiltX + 'deg) rotateY(' + tiltY + 'deg) translateY(-8px)';
        });

        card.addEventListener('mouseleave', function() {
          inner.style.transform = '';
          inner.style.transition = 'transform 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
          setTimeout(function() { inner.style.transition = ''; }, 600);
        });
      });
    }

    // 3. Stagger animation for brand cards
    var brandsTrigger = document.querySelector('.brands-showcase');
    if (brandCards.length && typeof gsap !== 'undefined' && brandsTrigger) {
      gsap.fromTo(brandCards, {
        opacity: 0,
        y: 40,
        scale: 0.95
      }, {
        opacity: 1, clearProps: 'opacity,transform',
        y: 0,
        scale: 1,
        duration: 0.6,
        stagger: 0.1,
        ease: 'back.out(1.5)',
        scrollTrigger: {
          trigger: brandsTrigger,
          start: 'top 85%',
          once: true
        }
      });
    }

    // 4. Mobile infinite carousel duplication - Guarded for re-init
    var track = document.querySelector('.brands-track');
    if (track && window.innerWidth <= 768 && !_pagesAnimationsInitialized) {
      // Clone cards for infinite scroll seamless looping
      var cards = track.querySelectorAll('.brand-card');
      cards.forEach(function(card) {
        var clone = card.cloneNode(true);
        track.appendChild(clone);
      });
    }
  }

  // ══════════════════════════════════════════════════════════════
  // GALLERY PAGE
  // ══════════════════════════════════════════════════════════════
  function initGalleryPage() {
    var filters = document.querySelectorAll('.gallery__filter');
    var items = document.querySelectorAll('.gallery__item');
    var masonry = document.querySelector('.gallery__masonry');
    var lightboxOverlay = document.querySelector('.lightbox-overlay');

    // Filtering - Guarded for re-init
    if (!_pagesAnimationsInitialized) {
      filters.forEach(function(filter) {
        filter.setAttribute('aria-pressed', filter.classList.contains('active') ? 'true' : 'false');
        filter.addEventListener('click', function() {
          var category = filter.getAttribute('data-filter');

          filters.forEach(function(f) {
            f.classList.remove('active');
            f.setAttribute('aria-pressed', 'false');
          });
          filter.classList.add('active');
          filter.setAttribute('aria-pressed', 'true');

          if (masonry) masonry.classList.add('filtering');
          
          setTimeout(function() {
            items.forEach(function(item) {
              if (category === 'all' || item.getAttribute('data-category') === category) {
                item.classList.remove('hidden');
              } else {
                item.classList.add('hidden');
              }
            });
            
            if (masonry) masonry.classList.remove('filtering');
          }, 300);
        });
      });

      // Lightbox
      if (lightboxOverlay) {
        var lightboxTitle = lightboxOverlay.querySelector('.lightbox__title');
        var lightboxCategory = lightboxOverlay.querySelector('.lightbox__category');
        var lightboxClose = lightboxOverlay.querySelector('.lightbox__close');
        var lightboxPlaceholder = lightboxOverlay.querySelector('.lightbox__placeholder-large');
        var lightboxImg = lightboxOverlay.querySelector('.lightbox__img');
        var lightboxLocation = lightboxOverlay.querySelector('.lightbox__location');
        var lightboxLocationText = lightboxOverlay.querySelector('.lightbox__location-text');
        var lightboxContent = lightboxOverlay.querySelector('.lightbox__content') || lightboxOverlay;
        var currentIndex = -1;
        var lastTrigger = null;

        lightboxOverlay.setAttribute('role', 'dialog');
        lightboxOverlay.setAttribute('aria-modal', 'true');
        lightboxOverlay.setAttribute('aria-hidden', 'true');
        if (lightboxTitle) {
          lightboxTitle.id = lightboxTitle.id || 'lightbox-title';
          lightboxOverlay.setAttribute('aria-labelledby', lightboxTitle.id);
        }

        // Previous / next controls and a position counter
        function makeNav(dir, label, path) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'lightbox__nav lightbox__nav--' + dir;
          btn.setAttribute('aria-label', label);
          btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="' + path + '"></polyline></svg>';
          lightboxOverlay.appendChild(btn);
          return btn;
        }
        var prevBtn = makeNav('prev', 'Previous image', '15 18 9 12 15 6');
        var nextBtn = makeNav('next', 'Next image', '9 18 15 12 9 6');
        var counter = document.createElement('span');
        counter.className = 'lightbox__counter';
        counter.setAttribute('aria-live', 'polite');
        lightboxContent.appendChild(counter);

        function visibleItems() {
          return Array.prototype.filter.call(items, function(item) { return !item.classList.contains('hidden'); });
        }

        function showItem(item) {
          var list = visibleItems();
          currentIndex = list.indexOf(item);
          var titleEl = item.querySelector('.gallery__placeholder-text, .gallery__img-title');
          var title = titleEl ? titleEl.textContent.trim() : '';
          var categoryEl = item.querySelector('.gallery__category-badge');
          var category = categoryEl ? categoryEl.textContent.trim() : '';
          var location = item.getAttribute('data-location') || '';
          var imgElement = item.querySelector('img.gallery__img');

          if (lightboxTitle) lightboxTitle.textContent = title;
          if (lightboxCategory) lightboxCategory.textContent = category;

          if (lightboxLocation && lightboxLocationText) {
            lightboxLocationText.textContent = location;
            lightboxLocation.style.display = location ? 'block' : 'none';
          }

          if (imgElement && lightboxImg && lightboxPlaceholder) {
            lightboxImg.classList.remove('is-loaded');
            lightboxImg.onload = function() { lightboxImg.classList.add('is-loaded'); };
            lightboxImg.src = imgElement.currentSrc || imgElement.src;
            lightboxImg.alt = imgElement.alt || title;
            lightboxImg.style.display = 'block';
            lightboxPlaceholder.style.display = 'none';
            if (lightboxImg.complete) lightboxImg.classList.add('is-loaded');
          } else if (lightboxImg && lightboxPlaceholder) {
            lightboxImg.style.display = 'none';
            lightboxImg.removeAttribute('src');
            lightboxPlaceholder.style.display = 'flex';
          }

          var many = list.length > 1;
          prevBtn.hidden = !many;
          nextBtn.hidden = !many;
          counter.textContent = many ? (currentIndex + 1) + ' / ' + list.length : '';
        }

        function step(delta) {
          var list = visibleItems();
          if (list.length < 2) return;
          var next = list[(currentIndex + delta + list.length) % list.length];
          showItem(next);
        }

        function openLightbox(item) {
          lastTrigger = item;
          showItem(item);
          lightboxOverlay.classList.add('open');
          lightboxOverlay.setAttribute('aria-hidden', 'false');
          document.body.style.overflow = 'hidden';
          if (window.SSB && SSB.lenis) SSB.lenis.stop();
          if (lightboxClose) setTimeout(function() { lightboxClose.focus({ preventScroll: true }); }, 60);
        }

        function closeLightbox() {
          if (!lightboxOverlay.classList.contains('open')) return;
          lightboxOverlay.classList.remove('open');
          lightboxOverlay.setAttribute('aria-hidden', 'true');
          document.body.style.overflow = '';
          if (window.SSB && SSB.lenis) SSB.lenis.start();
          if (lastTrigger && lastTrigger.focus) lastTrigger.focus({ preventScroll: true });
        }

        items.forEach(function(item) {
          var img = item.querySelector('img.gallery__img');
          item.setAttribute('tabindex', '0');
          item.setAttribute('role', 'button');
          item.setAttribute('aria-haspopup', 'dialog');
          if (img && img.alt) item.setAttribute('aria-label', 'Open image: ' + img.alt);
          item.addEventListener('click', function() { openLightbox(item); });
          item.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openLightbox(item);
            }
          });
        });

        prevBtn.addEventListener('click', function(e) { e.stopPropagation(); step(-1); });
        nextBtn.addEventListener('click', function(e) { e.stopPropagation(); step(1); });
        if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
        lightboxOverlay.addEventListener('click', function(e) {
          if (e.target === lightboxOverlay) closeLightbox();
        });

        // Swipe left/right on touch screens
        var touchX = 0;
        lightboxOverlay.addEventListener('touchstart', function(e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
        lightboxOverlay.addEventListener('touchend', function(e) {
          var dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
        }, { passive: true });

        document.addEventListener('keydown', function(e) {
          if (!lightboxOverlay.classList.contains('open')) return;
          if (e.key === 'Escape') closeLightbox();
          else if (e.key === 'ArrowRight') step(1);
          else if (e.key === 'ArrowLeft') step(-1);
          else if (e.key === 'Tab') {
            var focusables = Array.prototype.filter.call(
              lightboxOverlay.querySelectorAll('button'),
              function(b) { return !b.hidden; }
            );
            if (!focusables.length) return;
            var first = focusables[0];
            var last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          }
        });
      }
    }

    // Stagger entrance (Safe to re-run because it uses GSAP fromTo with once: true)
    if (typeof gsap !== 'undefined') {
      items.forEach(function(item, i) {
        gsap.fromTo(item, {
          opacity: 0,
          y: 30,
        }, {
          opacity: 1, clearProps: 'opacity,transform',
          y: 0,
          duration: 0.5,
          delay: i * 0.06,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: item,
            start: 'top 90%',
            once: true
          }
        });
      });
    }
  }

})();
