import {
  CATEGORY_HINDI_LABELS,
  CREATION_CATEGORIES,
  JEWELRY_CREATIONS,
} from './creations.js';
import {
  SHOWROOM_INFO,
  filterCreations,
  getStoreOpenStatus,
  validateAppointmentForm,
  validateNewsletterEmail,
} from './showroom.js';
import { initShowroomMap, setupQuotaAndAuthListeners } from './maps.js';
import {
  JAIPUR_BENCHMARK_INPUTS,
  calculateIndiaBullionRates,
  fetchLiveBullionRates,
  formatInr,
} from './bullion.js';
import {
  hydrateBilingualElement,
  hydrateBilingualFlipElements,
  startBilingualFlipScheduler,
} from './bilingualFlip.js';

const SERVICE_OPTIONS = [
  'Jewellery Repair & Restoration',
  'Custom Gold or Silver Item',
  'Wedding & Corporate Gifting',
  ...JEWELRY_CREATIONS.map((item) => item.name),
];

function createCustomEmblemSvg() {
  return `
    <div class="creation-custom-placeholder wood-surface">
      <svg viewBox="0 0 120 120" class="creation-custom-emblem" fill="none" aria-hidden="true">
        <circle cx="60" cy="60" r="48" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 3" />
        <circle cx="60" cy="60" r="34" stroke="currentColor" stroke-width="1" />
        <path
          d="M60 18 L66 36 L84 30 L72 46 L90 60 L72 74 L84 90 L66 84 L60 102 L54 84 L36 90 L48 74 L30 60 L48 46 L36 30 L54 36 Z"
          stroke="currentColor"
          stroke-width="1"
          fill="rgba(227, 192, 123, 0.1)"
        />
        <circle cx="60" cy="60" r="7" fill="#C6923A" stroke="currentColor" stroke-width="1" />
      </svg>
      <span class="creation-custom-title">Custom Atelier</span>
      <span class="creation-custom-sub">Made to Order</span>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  // 0. Initialize selective character-by-character Hindi <-> English turn (7s cadence)
  hydrateBilingualFlipElements(document);
  startBilingualFlipScheduler(7000);

  // 1. Quota & Auth Listeners
  const quotaBanner = document.getElementById('gmp-quota-banner');
  setupQuotaAndAuthListeners(() => {
    if (quotaBanner) quotaBanner.hidden = false;
  });

  // 2. Throttled Sticky Header Scroll & Mobile Menu State
  const headerEl = document.getElementById('site-header');
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const mobileIconMenu = document.getElementById('mobile-icon-menu');
  const mobileIconClose = document.getElementById('mobile-icon-close');
  let mobileMenuOpen = false;
  let lastHeaderLight = null;
  let scrollRafPending = false;

  const syncHeaderState = () => {
    if (!headerEl) return;
    const isLight = window.scrollY > 36 || mobileMenuOpen;
    if (isLight !== lastHeaderLight) {
      lastHeaderLight = isLight;
      headerEl.classList.toggle('is-light', isLight);
    }
  };

  const onWindowScroll = () => {
    if (scrollRafPending) return;
    scrollRafPending = true;
    window.requestAnimationFrame(() => {
      scrollRafPending = false;
      syncHeaderState();
    });
  };

  const setMobileMenu = (open) => {
    mobileMenuOpen = open;
    if (mobileDrawer) mobileDrawer.hidden = !open;
    if (mobileIconMenu) mobileIconMenu.hidden = open;
    if (mobileIconClose) mobileIconClose.hidden = !open;
    if (mobileToggle) {
      mobileToggle.setAttribute('aria-expanded', String(open));
      mobileToggle.setAttribute(
        'aria-label',
        open ? 'Close navigation menu' : 'Open navigation menu'
      );
    }
    syncHeaderState();
  };

  syncHeaderState();
  window.addEventListener('scroll', onWindowScroll, { passive: true });

  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => setMobileMenu(!mobileMenuOpen));
  }

  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => setMobileMenu(false));
  });

  // 3. Scroll Reveal Animations via IntersectionObserver
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  // 4. Today's Gold & Silver Prices Display
  let bullionUnitMode = 'standard'; // 'standard' | 'gram'
  let currentRates = calculateIndiaBullionRates({
    ...JAIPUR_BENCHMARK_INPUTS,
    updatedAt: new Date().toISOString(),
  });

  const unitStdBtn = document.getElementById('unit-std-btn');
  const unitGramBtn = document.getElementById('unit-gram-btn');
  const refreshRatesBtn = document.getElementById('refresh-rates-btn');
  const refreshRatesLabel = document.getElementById('refresh-rates-label');

  const rateGold24Main = document.getElementById('rate-gold24k-main');
  const rateGold24Unit = document.getElementById('rate-gold24k-unit');
  const rateGold24Sub = document.getElementById('rate-gold24k-sub');

  const rateGold22Main = document.getElementById('rate-gold22k-main');
  const rateGold22Unit = document.getElementById('rate-gold22k-unit');
  const rateGold22Sub = document.getElementById('rate-gold22k-sub');

  const rateGold18Main = document.getElementById('rate-gold18k-main');
  const rateGold18Unit = document.getElementById('rate-gold18k-unit');
  const rateGold18Sub = document.getElementById('rate-gold18k-sub');

  const rateSilverMain = document.getElementById('rate-silver-main');
  const rateSilverUnit = document.getElementById('rate-silver-unit');
  const rateSilverSub = document.getElementById('rate-silver-sub');

  const ratesSourceText = document.getElementById('rates-source-text');
  const ratesUpdatedText = document.getElementById('rates-updated-text');

  const renderBullionRates = () => {
    const { metals, source, updatedDisplay } = currentRates;
    const isGram = bullionUnitMode === 'gram';

    if (unitStdBtn) unitStdBtn.setAttribute('aria-selected', String(!isGram));
    if (unitGramBtn) unitGramBtn.setAttribute('aria-selected', String(isGram));

    if (rateGold24Main) {
      rateGold24Main.textContent = formatInr(
        isGram ? metals.gold24k.per1g : metals.gold24k.per10g
      );
    }
    if (rateGold24Unit) rateGold24Unit.textContent = isGram ? '/ 1 g' : '/ 10 g';
    if (rateGold24Sub) {
      rateGold24Sub.textContent = isGram
        ? `${formatInr(metals.gold24k.per10g)} per 10 g`
        : `${formatInr(metals.gold24k.per1g)} per gram`;
    }

    if (rateGold22Main) {
      rateGold22Main.textContent = formatInr(
        isGram ? metals.gold22k.per1g : metals.gold22k.per10g
      );
    }
    if (rateGold22Unit) rateGold22Unit.textContent = isGram ? '/ 1 g' : '/ 10 g';
    if (rateGold22Sub) {
      rateGold22Sub.textContent = isGram
        ? `Rajputana Standard · ${formatInr(metals.gold22k.per10g)} / 10 g`
        : `Rajputana Standard · ${formatInr(metals.gold22k.per1g)} / g`;
    }

    if (rateGold18Main) {
      rateGold18Main.textContent = formatInr(
        isGram ? metals.gold18k.per1g : metals.gold18k.per10g
      );
    }
    if (rateGold18Unit) rateGold18Unit.textContent = isGram ? '/ 1 g' : '/ 10 g';
    if (rateGold18Sub) {
      rateGold18Sub.textContent = isGram
        ? `Polki & Jadau Base · ${formatInr(metals.gold18k.per10g)} / 10 g`
        : `Polki & Jadau Base · ${formatInr(metals.gold18k.per1g)} / g`;
    }

    if (rateSilverMain) {
      rateSilverMain.textContent = formatInr(
        isGram ? metals.silver999.per1g : metals.silver999.per1kg
      );
    }
    if (rateSilverUnit) rateSilverUnit.textContent = isGram ? '/ 1 g' : '/ 1 kg';
    if (rateSilverSub) {
      rateSilverSub.textContent = isGram
        ? `925 Sterling: ${formatInr(metals.silver925.per1g)} / g`
        : `925 Sterling: ${formatInr(metals.silver925.per10g)} / 10 g`;
    }

    if (ratesSourceText) ratesSourceText.textContent = source;
    if (ratesUpdatedText) ratesUpdatedText.textContent = `Updated ${updatedDisplay}`;
  };

  const refreshLiveBullion = async () => {
    if (refreshRatesBtn) {
      refreshRatesBtn.disabled = true;
      refreshRatesBtn.classList.add('is-loading');
    }
    if (refreshRatesLabel) refreshRatesLabel.textContent = 'Updating...';

    currentRates = await fetchLiveBullionRates();
    renderBullionRates();

    if (refreshRatesBtn) {
      refreshRatesBtn.disabled = false;
      refreshRatesBtn.classList.remove('is-loading');
    }
    if (refreshRatesLabel) refreshRatesLabel.textContent = 'Refresh Rates';
  };

  if (unitStdBtn) {
    unitStdBtn.addEventListener('click', () => {
      bullionUnitMode = 'standard';
      renderBullionRates();
    });
  }

  if (unitGramBtn) {
    unitGramBtn.addEventListener('click', () => {
      bullionUnitMode = 'gram';
      renderBullionRates();
    });
  }

  if (refreshRatesBtn) {
    refreshRatesBtn.addEventListener('click', () => {
      refreshLiveBullion();
    });
  }

  renderBullionRates();
  refreshLiveBullion();

  // 5. Gallery Filtering, Search & Original Single-Image Card Rendering
  let selectedCategory = 'All';
  let searchQuery = '';

  const tablistEl = document.getElementById('category-tablist');
  const searchInput = document.getElementById('gallery-search');
  const countEl = document.getElementById('gallery-count');
  const emptyEl = document.getElementById('gallery-empty');
  const gridEl = document.getElementById('gallery-grid');
  const resetBtn = document.getElementById('reset-filters-btn');

  const renderCategoryTabs = () => {
    if (!tablistEl) return;
    tablistEl.innerHTML = '';
    CREATION_CATEGORIES.forEach((category) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'filter-tab font-devanagari';
      btn.setAttribute('aria-selected', String(selectedCategory === category));
      btn.textContent = CATEGORY_HINDI_LABELS[category];
      btn.addEventListener('click', () => {
        selectedCategory = category;
        renderCategoryTabs();
        renderGallery();
      });
      tablistEl.appendChild(btn);
    });
  };

  const renderGallery = () => {
    if (!gridEl || !countEl || !emptyEl) return;

    const filtered = filterCreations(
      JEWELRY_CREATIONS,
      selectedCategory,
      searchQuery
    );

    countEl.textContent = `${filtered.length} ${
      filtered.length === 1 ? 'Creation' : 'Creations'
    }`;

    if (filtered.length === 0) {
      gridEl.innerHTML = '';
      gridEl.hidden = true;
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    gridEl.hidden = false;
    gridEl.innerHTML = '';

    filtered.forEach((creation) => {
      const article = document.createElement('article');
      article.className = 'creation-card';

      const cardBtn = document.createElement('button');
      cardBtn.type = 'button';
      cardBtn.className = 'creation-card-btn';
      cardBtn.setAttribute('aria-label', `Inspect ${creation.name}`);

      const mediaHtml = creation.imageUrl
        ? `<img src="${creation.imageUrl}" alt="${creation.imageAlt}" referrerpolicy="no-referrer" loading="lazy" />`
        : createCustomEmblemSvg();

      cardBtn.innerHTML = `
        <div class="creation-media-frame">
          ${mediaHtml}
        </div>
        <div class="creation-meta">
          <span>${creation.collection}</span>
          <span aria-hidden="true">·</span>
          <span>${creation.category}</span>
        </div>
        <h3
          class="creation-title-hi bilingual-flip"
          data-hi="${creation.hindiName}"
          data-en="${creation.name}"
        >${creation.hindiName}</h3>
        <p class="creation-title-en">${creation.craftTechnique}</p>
        <p class="creation-desc">${creation.description}</p>
        <div class="creation-footer">
          <span class="creation-weight tabular-nums">${creation.approxWeight}</span>
          <span class="creation-inspect">Examine Piece →</span>
        </div>
      `;

      cardBtn.addEventListener('click', () => openCreationModal(creation));

      article.appendChild(cardBtn);
      gridEl.appendChild(article);
    });

    hydrateBilingualFlipElements(gridEl);
  };

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderGallery();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      selectedCategory = 'All';
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      renderCategoryTabs();
      renderGallery();
    });
  }

  renderCategoryTabs();
  renderGallery();

  // 6. Creation Detail Modal (Original Single Image + Selective Bilingual Flip)
  const creationModal = document.getElementById('creation-modal');
  const creationModalPanel = document.getElementById('creation-modal-panel');
  const creationModalClose = document.getElementById('creation-modal-close');
  const creationModalBook = document.getElementById('creation-modal-book');
  let activeCreation = null;

  const openCreationModal = (creation) => {
    activeCreation = creation;
    if (!creationModal) return;

    const mediaEl = document.getElementById('creation-modal-media');
    const kickerEl = document.getElementById('creation-modal-kicker');
    const titleEl = document.getElementById('creation-modal-title');
    const enEl = document.getElementById('creation-modal-en');
    const descEl = document.getElementById('creation-modal-desc');
    const craftEl = document.getElementById('spec-craft');
    const purityEl = document.getElementById('spec-purity');
    const stonesEl = document.getElementById('spec-stones');
    const weightEl = document.getElementById('spec-weight');
    const noteEl = document.getElementById('creation-modal-note');

    if (mediaEl) {
      mediaEl.innerHTML = creation.imageUrl
        ? `<img src="${creation.imageUrl}" alt="${creation.imageAlt}" referrerpolicy="no-referrer" />`
        : createCustomEmblemSvg();
    }

    if (kickerEl) {
      hydrateBilingualElement(
        kickerEl,
        `${creation.hindiCategory} · ${creation.collection}`,
        `${creation.category} · ${creation.collection}`
      );
    }
    if (titleEl) {
      hydrateBilingualElement(titleEl, creation.hindiName, creation.name);
    }
    if (enEl) enEl.textContent = `${creation.collection} · ${creation.purity}`;
    if (descEl) descEl.textContent = creation.description;
    if (craftEl) craftEl.textContent = creation.craftTechnique;
    if (purityEl) purityEl.textContent = creation.purity;
    if (stonesEl) stonesEl.textContent = creation.gemstones;
    if (weightEl) weightEl.textContent = creation.approxWeight;
    if (noteEl) {
      hydrateBilingualElement(
        noteEl,
        creation.heritageNote,
        creation.heritageNoteEn || creation.heritageNote
      );
    }

    creationModal.hidden = false;
  };

  const closeCreationModal = () => {
    activeCreation = null;
    if (creationModal) creationModal.hidden = true;
  };

  if (creationModalClose) {
    creationModalClose.addEventListener('click', closeCreationModal);
  }
  if (creationModal) {
    creationModal.addEventListener('click', closeCreationModal);
  }
  if (creationModalPanel) {
    creationModalPanel.addEventListener('click', (e) => e.stopPropagation());
  }
  if (creationModalBook) {
    creationModalBook.addEventListener('click', () => {
      const pieceName = activeCreation?.name;
      closeCreationModal();
      openAppointmentModal(pieceName);
    });
  }

  // 7. Appointment Modal & Validation
  const appointmentModal = document.getElementById('appointment-modal');
  const appointmentPanel = document.getElementById('appointment-modal-panel');
  const appointmentClose = document.getElementById('appointment-modal-close');
  const appointmentFormWrap = document.getElementById('appointment-form-wrap');
  const appointmentConfirmed = document.getElementById('appointment-confirmed');
  const appointmentForm = document.getElementById('appointment-form');
  const interestSelect = document.getElementById('booking-interest');
  const fullNameInput = document.getElementById('booking-name');
  const phoneInput = document.getElementById('booking-phone');
  const dateInput = document.getElementById('booking-date');
  const slotSelect = document.getElementById('booking-slot');
  const confirmedRefEl = document.getElementById('confirmed-ref');
  const confirmedSummaryEl = document.getElementById('confirmed-summary');
  const confirmedDoneBtn = document.getElementById('confirmed-done-btn');

  if (interestSelect) {
    interestSelect.innerHTML = '';
    SERVICE_OPTIONS.forEach((opt) => {
      const optionEl = document.createElement('option');
      optionEl.value = opt;
      optionEl.textContent = opt;
      interestSelect.appendChild(optionEl);
    });
  }

  const clearBookingErrors = () => {
    ['fullName', 'phone', 'preferredDate'].forEach((field) => {
      const errEl = document.getElementById(`error-${field}`);
      if (errEl) {
        errEl.textContent = '';
        errEl.hidden = true;
      }
    });
  };

  const openAppointmentModal = (preselectedPiece) => {
    clearBookingErrors();
    if (appointmentConfirmed) appointmentConfirmed.hidden = true;
    if (appointmentFormWrap) appointmentFormWrap.hidden = false;

    if (interestSelect && preselectedPiece) {
      const matched =
        SERVICE_OPTIONS.find((opt) => opt.includes(preselectedPiece)) ||
        SERVICE_OPTIONS[0];
      interestSelect.value = matched;
    }
    if (appointmentModal) appointmentModal.hidden = false;
  };

  const closeAppointmentModal = () => {
    clearBookingErrors();
    if (appointmentModal) appointmentModal.hidden = true;
  };

  if (appointmentClose) appointmentClose.addEventListener('click', closeAppointmentModal);
  if (confirmedDoneBtn) confirmedDoneBtn.addEventListener('click', closeAppointmentModal);
  if (appointmentModal) appointmentModal.addEventListener('click', closeAppointmentModal);
  if (appointmentPanel) {
    appointmentPanel.addEventListener('click', (e) => e.stopPropagation());
  }

  if (appointmentForm) {
    appointmentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearBookingErrors();

      const input = {
        fullName: fullNameInput ? fullNameInput.value : '',
        phone: phoneInput ? phoneInput.value : '',
        preferredDate: dateInput ? dateInput.value : '',
        preferredSlot: slotSelect ? slotSelect.value : '',
        interest: interestSelect ? interestSelect.value : SERVICE_OPTIONS[0],
      };

      const validation = validateAppointmentForm(input);
      if (!validation.valid) {
        Object.entries(validation.errors).forEach(([field, message]) => {
          const errEl = document.getElementById(`error-${field}`);
          if (errEl) {
            errEl.textContent = message;
            errEl.hidden = false;
          }
        });
        return;
      }

      const refNumber = `LAB-${Math.floor(1000 + Math.random() * 9000)}`;
      if (confirmedRefEl) {
        confirmedRefEl.textContent = `Appointment Confirmed · Ref ${refNumber}`;
      }
      if (confirmedSummaryEl) {
        confirmedSummaryEl.innerHTML = `
          Your private viewing for <strong class="confirmed-strong">${input.interest}</strong> is scheduled for
          <span class="tabular-nums confirmed-date">${input.preferredDate}</span>
          (${input.preferredSlot}). For immediate assistance, call
          <a href="${SHOWROOM_INFO.phoneHref}">${SHOWROOM_INFO.phoneDisplay}</a>.
        `;
      }
      if (appointmentFormWrap) appointmentFormWrap.hidden = true;
      if (appointmentConfirmed) appointmentConfirmed.hidden = false;
    });
  }

  // Wire Booking Buttons
  const headerBookBtn = document.getElementById('header-book-btn');
  const mobileBookBtn = document.getElementById('mobile-book-btn');
  const stripConsultBtn = document.getElementById('strip-consult-btn');
  const atelierBookBtn = document.getElementById('atelier-book-btn');
  const boutiqueBookBtn = document.getElementById('boutique-book-btn');

  if (headerBookBtn) headerBookBtn.addEventListener('click', () => openAppointmentModal());
  if (mobileBookBtn) {
    mobileBookBtn.addEventListener('click', () => {
      setMobileMenu(false);
      openAppointmentModal();
    });
  }
  if (stripConsultBtn) {
    stripConsultBtn.addEventListener('click', () =>
      openAppointmentModal('Custom Family-Crest Bridal Suite')
    );
  }
  if (atelierBookBtn) {
    atelierBookBtn.addEventListener('click', () =>
      openAppointmentModal('Jewellery Repair & Restoration')
    );
  }
  if (boutiqueBookBtn) {
    boutiqueBookBtn.addEventListener('click', () => openAppointmentModal());
  }

  // Global Escape Key Handler
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (mobileMenuOpen) setMobileMenu(false);
      if (creationModal && !creationModal.hidden) closeCreationModal();
      if (appointmentModal && !appointmentModal.hidden) closeAppointmentModal();
    }
  });

  // 8. Live IST Store Status & Footer Year
  const statusDayEl = document.getElementById('store-status-day');
  const statusTextEl = document.getElementById('store-status-text');
  const status = getStoreOpenStatus();
  if (statusDayEl) statusDayEl.textContent = `Jaipur Showroom Status (${status.istDayName})`;
  if (statusTextEl) statusTextEl.textContent = `${status.statusLabel} · ${status.scheduleSummary}`;

  const footerYearEl = document.getElementById('footer-year');
  if (footerYearEl) footerYearEl.textContent = String(new Date().getFullYear());

  // 9. Newsletter Subscription Form
  const newsletterForm = document.getElementById('newsletter-form');
  const newsletterEmail = document.getElementById('newsletter-email');
  const newsletterError = document.getElementById('newsletter-error');
  const newsletterSuccess = document.getElementById('newsletter-success');

  if (newsletterEmail && newsletterError) {
    newsletterEmail.addEventListener('input', () => {
      newsletterError.hidden = true;
    });
  }

  if (newsletterForm && newsletterEmail) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateNewsletterEmail(newsletterEmail.value)) {
        if (newsletterError) newsletterError.hidden = false;
        return;
      }
      if (newsletterError) newsletterError.hidden = true;
      newsletterForm.hidden = true;
      if (newsletterSuccess) newsletterSuccess.hidden = false;
      newsletterEmail.value = '';
    });
  }

  // 10. Initialize Google Maps Store Locator
  initShowroomMap({
    canvasEl: document.getElementById('map-canvas'),
    fallbackEl: document.getElementById('map-fallback'),
    controlsEl: document.getElementById('map-controls'),
    pinBtn: document.getElementById('map-pin-btn'),
    areaBtn: document.getElementById('map-area-btn'),
  });
});
