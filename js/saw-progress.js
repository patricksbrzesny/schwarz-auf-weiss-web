/** First-test progress, saved only when the visitor follows the red link. */
(function (window, document) {
  var COOKIE = 'saw_first_test';
  var GHERKIN = `Feature: First Acceptance Test
  Scenario: Save a passed test in this browser
    Given this website is open in my browser
    When I click the first test link
    Then a browser cookie records that the first test passed
    And the test is shown as passed`;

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
      '<pre style="text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65">' +
      GHERKIN.replace('I click the first test link', '<a href="#first-test" style="color:#d00000">I click the first test link</a>') +
      '</pre><p role="status" aria-live="polite"></p>';
    box.querySelector('a').addEventListener('click', function (event) {
      event.preventDefault();
      document.cookie = COOKIE + '=passed; Path=/; SameSite=Lax' +
        (window.location.protocol === 'https:' ? '; Secure' : '');
      if (passed()) showPassed(box);
    });
    document.querySelector('main').appendChild(box);
  }

  function showPassed(box) {
    var status = box.querySelector('[role="status"]');
    status.style.color = '#008000';
    status.textContent = 'Passed';
    box.querySelector('a').style.color = '#008000';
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
