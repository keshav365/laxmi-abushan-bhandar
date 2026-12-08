const DEVANAGARI_TOKEN_RE = /(\s+)/;
const DEVANAGARI_AKSHARA_RE =
  /(?:[\u0915-\u0939\u0958-\u095F]\u093C?\u094D\u200D?)*[\u0904-\u0939\u0958-\u0961\u0966-\u096F]\u093C?(?:[\u093E-\u094D\u094E\u094F\u0951-\u0957\u0962\u0963\u200C\u200D\u0900-\u0903])*|\S/g;

const LATIN_GRAPHEME_SEGMENTER =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('en', { granularity: 'grapheme' })
    : null;

/**
 * Splits a word into intact visual character units.
 * For Devanagari, keeps consonant + virama conjuncts and vowel signs (matras)
 * together as one Akshara unit so staggered turns never detach matras.
 */
export function segmentCharacters(word, isDevanagari = false) {
  if (!word) return [];
  if (isDevanagari) {
    return word.match(DEVANAGARI_AKSHARA_RE) || Array.from(word);
  }
  if (LATIN_GRAPHEME_SEGMENTER) {
    return Array.from(LATIN_GRAPHEME_SEGMENTER.segment(word), (s) => s.segment);
  }
  return Array.from(word);
}

/**
 * Tokenizes bilingual text into intact words separated by normal spaces.
 */
export function tokenizeBilingualText(text, isDevanagari = false) {
  const safeText = String(text || '');
  if (!safeText) return { tokens: [], totalChars: 0 };

  const rawParts = safeText.split(DEVANAGARI_TOKEN_RE);
  const tokens = [];
  let charIndex = 0;

  for (const part of rawParts) {
    if (!part) continue;
    if (/^\s+$/.test(part)) {
      tokens.push({ type: 'space', text: ' ' });
      continue;
    }
    const chars = segmentCharacters(part, isDevanagari).map((glyph) => ({
      glyph,
      index: charIndex++,
    }));
    tokens.push({ type: 'word', chars });
  }

  return { tokens, totalChars: charIndex };
}

/**
 * Computes staggered character turn delay (ms) within a 30–45ms per-character
 * budget synchronized across a shared wave duration.
 */
export function computeCharDelayMs(charIndex, totalChars, waveDurationMs = null) {
  if (charIndex <= 0 || totalChars <= 1) return 0;
  const stepPerChar = Math.min(45, Math.max(30, Math.round(920 / totalChars)));
  const duration = waveDurationMs ?? stepPerChar * totalChars;
  return Math.round((charIndex * duration) / totalChars);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderFaceMarkup(tokenized, isDevanagari, faceClass, isHidden, waveDurationMs) {
  const { tokens, totalChars } = tokenized;
  const inner = tokens
    .map((token) => {
      if (token.type === 'space') {
        return ' ';
      }
      const charsHtml = token.chars
        .map(({ glyph, index }) => {
          const delayMs = computeCharDelayMs(index, totalChars, waveDurationMs);
          return `<span class="char-unit ${isDevanagari ? 'char-unit--hi' : 'char-unit--en'}" style="--cd:${delayMs}ms">${escapeHtml(glyph)}</span>`;
        })
        .join('');
      return `<span class="flip-word">${charsHtml}</span>`;
    })
    .join('');

  return `<span class="flip-face ${faceClass}"${isHidden ? ' aria-hidden="true"' : ''}>${inner}</span>`;
}

/**
 * Builds two flat character-by-character faces for a single `.bilingual-flip` node.
 */
export function hydrateBilingualElement(el, hiText, enText, activeLang) {
  if (!el) return;
  const hi = hiText ?? el.dataset.hi ?? el.textContent.trim();
  const en = enText ?? el.dataset.en ?? hi;
  const lang = activeLang || document.documentElement.dataset.lang || 'hi';

  el.dataset.hi = hi;
  el.dataset.en = en;
  el.classList.add('bilingual-flip');

  const hiTokenized = tokenizeBilingualText(hi, true);
  const enTokenized = tokenizeBilingualText(en, false);
  const dominantCount = Math.max(hiTokenized.totalChars, enTokenized.totalChars, 1);
  const perCharMs = Math.min(45, Math.max(30, Math.round(920 / dominantCount)));
  const sharedWaveDurationMs = Math.min(1000, dominantCount * perCharMs);

  el.innerHTML =
    renderFaceMarkup(hiTokenized, true, 'flip-face--hi', lang !== 'hi', sharedWaveDurationMs) +
    renderFaceMarkup(enTokenized, false, 'flip-face--en', lang !== 'en', sharedWaveDurationMs);
}

/**
 * Hydrates all `.bilingual-flip` elements under `root`.
 */
export function hydrateBilingualFlipElements(root = document) {
  const lang = document.documentElement.dataset.lang || 'hi';
  root.querySelectorAll('.bilingual-flip').forEach((el) => {
    hydrateBilingualElement(el, el.dataset.hi, el.dataset.en, lang);
  });
}

/**
 * Updates `aria-hidden` accessibility state across hydrated `.bilingual-flip` elements.
 */
export function syncBilingualAria(lang) {
  document.querySelectorAll('.bilingual-flip').forEach((el) => {
    const hiFace = el.querySelector('.flip-face--hi');
    const enFace = el.querySelector('.flip-face--en');
    if (hiFace) hiFace.setAttribute('aria-hidden', String(lang !== 'hi'));
    if (enFace) enFace.setAttribute('aria-hidden', String(lang !== 'en'));
  });
}

/**
 * Starts a single 7-second interval controller toggling `html[data-lang]`
 * between `'hi'` and `'en'`, applying `will-change` only during the active flip.
 */
export function startBilingualFlipScheduler(intervalMs = 7000) {
  const rootEl = document.documentElement;
  if (!rootEl.dataset.lang) {
    rootEl.dataset.lang = 'hi';
  }
  syncBilingualAria(rootEl.dataset.lang);

  let clearFlipTimer = 0;

  const timerId = window.setInterval(() => {
    window.clearTimeout(clearFlipTimer);
    rootEl.classList.add('is-flipping');

    const nextLang = rootEl.dataset.lang === 'hi' ? 'en' : 'hi';
    rootEl.dataset.lang = nextLang;
    rootEl.lang = nextLang === 'hi' ? 'hi' : 'en';
    syncBilingualAria(nextLang);

    // Release temporary GPU `will-change` hints once the CSS transition wave settles
    clearFlipTimer = window.setTimeout(() => {
      rootEl.classList.remove('is-flipping');
    }, 1500);
  }, intervalMs);

  return () => {
    window.clearInterval(timerId);
    window.clearTimeout(clearFlipTimer);
    rootEl.classList.remove('is-flipping');
  };
}
