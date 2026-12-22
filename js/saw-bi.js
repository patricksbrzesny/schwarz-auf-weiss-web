/**
 * First-Party-Auswertung der Schwarz auf Weiss Website.
 *
 * Erfasst Nutzungsereignisse nur nach Einwilligung und nur im Browser
 * des Besuchers. Es gibt keine Aufrufe an Google oder andere Drittanbieter.
 *
 * Bisher hat Google Analytics über gtag('config') ausschließlich
 * automatische Seitenaufrufe (page_view) erfasst. Dieses Modul bildet
 * dasselbe Signal first-party ab.
 *
 * Späteren eigenen BI-Endpunkt anbinden:
 *   1. In dieser Datei SAW_BI_ENDPOINT auf eine eigene URL setzen,
 *      zum Beispiel '/api/bi' oder 'https://www.schwarz-auf-weiss.net/api/bi'.
 *   2. Der Endpunkt muss first-party sein (gleiche Origin oder
 *      schwarz-auf-weiss.net bzw. eine Subdomain davon).
 *   3. Vor dem Livegang die Datenschutzerklärung um die serverseitige
 *      Speicherung, Speicherdauer und den Empfänger ergänzen.
 *
 * Ohne gesetzten Endpunkt bleiben die Ereignisse lokal im Browser
 * (localStorage-Schlüssel saw_bi_events) und werden nicht versendet.
 */
(function (window, document) {
  var ENDPOINT = null;
  var EVENTS_KEY = 'saw_bi_events';
  var VISITOR_COOKIE = 'saw_vid';
  var SESSION_COOKIE = 'saw_sid';
  var MAX_EVENTS = 200;
  var VISITOR_MAX_AGE = 60 * 60 * 24 * 180;
  var enabled = false;

  function isFirstPartyUrl(url) {
    if (!url) return false;
    try {
      var parsed = new URL(url, window.location.href);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
      var host = parsed.hostname;
      return parsed.origin === window.location.origin ||
        host === 'schwarz-auf-weiss.net' ||
        host.slice(-22) === '.schwarz-auf-weiss.net';
    } catch (e) {
      return false;
    }
  }

  function readCookie(name) {
    var parts = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (part.indexOf(name + '=') === 0) {
        try {
          return decodeURIComponent(part.slice(name.length + 1));
        } catch (e) {
          return part.slice(name.length + 1);
        }
      }
    }
    return null;
  }

  function writeCookie(name, value, maxAge) {
    var cookie = name + '=' + encodeURIComponent(value) + '; Path=/; SameSite=Lax';
    if (typeof maxAge === 'number') cookie += '; Max-Age=' + maxAge;
    if (window.location.protocol === 'https:') cookie += '; Secure';
    document.cookie = cookie;
  }

  function deleteCookie(name) {
    var host = window.location.hostname;
    var secure = window.location.protocol === 'https:' ? '; Secure' : '';
    var bases = [
      name + '=; Max-Age=0; Path=/; SameSite=Lax' + secure,
      name + '=; Max-Age=0; Path=/; SameSite=Lax; Domain=' + host + secure,
      name + '=; Max-Age=0; Path=/; SameSite=Lax; Domain=.' + host + secure
    ];
    for (var i = 0; i < bases.length; i++) document.cookie = bases[i];
  }

  function randomId() {
    if (window.crypto && window.crypto.getRandomValues) {
      var bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      var out = '';
      for (var i = 0; i < bytes.length; i++) {
        out += (bytes[i] + 256).toString(16).slice(1);
      }
      return out;
    }
    return String(Date.now()) + '-' + String(Math.random()).slice(2);
  }

  function readEvents() {
    try {
      var raw = window.localStorage.getItem(EVENTS_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeEvents(events) {
    try {
      window.localStorage.setItem(EVENTS_KEY, JSON.stringify(events.slice(-MAX_EVENTS)));
    } catch (e) {}
  }

  function clearLocalStore() {
    try { window.localStorage.removeItem(EVENTS_KEY); } catch (e) {}
    deleteCookie(VISITOR_COOKIE);
    deleteCookie(SESSION_COOKIE);
  }

  function ensureVisitorId() {
    var id = readCookie(VISITOR_COOKIE);
    if (!id) {
      id = randomId();
      writeCookie(VISITOR_COOKIE, id, VISITOR_MAX_AGE);
    }
    return id;
  }

  function ensureSessionId() {
    var id = readCookie(SESSION_COOKIE);
    if (!id) {
      id = randomId();
      writeCookie(SESSION_COOKIE, id);
    }
    return id;
  }

  function referrerHost() {
    if (!document.referrer) return '';
    try {
      return new URL(document.referrer).hostname;
    } catch (e) {
      return '';
    }
  }

  function sendToEndpoint(event) {
    if (!isFirstPartyUrl(ENDPOINT)) return;
    var body = JSON.stringify(event);
    if (window.navigator && typeof window.navigator.sendBeacon === 'function') {
      try {
        var blob = new Blob([body], { type: 'application/json' });
        if (window.navigator.sendBeacon(ENDPOINT, blob)) return;
      } catch (e) {}
    }
    if (typeof window.fetch === 'function') {
      window.fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body,
        credentials: 'same-origin',
        keepalive: true
      }).catch(function () {});
    }
  }

  function track(name, data) {
    if (!enabled) return null;
    var event = {
      name: name,
      ts: new Date().toISOString(),
      path: window.location.pathname,
      title: document.title,
      ref: referrerHost(),
      lang: window.navigator.language || '',
      vid: ensureVisitorId(),
      sid: ensureSessionId()
    };
    if (data && typeof data === 'object') {
      event.data = data;
    }
    var events = readEvents();
    events.push(event);
    writeEvents(events);
    sendToEndpoint(event);
    return event;
  }

  function enable() {
    enabled = true;
    ensureVisitorId();
    ensureSessionId();
  }

  function disable() {
    enabled = false;
    clearLocalStore();
  }

  function trackPageView() {
    return track('page_view');
  }

  window.SAW_BI = {
    enable: enable,
    disable: disable,
    track: track,
    trackPageView: trackPageView,
    isEnabled: function () { return enabled; },
    getStoredEvents: readEvents,
    getEndpoint: function () { return ENDPOINT; },
    setEndpoint: function (url) {
      ENDPOINT = isFirstPartyUrl(url) ? url : null;
      return ENDPOINT;
    }
  };

  if (ENDPOINT) window.SAW_BI.setEndpoint(ENDPOINT);
})(window, document);
