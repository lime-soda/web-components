---
'@lime-soda/grid': minor
---

Fix cell editors, which ignored the keyboard: every key typed into one was
cancelled before it arrived. The character that opens an editor is also kept
now, and a value that ticks during an edit no longer replaces what is being
typed.

Number and date columns are edited with native number and date inputs. Text that
is not a number or a date is never saved, where a number used to keep whatever
had parsed so far, and either can be emptied. A date column keeps the kind of
value it holds, where editing used to turn it into text. `cellEditor` still
overrides the editor for a column.

A day written as `2026-03-05` is read as that day everywhere. It used to show as
the day before west of Greenwich.

Custom editors have a `rejectValue` callback, for when what they hold is not a
value.
