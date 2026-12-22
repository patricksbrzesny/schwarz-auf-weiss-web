/** Cookie behavior for the test written in index.html. */
(function (window, document) {
  var cookieName = 'saw_first_test';
  var test = document.getElementById('progress-introduction');
  var action = test.querySelector('.test-action');
  var result = test.querySelector('[role="status"]');

  function passed() {
    return document.cookie.split(';').some(function (part) {
      return part.trim() === cookieName + '=passed';
    });
  }

  function showResult() {
    test.classList.toggle('passed', passed());
    result.textContent = passed() ? 'Passed' : '';
  }

  action.addEventListener('click', function (event) {
    event.preventDefault();
    document.cookie = cookieName + '=passed; Path=/; SameSite=Lax' +
      (window.location.protocol === 'https:' ? '; Secure' : '');
    showResult();
  });

  function showIntroduction() {
    result.textContent = '';
    test.classList.remove('passed');
  }

  window.sawCookieSettings = showIntroduction;
  document.querySelector('.cookie-settings').addEventListener('click', showIntroduction);
  showResult();
})(window, document);
