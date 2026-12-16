level: patch

- **Offline, every game opens in Candlelight from its first frame**, also on a phone with Wi-Fi on and no route (it says it is online): before, each game or page opened in its normal colours and turned Candlelight a second later. The page now remembers for two minutes that the last one saw the phone offline (`offline-seen`, `connection.js`), each page's first inline script reads it, and one good probe brings the normal palette back at once. `connection.test.mjs` and `offline-first-paint.test.mjs` keep it.
