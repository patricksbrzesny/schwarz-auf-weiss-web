/** First-test progress, saved only when the visitor follows the red link. */
(function (window, document) {
  var COOKIE = 'saw_first_test';

  function passed() {
    return document.cookie.split(';').some(function (part) {
      return part.trim() === COOKIE + '=passed';
    });
  }

  function showIntroduction() {
    var previous = document.getElementById('progress-introduction');
    if (previous) previous.remove();
    var box = document.createElement('section');
    box.id = 'progress-introduction';
    box.className = 'article';
    box.setAttribute('aria-label', 'Continuous delivery pipeline progress');
    box.innerHTML =
      '<p>Given this website is open in your browser.</p>' +
      '<p>When <a href="#first-test" style="color:#d00000">this link is clicked by you</a>.</p>' +
      '<p>Then this browser saves the information that this system passed its first Acceptance Test in a cookie.</p>';
    box.querySelector('a').addEventListener('click', function (event) {
      event.preventDefault();
      document.cookie = COOKIE + '=passed; Path=/; SameSite=Lax' +
        (window.location.protocol === 'https:' ? '; Secure' : '');
      if (passed()) showPassed(box);
    });
    document.querySelector('main').appendChild(box);
  }

  function showPassed(box) {
    box.innerHTML = '<p style="color:#008000" role="status">Then this system passed its first Acceptance Test.</p>';
  }

  window.sawCookieSettings = showIntroduction;
  document.addEventListener('click', function (event) {
    if (event.target && event.target.closest && event.target.closest('.cookie-settings')) {
      event.preventDefault();
      showIntroduction();
    }
  });

  function initialize() {
    showIntroduction();
    if (passed()) showPassed(document.getElementById('progress-introduction'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize);
  else initialize();
})(window, document);
