---
'@lime-soda/grid': minor
'@lime-soda/tokens': minor
---

Keep the headings when there are no rows to show, with a message under them.

It says "No rows to show" when `rowData` is empty or a filter matches nothing. Put your own in
the `empty` slot. It has the `--grid-empty-text` and `--grid-empty-padding` tokens and an
`empty` part. `api.getLayout()` now has one instance, with no rows, where it had none.
