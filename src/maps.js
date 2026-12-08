import { SHOWROOM_INFO } from './showroom.js';

const WALLED_CITY_OVERVIEW = {
  lat: 26.9222,
  lng: 75.8266,
};

let mapsLoaderPromise = null;

export function setupQuotaAndAuthListeners(onQuotaExceeded) {
  window.gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };

  const originalConsoleError = console.error;
  console.error = (...args) => {
    const message = args
      .map((a) => (typeof a === 'string' ? a : String(a)))
      .join(' ');
    if (/Quota|quota|OVER_QUERY_LIMIT|RESOURCE_EXHAUSTED|RefererNotAllowedMapError|ApiTargetBlockedMapError/i.test(message)) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    originalConsoleError.apply(console, args);
  };

  window.addEventListener('gmp-quota-exceeded', () => {
    if (typeof onQuotaExceeded === 'function') {
      onQuotaExceeded();
    }
  });
}

function loadGoogleMapsScript(apiKey) {
  if (window.google?.maps?.importLibrary) {
    return Promise.resolve(window.google.maps);
  }
  if (mapsLoaderPromise) {
    return mapsLoaderPromise;
  }

  mapsLoaderPromise = new Promise((resolve, reject) => {
    const callbackName = '__initLaxmiMapsCallback';
    window[callbackName] = () => {
      delete window[callbackName];
      resolve(window.google.maps);
    };

    const script = document.createElement('script');
    const params = new URLSearchParams({
      key: apiKey,
      v: 'weekly',
      libraries: 'maps,marker',
      language: 'en',
      region: 'IN',
      loading: 'async',
      callback: callbackName,
    });
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => reject(new Error('Google Maps script failed to load.'));
    document.head.appendChild(script);
  });

  return mapsLoaderPromise;
}

export async function initShowroomMap({
  canvasEl,
  fallbackEl,
  controlsEl,
  pinBtn,
  areaBtn,
}) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey || !canvasEl) {
    if (fallbackEl) fallbackEl.hidden = false;
    if (controlsEl) controlsEl.hidden = true;
    return;
  }

  const showFallback = () => {
    if (canvasEl) canvasEl.hidden = true;
    if (controlsEl) controlsEl.hidden = true;
    if (fallbackEl) fallbackEl.hidden = false;
  };

  window.addEventListener('gmp-quota-exceeded', showFallback);

  try {
    await loadGoogleMapsScript(apiKey);
    const { Map, InfoWindow } = await window.google.maps.importLibrary('maps');
    const { AdvancedMarkerElement, PinElement } =
      await window.google.maps.importLibrary('marker');

    const map = new Map(canvasEl, {
      center: SHOWROOM_INFO.coordinates,
      zoom: 17,
      mapId: 'DEMO_MAP_ID',
      gestureHandling: 'cooperative',
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
    });

    const pin = new PinElement({
      background: '#3D2618',
      borderColor: '#E3C07B',
      glyphColor: '#FBF7F0',
      scale: 1.15,
    });

    const marker = new AdvancedMarkerElement({
      map,
      position: SHOWROOM_INFO.coordinates,
      title: SHOWROOM_INFO.name,
      content: pin,
    });

    const headerEl = document.createElement('span');
    headerEl.className = 'map-infowindow-header';
    headerEl.textContent = `लक्ष्मी आभूषण भण्डार · ${SHOWROOM_INFO.name}`;

    const contentEl = document.createElement('div');
    contentEl.className = 'map-infowindow-body';
    contentEl.innerHTML = `
      <p class="map-infowindow-address">${SHOWROOM_INFO.addressLine1}, ${SHOWROOM_INFO.cityStatePin}</p>
      <p class="map-infowindow-hours">
        Mon–Sat: ${SHOWROOM_INFO.hours.monToSat}<br />
        Sun: ${SHOWROOM_INFO.hours.sunday}
      </p>
      <a href="${SHOWROOM_INFO.mapsUrl}" target="_blank" rel="noopener noreferrer" class="map-infowindow-link">
        <span>Open in Google Maps</span>
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
          <polyline points="15 3 21 3 21 9"></polyline>
          <line x1="10" y1="14" x2="21" y2="3"></line>
        </svg>
      </a>
    `;

    const infoWindow = new InfoWindow({
      headerContent: headerEl,
      content: contentEl,
    });

    infoWindow.open({ anchor: marker, map });

    marker.addEventListener('gmp-click', () => {
      infoWindow.open({ anchor: marker, map });
    });

    if (pinBtn && areaBtn) {
      pinBtn.addEventListener('click', () => {
        pinBtn.classList.add('is-active');
        areaBtn.classList.remove('is-active');
        map.panTo(SHOWROOM_INFO.coordinates);
        map.setZoom(17);
        infoWindow.open({ anchor: marker, map });
      });

      areaBtn.addEventListener('click', () => {
        areaBtn.classList.add('is-active');
        pinBtn.classList.remove('is-active');
        map.panTo(WALLED_CITY_OVERVIEW);
        map.setZoom(15);
      });
    }
  } catch {
    showFallback();
  }
}
