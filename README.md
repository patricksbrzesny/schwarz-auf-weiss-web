# Schwarz auf Weiss

Static site for [www.schwarz-auf-weiss.net](https://www.schwarz-auf-weiss.net), published with GitHub Pages.

- Home: `index.html`
- Sprint 0 Goal: `sprint-zero.html`
- System architecture, working model and development cycle: `architecture.html`
- Book introduction: `continuous-delivery-pipelines.html`

## Book referral prototype

The book page currently uses an ordinary Amazon.de product link without an
Associates tracking ID. It does not earn referral commission. Before activating
commission tracking, replace it with Patrick's approved Amazon Associates link,
label the paid link clearly, and add the disclosure required by that programme.

## After every upgrade

After every published upgrade, include a clickable test link in the final chat
reply. Link directly to the changed page and include the homepage when the
change affects the acceptance-test flow:

- Test the application: https://www.schwarz-auf-weiss.net/index.html
- Test the architecture page: https://www.schwarz-auf-weiss.net/architecture.html
- Check the published version: https://www.schwarz-auf-weiss.net/versions.html

Verify the live deployment before describing an upgrade as published. If it is
still deploying or blocked, state that clearly alongside the test link.

## Automatic versions

Edit the HTML or CSS directly on GitHub and commit to `main`. The publish
workflow checks the tests, generates the version history, and publishes the site.
Use a descriptive commit title: it becomes the description on the Versions page.
There is no need to change the homepage version label or add a history entry.

Versions 1–34 keep their handwritten descriptions. Starting with Version 35,
each commit on the main branch's first-parent history gets one version, including
direct GitHub edits. A merge gets one version. A failed build stays unpublished
until a later successful build includes it. Re-running a build does not create
another version. Keep main's history intact to keep numbers stable.

The generated homepage number and history live in the deployment artifact,
not in automated commits to the source files. This avoids extra bot commits.
The source HTML remains editable. The existing domain and legal pages are retained.

Local checks: `node --test tests/*.cjs`

Local build: `node scripts/build.cjs` (writes `_site/`)
