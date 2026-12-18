/* ═══════════════════════════════════════════════════════════════
   SS BUILDERS MVS — Interactive Components
   Safe for re-initialization: guards against duplicate listeners
   ═══════════════════════════════════════════════════════════════ */

// Track if components have been initialized to prevent duplicate listeners
var _componentsInitialized = false;
var _carouselAutoplayInterval = null;

/* Starting construction rates per city (₹/sq.ft) — kept in step with the coverage map. */
var SSB_CITY_RATES = {
  melvisharam: '₹1,550/sq.ft.',
  arcot: '₹1,650/sq.ft.',
  ranipet: '₹1,650/sq.ft.',
  walajah: '₹1,650/sq.ft.',
  vellore: '₹1,750/sq.ft.',
  ambur: '₹1,750/sq.ft.',
  vaniyambadi: '₹1,750/sq.ft.',
  chennai: '₹2,000/sq.ft.',
  bengaluru: '₹2,100/sq.ft.'
};

var SSB_WHATSAPP = '917904623519';
var SSB_PAGE_LOADED_AT = Date.now();

/* ══════════════════════════════════════════════════════════════
   PHONE INPUT (intl-tel-input) — runs as soon as the DOM is ready
   ══════════════════════════════════════════════════════════════ */
var ssbPhone = null;

function initPhoneInput() {
  var input = document.querySelector('#phone');
  if (!input || ssbPhone) return;
  var errorMsg = document.querySelector('#error-msg');
  var validMsg = document.querySelector('#valid-msg');

  if (typeof window.intlTelInput === 'function') {
    try {
      ssbPhone = window.intlTelInput(input, {
        utilsScript: 'https://cdn.jsdelivr.net/npm/intl-tel-input@23.0.4/build/js/utils.js',
        initialCountry: 'in',
        countryOrder: ['in', 'ae', 'sa', 'qa', 'kw', 'om', 'us', 'gb', 'sg', 'au', 'ca'],
        separateDialCode: true,
        strictMode: true,
        autoPlaceholder: 'aggressive',
        dropdownContainer: document.body,
        fixDropdownWidth: false
      });
    } catch (e) {
      ssbPhone = null;
    }
  }

  var errorMap = ['Invalid number', 'Invalid country code', 'Too short', 'Too long', 'Invalid number'];

  function reset() {
    input.classList.remove('error');
    input.removeAttribute('aria-invalid');
    if (errorMsg) { errorMsg.textContent = ''; errorMsg.classList.add('hide'); }
    if (validMsg) validMsg.classList.add('hide');
  }

  input.addEventListener('blur', function () {
    reset();
    if (!input.value.trim()) return;
    var result = ssbValidatePhone();
    if (result.ok) {
      if (validMsg) validMsg.classList.remove('hide');
    } else {
      input.classList.add('error');
      input.setAttribute('aria-invalid', 'true');
      if (errorMsg) { errorMsg.textContent = result.message; errorMsg.classList.remove('hide'); }
    }
  });
  input.addEventListener('input', reset);

  window.ssbPhoneErrorMap = errorMap;
}

/** Validates the phone field with intl-tel-input when it is available, digits otherwise. */
function ssbValidatePhone() {
  var input = document.querySelector('#phone');
  if (!input) return { ok: true, value: '' };
  var raw = input.value.trim();
  if (!raw) return { ok: false, message: 'Please enter your phone number.' };

  // Before the validation utils finish loading, fall back to a digit-count check
  var utilsReady = ssbPhone && window.intlTelInput && window.intlTelInput.utils;
  if (utilsReady) {
    if (ssbPhone.isValidNumber()) return { ok: true, value: ssbPhone.getNumber() };
    var code = ssbPhone.getValidationError();
    var map = window.ssbPhoneErrorMap || [];
    return { ok: false, message: map[code] || 'Please enter a valid phone number.' };
  }
  var digits = raw.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return { ok: false, message: 'Please enter a valid phone number.' };
  var dial = ssbPhone && ssbPhone.getSelectedCountryData ? (ssbPhone.getSelectedCountryData().dialCode || '') : '91';
  return { ok: true, value: (raw.charAt(0) === '+' ? '' : '+' + dial + ' ') + raw };
}

/* ══════════════════════════════════════════════════════════════
   OFFICE HOURS — "Open now" reflects the real time in India
   ══════════════════════════════════════════════════════════════ */
function initOfficeHours() {
  var wrap = document.querySelector('.office-hours');
  if (!wrap) return;
  var dot = wrap.querySelector('.status-dot');
  var label = wrap.querySelector('[data-hours-label]') || wrap.querySelector('span:last-child');
  if (!label) return;
  var openHour = parseInt(wrap.getAttribute('data-open') || '9', 10);
  var closeHour = parseInt(wrap.getAttribute('data-close') || '19', 10);
  var hoursText = wrap.getAttribute('data-hours-text') || '9 AM – 7 PM';

  function update() {
    // Current time in India (UTC+5:30), whatever the visitor's own time zone
    var now = new Date();
    var ist = new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 330 * 60000);
    var day = ist.getDay(); // 0 = Sunday
    var hour = ist.getHours() + ist.getMinutes() / 60;
    var isOpen = day !== 0 && hour >= openHour && hour < closeHour;
    label.textContent = (isOpen ? 'Open now' : 'Closed now') + ' · Mon–Sat, ' + hoursText;
    if (dot) {
      dot.classList.toggle('pulse-green', isOpen);
      dot.classList.toggle('status-dot--closed', !isOpen);
    }
  }
  update();
  setInterval(update, 60000);
}

/* ══════════════════════════════════════════════════════════════
   COPY-TO-CLIPBOARD BUTTONS
   ══════════════════════════════════════════════════════════════ */
function initCopyButtons() {
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var done = function () {
        btn.classList.add('is-copied');
        var live = document.getElementById('ssb-live');
        if (live) live.textContent = 'Email address copied';
        var original = btn.getAttribute('aria-label');
        btn.setAttribute('aria-label', 'Copied');
        setTimeout(function () {
          btn.classList.remove('is-copied');
          btn.setAttribute('aria-label', original || 'Copy email address');
        }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text) && done(); });
      } else if (fallbackCopy(text)) {
        done();
      }
    });
  });

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
}

/* ══════════════════════════════════════════════════════════════
   CONTACT FORM — validates, then delivers through FormSubmit (AJAX)
   ══════════════════════════════════════════════════════════════ */
function initContactForm() {
  var form = document.querySelector('#contactForm');
  if (!form || form.dataset.ssbReady) return;
  form.dataset.ssbReady = '1';
  form.setAttribute('novalidate', '');

  var status = form.querySelector('.form-status');
  var submitBtn = form.querySelector('button[type="submit"]');
  var submitLabel = submitBtn ? submitBtn.innerHTML : '';
  var isSubmitting = false;

  function optionText(select) {
    if (!select || select.selectedIndex < 0) return '';
    var opt = select.options[select.selectedIndex];
    return opt && opt.value ? opt.textContent.trim() : '';
  }

  function setFieldError(field, message) {
    var group = field.closest('.form-group') || field.parentElement;
    group.classList.toggle('has-error', !!message);
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    var note = group.querySelector('.field-error');
    if (message) {
      if (!note) {
        note = document.createElement('span');
        note.className = 'field-error';
        note.id = field.id + '-error';
        group.appendChild(note);
      }
      note.textContent = message;
      field.setAttribute('aria-describedby', note.id);
    } else if (note) {
      note.remove();
      field.removeAttribute('aria-describedby');
    }
  }

  function showStatus(type, html) {
    if (!status) return;
    status.className = 'form-status form-status--' + type + ' is-visible';
    status.innerHTML = html;
  }

  function hideStatus() {
    if (!status) return;
    status.className = 'form-status';
    status.innerHTML = '';
  }

  function whatsappLink(data) {
    var text = 'Hello SS BUILDERS MVS, I would like a consultation.\n\n' +
      'Name: ' + data.name + '\n' +
      'Phone: ' + data.phone + '\n' +
      (data.service ? 'Service: ' + data.service + '\n' : '') +
      (data.city ? 'Location: ' + data.city + '\n' : '') +
      (data.message ? '\n' + data.message : '');
    return 'https://wa.me/' + SSB_WHATSAPP + '?text=' + encodeURIComponent(text.slice(0, 1500));
  }

  function setBusy(busy) {
    isSubmitting = busy;
    if (!submitBtn) return;
    submitBtn.disabled = busy;
    submitBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
    submitBtn.innerHTML = busy ? '<span class="btn-spinner" aria-hidden="true"></span> Sending…' : submitLabel;
  }

  // Clear a field's error as soon as the visitor corrects it
  form.querySelectorAll('.form-input, .form-select, .form-textarea').forEach(function (field) {
    var evt = field.tagName === 'SELECT' ? 'change' : 'input';
    field.addEventListener(evt, function () {
      if (field.closest('.has-error')) setFieldError(field, '');
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (isSubmitting) return;
    hideStatus();

    var nameEl = form.querySelector('#fullName');
    var emailEl = form.querySelector('#email');
    var methodEl = form.querySelector('#contactMethod');
    var serviceEl = form.querySelector('#service');
    var cityEl = form.querySelector('#city');
    var messageEl = form.querySelector('#message');
    var honey = form.querySelector('input[name="_honey"]');

    var firstInvalid = null;
    function fail(field, msg) {
      setFieldError(field, msg);
      if (!firstInvalid) firstInvalid = field;
    }

    var name = nameEl ? nameEl.value.trim().replace(/\s+/g, ' ') : '';
    if (nameEl) {
      if (name.length < 2) fail(nameEl, 'Please enter your full name.');
      else setFieldError(nameEl, '');
    }

    var phoneEl = form.querySelector('#phone');
    var phone = ssbValidatePhone();
    if (phoneEl) {
      var errorMsg = document.querySelector('#error-msg');
      if (!phone.ok) {
        phoneEl.classList.add('error');
        phoneEl.setAttribute('aria-invalid', 'true');
        if (errorMsg) { errorMsg.textContent = phone.message; errorMsg.classList.remove('hide'); }
        if (!firstInvalid) firstInvalid = phoneEl;
      }
    }

    var email = emailEl ? emailEl.value.trim() : '';
    if (emailEl) {
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail(emailEl, 'Please enter a valid email address.');
      else if (!email && methodEl && methodEl.value === 'email') fail(emailEl, 'Add your email so we can reply by email.');
      else setFieldError(emailEl, '');
    }

    [[methodEl, 'Please choose how we should contact you.'], [serviceEl, 'Please choose a service.'], [cityEl, 'Please choose your project location.']]
      .forEach(function (pair) {
        if (!pair[0]) return;
        if (!pair[0].value) fail(pair[0], pair[1]);
        else setFieldError(pair[0], '');
      });

    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: true });
      if (window.SSB && SSB.scrollTo) SSB.scrollTo(firstInvalid, { center: true, duration: 0.8 });
      showStatus('error', 'Please check the highlighted fields.');
      return;
    }

    var data = {
      name: name,
      phone: phone.value,
      email: email,
      method: optionText(methodEl),
      service: optionText(serviceEl),
      city: optionText(cityEl),
      message: messageEl ? messageEl.value.trim().slice(0, 2000) : ''
    };

    // Bots fill hidden fields or submit instantly: pretend success, send nothing
    if ((honey && honey.value) || Date.now() - SSB_PAGE_LOADED_AT < 2500) {
      showStatus('success', '<strong>Thank you!</strong> Your enquiry has been received.');
      form.reset();
      return;
    }

    // One enquiry per 30 seconds from the same browser
    try {
      var last = parseInt(localStorage.getItem('ssb_last_enquiry') || '0', 10);
      if (Date.now() - last < 30000) {
        showStatus('error', 'You just sent an enquiry. Please wait a few seconds before sending another.');
        return;
      }
    } catch (err) { /* storage unavailable: carry on */ }

    var action = form.getAttribute('action') || '';
    var endpoint = action.replace('formsubmit.co/', 'formsubmit.co/ajax/');
    var payload = {
      'Name': data.name,
      'Phone': data.phone,
      'Email': data.email || 'Not provided',
      'Preferred Contact': data.method,
      'Service Required': data.service,
      'Project Location': data.city,
      'Project Details': data.message || '—',
      'Page': window.location.pathname,
      _subject: 'New Project Inquiry - ' + data.name + ' (' + data.city + ')',
      _template: 'table',
      _captcha: 'false'
    };
    if (data.email) payload._replyto = data.email;

    setBusy(true);
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeout = setTimeout(function () { if (controller) controller.abort(); }, 20000);

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          var ok = res.ok && (json.success === true || json.success === 'true');
          if (!ok) throw new Error(json.message || 'Request failed (' + res.status + ')');
          return json;
        });
      })
      .then(function () {
        try { localStorage.setItem('ssb_last_enquiry', String(Date.now())); } catch (err) {}
        showStatus('success', '<strong>Thank you, ' + escapeHtml(data.name.split(' ')[0]) + '!</strong> Your enquiry has reached our team, and we will get back to you soon.');
        form.reset();
        form.querySelectorAll('.has-error').forEach(function (g) { g.classList.remove('has-error'); });
        var hint = document.getElementById('city-price-hint');
        if (hint) hint.style.display = 'none';
        var validMsg = document.querySelector('#valid-msg');
        if (validMsg) validMsg.classList.add('hide');
      })
      .catch(function () {
        showStatus('error',
          '<strong>We couldn’t send your message just now.</strong> Please send it on WhatsApp instead — your details are already filled in.' +
          '<span class="form-status__actions">' +
          '<a class="form-status__action" href="' + whatsappLink(data) + '" target="_blank" rel="noopener noreferrer">Send on WhatsApp</a>' +
          '<a class="form-status__action form-status__action--ghost" href="tel:+917904623519">Call +91 7904 623 519</a>' +
          '</span>');
      })
      .then(function () {
        clearTimeout(timeout);
        setBusy(false);
      });
  });

  // Focus styling hooks
  form.querySelectorAll('.form-input, .form-textarea, .form-select').forEach(function (input) {
    input.addEventListener('focus', function () { input.parentElement.classList.add('focused'); });
    input.addEventListener('blur', function () { input.parentElement.classList.remove('focused'); });
  });

  // City-price hint (shows construction cost per sq.ft. for selected city)
  var citySelect = document.getElementById('city');
  var priceHint = document.getElementById('city-price-hint');
  if (citySelect && priceHint) {
    citySelect.addEventListener('change', function () {
      var rate = SSB_CITY_RATES[citySelect.value];
      if (rate) {
        priceHint.innerHTML = 'Construction starts @ <strong>' + rate + '</strong>';
        priceHint.style.display = 'block';
      } else {
        priceHint.style.display = 'none';
      }
    });
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

document.addEventListener('DOMContentLoaded', function () {
  initPhoneInput();
  initContactForm();
  initOfficeHours();
  initCopyButtons();
});

function initComponents() {

  // ══════════════════════════════════════════════════════════════
  // TESTIMONIALS CAROUSEL
  // ══════════════════════════════════════════════════════════════
  var carousel = document.querySelector('.testimonials__carousel');
  if (carousel) {
    var track = carousel.querySelector('.testimonials__track');
    var slides = track ? track.querySelectorAll('.testimonial-card') : [];
    var dots = carousel.parentElement.querySelectorAll('.testimonials__dot');
    var prevBtn = carousel.parentElement.querySelector('.testimonials__btn--prev');
    var nextBtn = carousel.parentElement.querySelector('.testimonials__btn--next');
    var currentSlide = 0;
    var totalSlides = slides.length;
    var reduceMotion = window.SSB && SSB.prefersReducedMotion;

    if (_carouselAutoplayInterval) {
      clearInterval(_carouselAutoplayInterval);
      _carouselAutoplayInterval = null;
    }

    function goToSlide(index) {
      if (index < 0) index = totalSlides - 1;
      if (index >= totalSlides) index = 0;
      currentSlide = index;
      if (track) track.style.transform = 'translateX(-' + (currentSlide * 100) + '%)';
      slides.forEach(function (slide, i) {
        slide.setAttribute('aria-hidden', i === currentSlide ? 'false' : 'true');
      });
      dots.forEach(function (dot, i) {
        dot.classList.toggle('active', i === currentSlide);
        dot.setAttribute('aria-current', i === currentSlide ? 'true' : 'false');
      });
    }

    function nextSlide() { goToSlide(currentSlide + 1); }
    function prevSlide() { goToSlide(currentSlide - 1); }

    function startAutoplay() {
      if (reduceMotion || totalSlides < 2) return;
      if (_carouselAutoplayInterval) clearInterval(_carouselAutoplayInterval);
      _carouselAutoplayInterval = setInterval(function () {
        if (!document.hidden) nextSlide();
      }, 6000);
    }

    function stopAutoplay() {
      if (_carouselAutoplayInterval) {
        clearInterval(_carouselAutoplayInterval);
        _carouselAutoplayInterval = null;
      }
    }

    goToSlide(0);

    if (!_componentsInitialized) {
      if (nextBtn) nextBtn.addEventListener('click', function () { stopAutoplay(); nextSlide(); startAutoplay(); });
      if (prevBtn) prevBtn.addEventListener('click', function () { stopAutoplay(); prevSlide(); startAutoplay(); });

      dots.forEach(function (dot, i) {
        dot.addEventListener('click', function () { stopAutoplay(); goToSlide(i); startAutoplay(); });
      });

      // Arrow keys move the carousel when it has focus
      carousel.setAttribute('tabindex', '0');
      carousel.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); stopAutoplay(); nextSlide(); startAutoplay(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); stopAutoplay(); prevSlide(); startAutoplay(); }
      });

      // Touch swipe
      var touchStartX = 0;
      var touchStartY = 0;
      if (track) {
        track.addEventListener('touchstart', function (e) {
          touchStartX = e.changedTouches[0].clientX;
          touchStartY = e.changedTouches[0].clientY;
          stopAutoplay();
        }, { passive: true });

        track.addEventListener('touchend', function (e) {
          var dx = e.changedTouches[0].clientX - touchStartX;
          var dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) nextSlide(); else prevSlide();
          }
          startAutoplay();
        }, { passive: true });
      }

      // Pause while the visitor is reading (hover or keyboard focus)
      carousel.addEventListener('mouseenter', stopAutoplay);
      carousel.addEventListener('mouseleave', startAutoplay);
      carousel.addEventListener('focusin', stopAutoplay);
      carousel.addEventListener('focusout', startAutoplay);
    }

    startAutoplay();
  }

  // ══════════════════════════════════════════════════════════════
  // STAR RATING ANIMATION (Testimonials)
  // ══════════════════════════════════════════════════════════════
  if (!_componentsInitialized && !(window.SSB && SSB.prefersReducedMotion)) {
    var starContainers = document.querySelectorAll('.testimonial-card__stars');
    if (starContainers.length > 0 && typeof IntersectionObserver !== 'undefined') {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var stars = entry.target.querySelectorAll('.testimonial-card__star');
            stars.forEach(function (star, i) {
              star.style.opacity = '0';
              star.style.animation = 'starFill 0.5s ' + (i * 0.1) + 's ease-out forwards';
            });
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.5 });
      starContainers.forEach(function (container) { observer.observe(container); });
    }
  }

  // ══════════════════════════════════════════════════════════════
  // NAVBAR CTA ("Get Free Quote") — scroll on the home page, navigate elsewhere
  // ══════════════════════════════════════════════════════════════
  if (!_componentsInitialized) {
    document.querySelectorAll('.navbar__cta').forEach(function (navCTA) {
      // Links that are also .navbar__link are already handled in main.js
      if (navCTA.classList.contains('navbar__link')) return;
      navCTA.addEventListener('click', function (e) {
        var target = document.querySelector('#contact');
        if (!target) return; // sub-page: follow the link to index.html#contact
        e.preventDefault();
        if (window.SSB && SSB.scrollTo) SSB.scrollTo(target);
      });
    });
  }

  // ══════════════════════════════════════════════════════════════
  // INTERSECTION OBSERVER FOR REVEALS (only when GSAP is missing)
  // ══════════════════════════════════════════════════════════════
  if (!_componentsInitialized) {
    if (typeof IntersectionObserver !== 'undefined' && typeof gsap === 'undefined') {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

      document.querySelectorAll('.reveal').forEach(function (el) { revealObserver.observe(el); });
    }
  }

  // Mark as initialized to prevent duplicate event listeners
  _componentsInitialized = true;
}
