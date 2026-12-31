level: patch

- **Every page says what code it may run** (#2516, W6): a Content Security Policy, written when the site is published, makes the browser refuse
  any script that did not come with the page. GitHub's browser tests run under it.
