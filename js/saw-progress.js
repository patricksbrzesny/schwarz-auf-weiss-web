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
      '<p>This website tracks your success in continuous delivery pipeline application in a cookie if you click on <a href="#first-test" style="color:#d00000">I passed the first test</a>.</p>';
    box.querySelector('a').addEventListener('click', function (event) {
      event.preventDefault();
      document.cookie = COOKIE + '=passed; Path=/; SameSite=Lax' +
        (window.location.protocol === 'https:' ? '; Secure' : '');
      if (passed()) box.remove();
    });
    document.querySelector('main').appendChild(box);
  }

  window.sawCookieSettings = showIntroduction;
  document.addEventListener('click', function (event) {
    if (event.target && event.target.closest && event.target.closest('.cookie-settings')) {
      event.preventDefault();
      showIntroduction();
    }
  });

  function initialize() {
    if (!passed()) showIntroduction();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize);
  else initialize();
})(window, document);
