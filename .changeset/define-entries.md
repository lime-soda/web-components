---
'@lime-soda/button': minor
'@lime-soda/input': minor
'@lime-soda/icon': minor
'@lime-soda/icon-button': minor
'@lime-soda/checkbox': minor
---

**Breaking:** importing the package no longer registers its element. Import `/define` for that:

```diff
-import '@lime-soda/button';
+import '@lime-soda/button/define';
```

The main entry has the class, and a function such as `defineButton()` to register it when you
choose. A name that is already registered is left as it is, so two copies of a package on one
page no longer throw.
