/**
 * First-Party-Einwilligung für eigene Auswertungs-Cookies.
 * Keine Google-Analytics- oder sonstigen Drittanbieter-Skripte.
 */
(function (window, document) {
  var CONSENT_COOKIE = 'saw_consent';
  var CONSENT_MAX_AGE = 60 * 60 * 24 * 365;
  var LEGACY_CONSENT_KEY = 'saw-analytics-consent';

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
    document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax' + secure;
    document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax; Domain=' + host + secure;
    document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax; Domain=.' + host + secure;
    document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax; Domain=.schwarz-auf-weiss.net' + secure;
  }

  function readChoice() {
    var value = readCookie(CONSENT_COOKIE);
    return value === 'granted' || value === 'denied' ? value : null;
  }

  function saveChoice(value) {
    writeCookie(CONSENT_COOKIE, value, CONSENT_MAX_AGE);
  }

  function clearLegacyAnalytics() {
    try { window.localStorage.removeItem(LEGACY_CONSENT_KEY); } catch (e) {}
    var parts = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < parts.length; i++) {
      var name = parts[i].split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid' || name.indexOf('_gat') === 0) {
        deleteCookie(name);
      }
    }
  }

  function hideBanner() {
    var banner = document.getElementById('cookie-banner');
    if (banner) banner.remove();
  }

  function startAnalytics() {
    if (!window.SAW_BI) return;
    window.SAW_BI.enable();
    window.SAW_BI.trackPageView();
  }

  function stopAnalytics() {
    if (window.SAW_BI) window.SAW_BI.disable();
  }

  function applyChoice(choice) {
    saveChoice(choice);
    hideBanner();
    if (choice === 'granted') startAnalytics();
    else stopAnalytics();
  }

  function showBanner() {
    hideBanner();
    var box = document.createElement('div');
    box.id = 'cookie-banner';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'false');
    box.setAttribute('aria-label', 'Einwilligung zu eigenen Cookies');
    box.innerHTML =
      '<p>Diese Website möchte eigene Cookies verwenden, um die Nutzung der Seiten für die eigene Auswertung und Business Intelligence der Schwarz auf Weiss AG statistisch zu erfassen. Die Auswertung startet nur, wenn Sie zustimmen. Mehr dazu steht in der <a href="datenschutz.html">Datenschutzerklärung</a>.</p>' +
      '<div class="cookie-actions">' +
      '<button type="button" data-choice="denied">Ablehnen</button>' +
      '<button type="button" data-choice="granted">Zustimmen</button>' +
      '</div>';
    box.addEventListener('click', function (event) {
      var choice = event.target && event.target.getAttribute('data-choice');
      if (choice === 'granted' || choice === 'denied') applyChoice(choice);
    });
    document.body.appendChild(box);
  }

  window.sawCookieSettings = showBanner;

  document.addEventListener('click', function (event) {
    if (event.target && event.target.closest && event.target.closest('.cookie-settings')) {
      event.preventDefault();
      showBanner();
    }
  });

  clearLegacyAnalytics();

  var choice = readChoice();
  if (choice === 'granted') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startAnalytics);
    } else {
      startAnalytics();
    }
  } else if (choice !== 'denied') {
    if (window.SAW_BI) window.SAW_BI.disable();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showBanner);
    else showBanner();
  } else if (window.SAW_BI) {
    window.SAW_BI.disable();
  }
})(window, document);
