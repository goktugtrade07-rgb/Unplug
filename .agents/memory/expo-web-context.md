---
name: Expo web context identity
description: A shared React context identity issue observed with Expo Router web lazy route bundles.
---

When a provider lives in the root layout and consumers live in lazy-loaded Expo Router routes, the web preview can report that a consumer is outside its provider even when the JSX nesting is correct. In this project, making the context a `globalThis` singleton resolved the mismatch after a clean workflow restart.

**Why:** the first web preview rendered blank while route consumers and the root provider appeared to resolve the context separately.

**How to apply:** if this provider/consumer error occurs across Expo web route bundles, check context identity across bundles before changing provider nesting.
