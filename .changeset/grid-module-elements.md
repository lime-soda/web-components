---
'@lime-soda/grid': minor
---

A module registers the elements it draws when a grid first uses it, and no longer when it is
imported. An application that registers its own `ls-checkbox`, `ls-input` or `ls-icon` before
then keeps it. One that used those elements itself without importing them now has to, from
`@lime-soda/icon/define` and the like.
