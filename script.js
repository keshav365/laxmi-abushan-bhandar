import {
  JEWELRY_CATEGORIES,
  JEWELRY_PIECES,
  STANDARD_ANGLES,
} from './src/jewelryData.js';
import {
  renderAtelierCraftCanvas,
  renderHeroShowcaseCanvas,
  renderPieceAngleToDataUrl,
  renderShowroomLocatorCanvas,
} from './src/jewelryRenderer.js';
import {
  JAIPUR_BENCHMARK_INPUTS,
  calculateIndiaBullionRates,
  fetchLiveBullionRates,
  formatInr,
} from './src/bullion.js';
import {
  SHOWROOM_INFO,
  filterJewelryPieces,
  getStoreOpenStatus,
  validateAppointmentForm,
  validateNewsletterEmail,
} from './src/showroom.js';

// Helper to build true 3D two-faced bilingual flip markup (Hindi <-> English)
function flipHtml(hiText, enText, { block = false, align = 'left' } = {}) {
  const modeClass = block ? 'bilingual-flip--block' : `flip-${align}`;
  const activeLang = document.documentElement.dataset.lang || 'hi';
  const hiHidden = activeLang === 'en' ? ' aria-hidden="true"' : '';
  const enHidden = activeLang === 'hi' ? ' aria-hidden="true"' : '';
  return `
    <span class="bilingual-flip ${modeClass}" data-bilingual>
      <span class="flip-rotor">
        <span class="flip-face flip-face--hi" lang="hi"${hiHidden}>${hiText}</span>
        <span class="flip-face flip-face--en" lang="en"${enHidden}>${enText}</span>
      </span>
    </span>
  `;
}

// Smooth GPU cross-fade + subtle rotateY turn between two alternating <img> layers
function transitionStageImage(stageEl, nextDataUrl, altText) {
  if (!stageEl || !nextDataUrl) return;
  const layerA = stageEl.querySelector('.angle-layer[data-slot="a"]');
  const layerB = stageEl.querySelector('.angle-layer[data-slot="b"]');
  if (!layerA || !layerB) return;

  const isAActive = layerA.classList.contains('is-active');
  const incoming = isAActive ? layerB : layerA;
  const outgoing = isAActive ? layerA : layerB;

  if (incoming.getAttribute('src') !== nextDataUrl) {
    incoming.src = nextDataUrl;
  }
  incoming.alt = altText;

  // Trigger GPU composited cross-fade on next animation frame
  requestAnimationFrame(() => {
    incoming.classList.add('is-active');
    outgoing.classList.remove('is-active');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  // =========================================================================
  // 1. 7-Second Endless Bilingual Turning Animation (Hindi <-> English)
  //    setInterval strictly toggles the state; CSS GPU handles the 3D flip.
  // =========================================================================
  let currentLang = 'hi';
  const searchInput = document.getElementById('gallery-search');
  const newsletterEmail = document.getElementById('newsletter-email');

  const syncBilingualAccessibility = (lang) => {
    document.documentElement.dataset.lang = lang;
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-bilingual]').forEach((wrap) => {
      const hiFace = wrap.querySelector('.flip-face--hi');
      const enFace = wrap.querySelector('.flip-face--en');
      if (hiFace) hiFace.setAttribute('aria-hidden', String(lang !== 'hi'));
      if (enFace) enFace.setAttribute('aria-hidden', String(lang !== 'en'));
    });

    if (searchInput) {
      searchInput.placeholder =
        lang === 'hi'
          ? 'कुंदन, हीरा, चाँदी खोजें...'
          : 'Search Kundan, diamond, silver...';
    }
    if (newsletterEmail) {
      newsletterEmail.placeholder =
        lang === 'hi' ? 'ईमेल दर्ज करें...' : 'Enter your email...';
    }
  };

  syncBilingualAccessibility('hi');

  window.setInterval(() => {
    currentLang = currentLang === 'hi' ? 'en' : 'hi';
    syncBilingualAccessibility(currentLang);
  }, 7000);

  // =========================================================================
  // 2. Render Hero & Atelier Programmatic Canvas Artwork Immediately
  // =========================================================================
  renderHeroShowcaseCanvas(document.getElementById('hero-canvas'));
  renderAtelierCraftCanvas(document.getElementById('atelier-canvas'));

  // =========================================================================
  // 3. Sticky Header & Mobile Drawer
  // =========================================================================
  const headerEl = document.getElementById('site-header');
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const mobileIconMenu = document.getElementById('mobile-icon-menu');
  const mobileIconClose = document.getElementById('mobile-icon-close');
  let mobileMenuOpen = false;

  const syncHeaderState = () => {
    if (!headerEl) return;
    headerEl.classList.toggle('is-light', window.scrollY > 36 || mobileMenuOpen);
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
  window.addEventListener('scroll', syncHeaderState, { passive: true });
  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => setMobileMenu(!mobileMenuOpen));
  }
  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => setMobileMenu(false));
  });

  // =========================================================================
  // 4. Today's Gold & Silver Prices Controller (Live Spot + Benchmark Fallback)
  // =========================================================================
  let bullionUnitMode = 'standard';
  let currentRates = calculateIndiaBullionRates({
    ...JAIPUR_BENCHMARK_INPUTS,
    updatedAt: new Date().toISOString(),
  });

  const unitStdBtn = document.getElementById('unit-std-btn');
  const unitGramBtn = document.getElementById('unit-gram-btn');
  const refreshRatesBtn = document.getElementById('refresh-rates-btn');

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
      rateGold24Main.textContent = formatInr(isGram ? metals.gold24k.per1g : metals.gold24k.per10g);
    }
    if (rateGold24Unit) {
      rateGold24Unit.innerHTML = flipHtml(isGram ? '/ १ ग्राम' : '/ १० ग्राम', isGram ? '/ 1 g' : '/ 10 g');
    }
    if (rateGold24Sub) {
      rateGold24Sub.innerHTML = flipHtml(
        isGram ? `${formatInr(metals.gold24k.per10g)} प्रति १० ग्राम` : `${formatInr(metals.gold24k.per1g)} प्रति ग्राम`,
        isGram ? `${formatInr(metals.gold24k.per10g)} per 10 g` : `${formatInr(metals.gold24k.per1g)} per gram`,
        { block: true }
      );
    }

    if (rateGold22Main) {
      rateGold22Main.textContent = formatInr(isGram ? metals.gold22k.per1g : metals.gold22k.per10g);
    }
    if (rateGold22Unit) {
      rateGold22Unit.innerHTML = flipHtml(isGram ? '/ १ ग्राम' : '/ १० ग्राम', isGram ? '/ 1 g' : '/ 10 g');
    }
    if (rateGold22Sub) {
      rateGold22Sub.innerHTML = flipHtml(
        `राजपूताना मानक · ${formatInr(isGram ? metals.gold22k.per10g : metals.gold22k.per1g)}`,
        `Rajputana Standard · ${formatInr(isGram ? metals.gold22k.per10g : metals.gold22k.per1g)}`,
        { block: true }
      );
    }

    if (rateGold18Main) {
      rateGold18Main.textContent = formatInr(isGram ? metals.gold18k.per1g : metals.gold18k.per10g);
    }
    if (rateGold18Unit) {
      rateGold18Unit.innerHTML = flipHtml(isGram ? '/ १ ग्राम' : '/ १० ग्राम', isGram ? '/ 1 g' : '/ 10 g');
    }
    if (rateGold18Sub) {
      rateGold18Sub.innerHTML = flipHtml(
        `पोलकी-हीरा आधार · ${formatInr(isGram ? metals.gold18k.per10g : metals.gold18k.per1g)}`,
        `Polki & Jadau Base · ${formatInr(isGram ? metals.gold18k.per10g : metals.gold18k.per1g)}`,
        { block: true }
      );
    }

    if (rateSilverMain) {
      rateSilverMain.textContent = formatInr(isGram ? metals.silver999.per1g : metals.silver999.per1kg);
    }
    if (rateSilverUnit) {
      rateSilverUnit.innerHTML = flipHtml(isGram ? '/ १ ग्राम' : '/ १ किग्रा', isGram ? '/ 1 g' : '/ 1 kg');
    }
    if (rateSilverSub) {
      rateSilverSub.innerHTML = flipHtml(
        `९२५ चाँदी: ${formatInr(isGram ? metals.silver925.per1g : metals.silver925.per10g)} ${isGram ? '/ ग्राम' : '/ १० ग्राम'}`,
        `925 Sterling: ${formatInr(isGram ? metals.silver925.per1g : metals.silver925.per10g)} ${isGram ? '/ g' : '/ 10 g'}`,
        { block: true }
      );
    }

    if (ratesSourceText) ratesSourceText.textContent = source;
    if (ratesUpdatedText) ratesUpdatedText.textContent = `Updated ${updatedDisplay}`;
  };

  const refreshLiveBullion = async () => {
    if (refreshRatesBtn) {
      refreshRatesBtn.disabled = true;
      refreshRatesBtn.classList.add('is-loading');
    }
    currentRates = await fetchLiveBullionRates();
    renderBullionRates();
    if (refreshRatesBtn) {
      refreshRatesBtn.disabled = false;
      refreshRatesBtn.classList.remove('is-loading');
    }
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

  // =========================================================================
  // 5. Multi-Angle Jewelry Showcase Gallery + Lazy IntersectionObserver Cache
  // =========================================================================
  let selectedCategory = 'All';
  let searchQuery = '';
  const selectedAngleByPiece = new Map(JEWELRY_PIECES.map((p) => [p.id, 0]));

  const tablistEl = document.getElementById('category-tablist');
  const countEl = document.getElementById('gallery-count');
  const emptyEl = document.getElementById('gallery-empty');
  const gridEl = document.getElementById('gallery-grid');
  const resetBtn = document.getElementById('reset-filters-btn');

  // Lazy offscreen artwork renderer triggered only as cards approach the viewport
  const cardObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const card = entry.target;
        const pieceId = card.dataset.pieceId;
        const activeAngle = selectedAngleByPiece.get(pieceId) || 0;
        const stageEl = card.querySelector('.angle-stage');
        const url = renderPieceAngleToDataUrl(pieceId, activeAngle);
        transitionStageImage(stageEl, url, `${pieceId} view ${activeAngle + 1}`);
        cardObserver.unobserve(card);
      });
    },
    { rootMargin: '240px 0px' }
  );

  const renderCategoryTabs = () => {
    if (!tablistEl) return;
    tablistEl.innerHTML = '';
    JEWELRY_CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'filter-tab';
      btn.setAttribute('aria-selected', String(selectedCategory === cat.id));
      btn.innerHTML = flipHtml(cat.hi, cat.en, { align: 'center' });
      btn.addEventListener('click', () => {
        selectedCategory = cat.id;
        renderCategoryTabs();
        renderGallery();
      });
      tablistEl.appendChild(btn);
    });
  };

  const renderGallery = () => {
    if (!gridEl || !countEl || !emptyEl) return;
    const filtered = filterJewelryPieces(JEWELRY_PIECES, selectedCategory, searchQuery);

    countEl.innerHTML = flipHtml(
      `${filtered.length} आभूषण`,
      `${filtered.length} ${filtered.length === 1 ? 'Creation' : 'Creations'}`,
      { align: 'right' }
    );

    if (filtered.length === 0) {
      gridEl.innerHTML = '';
      gridEl.hidden = true;
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    gridEl.hidden = false;
    gridEl.innerHTML = '';

    filtered.forEach((piece) => {
      const activeAngle = selectedAngleByPiece.get(piece.id) || 0;
      const article = document.createElement('article');
      article.className = 'creation-card';
      article.dataset.pieceId = piece.id;

      const angleButtonsHtml = STANDARD_ANGLES.map(
        (ang, idx) => `
          <button
            type="button"
            role="tab"
            class="angle-btn"
            data-angle-idx="${idx}"
            aria-selected="${String(activeAngle === idx)}"
          >
            ${flipHtml(ang.shortHi, ang.shortEn, { align: 'center' })}
          </button>
        `
      ).join('');

      const activeAngleMeta = STANDARD_ANGLES[activeAngle];

      article.innerHTML = `
        <div class="angle-stage" data-testid="angle-stage-${piece.id}">
          <img class="angle-layer is-active" data-slot="a" alt="${piece.name.en} — ${activeAngleMeta.en}" />
          <img class="angle-layer" data-slot="b" alt="" />
          <span class="angle-caption-badge">
            ${flipHtml(activeAngleMeta.hi, activeAngleMeta.en, { align: 'left' })}
          </span>
        </div>

        <div role="tablist" aria-label="Viewing angles for ${piece.name.en}" class="angle-switcher">
          ${angleButtonsHtml}
        </div>

        <div class="creation-meta">
          ${flipHtml(
            `${piece.collection.hi} · ${piece.categoryLabel.hi}`,
            `${piece.collection.en} · ${piece.categoryLabel.en}`,
            { align: 'left' }
          )}
        </div>

        <h3 class="creation-title">
          ${flipHtml(piece.name.hi, piece.name.en, { block: true })}
        </h3>

        <p class="creation-desc">
          ${flipHtml(piece.description.hi, piece.description.en, { block: true })}
        </p>

        <div class="creation-footer">
          <div class="creation-weight-price tabular-nums">
            <span>${flipHtml(piece.approxWeight.hi, piece.approxWeight.en)}</span>
            <span class="creation-price-tag">${flipHtml(piece.priceEstimate.hi, piece.priceEstimate.en)}</span>
          </div>
          <button type="button" class="creation-inspect-btn" aria-label="Inspect ${piece.name.en}">
            ${flipHtml('विस्तार देखें →', 'Inspect →', { align: 'center' })}
          </button>
        </div>
      `;

      // Wire interactive angle switcher buttons with smooth GPU transition
      const stageEl = article.querySelector('.angle-stage');
      const badgeEl = article.querySelector('.angle-caption-badge');
      const angleBtns = article.querySelectorAll('.angle-btn');

      angleBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextIdx = Number(btn.dataset.angleIdx);
          selectedAngleByPiece.set(piece.id, nextIdx);

          angleBtns.forEach((b) =>
            b.setAttribute('aria-selected', String(Number(b.dataset.angleIdx) === nextIdx))
          );

          const angleMeta = STANDARD_ANGLES[nextIdx];
          if (badgeEl) {
            badgeEl.innerHTML = flipHtml(angleMeta.hi, angleMeta.en, { align: 'left' });
          }
          const nextDataUrl = renderPieceAngleToDataUrl(piece.id, nextIdx);
          transitionStageImage(stageEl, nextDataUrl, `${piece.name.en} — ${angleMeta.en}`);
        });
      });

      // Pre-warm remaining angles in background on card pointerenter for 0ms clicks
      article.addEventListener(
        'pointerenter',
        () => {
          [0, 1, 2, 3].forEach((idx) => renderPieceAngleToDataUrl(piece.id, idx));
        },
        { once: true }
      );

      // Open multi-angle Detail Modal on Inspect button click
      const inspectBtn = article.querySelector('.creation-inspect-btn');
      if (inspectBtn) {
        inspectBtn.addEventListener('click', () =>
          openCreationModal(piece, selectedAngleByPiece.get(piece.id) || 0)
        );
      }

      gridEl.appendChild(article);
      cardObserver.observe(article);
    });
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

  // =========================================================================
  // 6. Creation Multi-Angle Detail Modal
  // =========================================================================
  const creationModal = document.getElementById('creation-modal');
  const creationModalPanel = document.getElementById('creation-modal-panel');
  const creationModalClose = document.getElementById('creation-modal-close');
  const creationModalBook = document.getElementById('creation-modal-book');
  const modalStage = document.getElementById('modal-angle-stage');
  const modalLayerA = document.getElementById('modal-layer-a');
  const modalLayerB = document.getElementById('modal-layer-b');
  const modalAngleCaption = document.getElementById('modal-angle-caption');
  const modalAngleSwitcher = document.getElementById('modal-angle-switcher');
  let activeModalPiece = null;

  if (modalLayerA) modalLayerA.dataset.slot = 'a';
  if (modalLayerB) modalLayerB.dataset.slot = 'b';

  const setModalAngle = (piece, angleIdx) => {
    const meta = STANDARD_ANGLES[angleIdx];
    const url = renderPieceAngleToDataUrl(piece.id, angleIdx);
    transitionStageImage(modalStage, url, `${piece.name.en} — ${meta.en}`);
    if (modalAngleCaption) {
      modalAngleCaption.innerHTML = flipHtml(meta.hi, meta.en, { align: 'left' });
    }
    if (modalAngleSwitcher) {
      modalAngleSwitcher.querySelectorAll('.angle-btn').forEach((btn) => {
        btn.setAttribute('aria-selected', String(Number(btn.dataset.angleIdx) === angleIdx));
      });
    }
  };

  const openCreationModal = (piece, initialAngle = 0) => {
    activeModalPiece = piece;
    if (!creationModal) return;

    if (modalAngleSwitcher) {
      modalAngleSwitcher.innerHTML = STANDARD_ANGLES.map(
        (ang, idx) => `
          <button type="button" role="tab" class="angle-btn" data-angle-idx="${idx}" aria-selected="${String(idx === initialAngle)}">
            ${flipHtml(ang.shortHi, ang.shortEn, { align: 'center' })}
          </button>
        `
      ).join('');

      modalAngleSwitcher.querySelectorAll('.angle-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          setModalAngle(piece, Number(btn.dataset.angleIdx));
        });
      });
    }

    setModalAngle(piece, initialAngle);

    document.getElementById('creation-modal-kicker').innerHTML = flipHtml(
      `${piece.collection.hi} · ${piece.categoryLabel.hi}`,
      `${piece.collection.en} · ${piece.categoryLabel.en}`
    );
    document.getElementById('creation-modal-title').innerHTML = flipHtml(
      piece.name.hi,
      piece.name.en,
      { block: true }
    );
    document.getElementById('creation-modal-desc').innerHTML = flipHtml(
      piece.description.hi,
      piece.description.en,
      { block: true }
    );
    document.getElementById('spec-craft').innerHTML = flipHtml(
      piece.craftTechnique.hi,
      piece.craftTechnique.en,
      { align: 'right' }
    );
    document.getElementById('spec-purity').innerHTML = flipHtml(
      piece.purity.hi,
      piece.purity.en,
      { align: 'right' }
    );
    document.getElementById('spec-stones').innerHTML = flipHtml(
      piece.gemstones.hi,
      piece.gemstones.en,
      { align: 'right' }
    );
    document.getElementById('spec-weight').innerHTML = flipHtml(
      piece.approxWeight.hi,
      piece.approxWeight.en,
      { align: 'right' }
    );
    document.getElementById('spec-price').innerHTML = flipHtml(
      piece.priceEstimate.hi,
      piece.priceEstimate.en,
      { align: 'right' }
    );
    document.getElementById('creation-modal-note').innerHTML = flipHtml(
      piece.heritageNote.hi,
      piece.heritageNote.en,
      { block: true }
    );

    creationModal.hidden = false;
  };

  const closeCreationModal = () => {
    activeModalPiece = null;
    if (creationModal) creationModal.hidden = true;
  };

  if (creationModalClose) creationModalClose.addEventListener('click', closeCreationModal);
  if (creationModal) creationModal.addEventListener('click', closeCreationModal);
  if (creationModalPanel) {
    creationModalPanel.addEventListener('click', (e) => e.stopPropagation());
  }

  // =========================================================================
  // 7. Appointment Modal & Validation
  // =========================================================================
  const appointmentModal = document.getElementById('appointment-modal');
  const appointmentPanel = document.getElementById('appointment-modal-panel');
  const appointmentClose = document.getElementById('appointment-modal-close');
  const appointmentFormWrap = document.getElementById('appointment-form-wrap');
  const appointmentConfirmed = document.getElementById('appointment-confirmed');
  const appointmentForm = document.getElementById('appointment-form');
  const interestSelect = document.getElementById('booking-interest');
  const confirmedRefEl = document.getElementById('confirmed-ref');
  const confirmedSummaryEl = document.getElementById('confirmed-summary');
  const confirmedDoneBtn = document.getElementById('confirmed-done-btn');

  const SERVICE_OPTIONS = [
    'Jewellery Repair & Restoration',
    'Custom Bridal Set Commission',
    'Ceremonial Silver Gifting',
    ...JEWELRY_PIECES.map((p) => p.name.en),
  ];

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
      interestSelect.value =
        SERVICE_OPTIONS.find((opt) => opt.includes(preselectedPiece)) || SERVICE_OPTIONS[0];
    }
    if (appointmentModal) appointmentModal.hidden = false;
  };

  const closeAppointmentModal = () => {
    clearBookingErrors();
    if (appointmentModal) appointmentModal.hidden = true;
  };

  if (creationModalBook) {
    creationModalBook.addEventListener('click', () => {
      const pieceName = activeModalPiece?.name?.en;
      closeCreationModal();
      openAppointmentModal(pieceName);
    });
  }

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
        fullName: document.getElementById('booking-name')?.value || '',
        phone: document.getElementById('booking-phone')?.value || '',
        preferredDate: document.getElementById('booking-date')?.value || '',
        preferredSlot: document.getElementById('booking-slot')?.value || '',
        interest: interestSelect?.value || SERVICE_OPTIONS[0],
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
      if (confirmedRefEl) confirmedRefEl.textContent = `Ref ${refNumber}`;
      if (confirmedSummaryEl) {
        confirmedSummaryEl.innerHTML = `
          Private viewing for <strong>${input.interest}</strong> scheduled on
          <span class="tabular-nums">${input.preferredDate}</span> (${input.preferredSlot}).
          Call <a href="${SHOWROOM_INFO.phoneHref}">${SHOWROOM_INFO.phoneDisplay}</a> for assistance.
        `;
      }
      if (appointmentFormWrap) appointmentFormWrap.hidden = true;
      if (appointmentConfirmed) appointmentConfirmed.hidden = false;
    });
  }

  document.getElementById('header-book-btn')?.addEventListener('click', () => openAppointmentModal());
  document.getElementById('mobile-book-btn')?.addEventListener('click', () => {
    setMobileMenu(false);
    openAppointmentModal();
  });
  document.getElementById('atelier-book-btn')?.addEventListener('click', () =>
    openAppointmentModal('Jewellery Repair & Restoration')
  );
  document.getElementById('boutique-book-btn')?.addEventListener('click', () =>
    openAppointmentModal()
  );

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (mobileMenuOpen) setMobileMenu(false);
      if (creationModal && !creationModal.hidden) closeCreationModal();
      if (appointmentModal && !appointmentModal.hidden) closeAppointmentModal();
    }
  });

  // =========================================================================
  // 8. Live Bilingual Store Status, Programmatic Map Toggle & Newsletter
  // =========================================================================
  const status = getStoreOpenStatus();
  const statusDayEl = document.getElementById('store-status-day');
  const statusTextEl = document.getElementById('store-status-text');
  if (statusDayEl) {
    statusDayEl.innerHTML = flipHtml(
      `जयपुर शोरूम स्थिति (${status.istDayName.hi})`,
      `Jaipur Showroom Status (${status.istDayName.en})`
    );
  }
  if (statusTextEl) {
    statusTextEl.innerHTML = flipHtml(status.statusText.hi, status.statusText.en);
  }

  const mapCanvas = document.getElementById('showroom-map-canvas');
  const mapPinBtn = document.getElementById('map-pin-btn');
  const mapAreaBtn = document.getElementById('map-area-btn');
  renderShowroomLocatorCanvas(mapCanvas, 'pin');

  mapPinBtn?.addEventListener('click', () => {
    mapPinBtn.classList.add('is-active');
    mapAreaBtn?.classList.remove('is-active');
    renderShowroomLocatorCanvas(mapCanvas, 'pin');
  });

  mapAreaBtn?.addEventListener('click', () => {
    mapAreaBtn.classList.add('is-active');
    mapPinBtn?.classList.remove('is-active');
    renderShowroomLocatorCanvas(mapCanvas, 'area');
  });

  const footerYearEl = document.getElementById('footer-year');
  if (footerYearEl) footerYearEl.textContent = String(new Date().getFullYear());

  const newsletterForm = document.getElementById('newsletter-form');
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
});
