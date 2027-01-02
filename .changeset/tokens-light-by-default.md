---
'@lime-soda/tokens': patch
---

- The theme has its colours in an application built with Vite that does not set `color-scheme`.
  Before, every colour that differs between light and dark was missing from a production build.
  The stylesheet now sets `color-scheme: light` on `:root`, which any rule of yours replaces.
- Installing the tokens no longer installs Style Dictionary, which only builds them.
