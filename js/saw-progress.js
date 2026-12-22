/** Cookie behavior for the test written in index.html. */
(function (window, document) {
  var cookieName = 'saw_first_test';
  var test = document.getElementById('progress-introduction');
  var action = test.querySelector('.test-action');
  var result = test.querySelector('[role="status"]');
  var recovery = document.getElementById('recovery');
  var reset = recovery.querySelector('.reset-action');

  function passed() {
    return document.cookie.split(';').some(function (part) {
      return part.trim() === cookieName + '=passed';
    });
  }

  function showResult() {
    test.classList.toggle('passed', passed());
    result.textContent = passed() ? 'Passed' : '';
    recovery.hidden = !passed();
  }

  action.addEventListener('click', function (event) {
    event.preventDefault();
    document.cookie = cookieName + '=passed; Path=/; SameSite=Lax' +
      (window.location.protocol === 'https:' ? '; Secure' : '');
    showResult();
  });

  reset.addEventListener('click', function (event) {
    event.preventDefault();
    if (!passed()) return;
    document.cookie = cookieName + '=; Max-Age=0; Path=/; SameSite=Lax' +
      (window.location.protocol === 'https:' ? '; Secure' : '');
    showResult();
  });

  function showIntroduction() {
    showResult();
  }

  window.sawCookieSettings = showIntroduction;
  document.querySelector('.cookie-settings').addEventListener('click', showIntroduction);
  showResult();
})(window, document);
