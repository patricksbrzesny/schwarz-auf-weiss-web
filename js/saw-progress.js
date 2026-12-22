/** Shared learning progress and navigation state. No analytics or consent popup. */
(function (window, document) {
  var cookieName = 'saw_first_test';
  var test = document.getElementById('progress-introduction');
  var recovery = document.getElementById('recovery');
  var versionLinks = document.querySelectorAll('[data-version-link]');

  function passed() {
    return document.cookie.split(';').some(function (part) {
      return part.trim() === cookieName + '=passed';
    });
  }

  function showState() {
    var complete = passed();
    versionLinks.forEach(function (link) {
      if (complete) {
        link.setAttribute('href', link.getAttribute('data-version-link'));
        link.removeAttribute('aria-disabled');
        link.removeAttribute('tabindex');
      } else {
        link.removeAttribute('href');
        link.setAttribute('aria-disabled', 'true');
        link.setAttribute('tabindex', '-1');
      }
    });
    if (test) {
      test.classList.toggle('passed', complete);
      test.querySelector('[role="status"]').textContent = complete ? 'Passed' : '';
    }
    if (recovery) recovery.hidden = !complete;
  }

  function clearLegacyAnalytics() {
    try {
      window.localStorage.removeItem('saw_bi_events');
      window.localStorage.removeItem('saw-analytics-consent');
    } catch (error) {}
    document.cookie.split(';').forEach(function (part) {
      var name = part.split('=')[0].trim();
      if (!['saw_consent', 'saw_vid', 'saw_sid'].includes(name)) return;
      var expired = name + '=; Max-Age=0; Path=/; SameSite=Lax';
      if (window.location.protocol === 'https:') expired += '; Secure';
      document.cookie = expired;
      document.cookie = expired + '; Domain=' + window.location.hostname;
      document.cookie = expired + '; Domain=.schwarz-auf-weiss.net';
    });
  }

  versionLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      showState();
      if (!passed()) event.preventDefault();
    });
  });

  if (test) {
    test.querySelector('.test-action').addEventListener('click', function (event) {
      event.preventDefault();
      document.cookie = cookieName + '=passed; Path=/; SameSite=Lax' +
        (window.location.protocol === 'https:' ? '; Secure' : '');
      showState();
    });
  }

  if (recovery) {
    recovery.querySelector('.reset-action').addEventListener('click', function (event) {
      event.preventDefault();
      if (!passed()) return;
      document.cookie = cookieName + '=; Max-Age=0; Path=/; SameSite=Lax' +
        (window.location.protocol === 'https:' ? '; Secure' : '');
      showState();
    });
  }

  clearLegacyAnalytics();
  window.addEventListener('pageshow', showState);
  window.addEventListener('focus', showState);
  showState();
})(window, document);
