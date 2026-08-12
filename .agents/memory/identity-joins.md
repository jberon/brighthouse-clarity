---
name: Identity keys for display joins
description: Joining UI data by text equality silently associates the wrong records; always join on a stored id.
---

**Rule:** When enriching one list with fields from another (e.g. attaching a stored note to a question shown on a dashboard), join on a stored identity key — never on text equality of user content.

**Why:** The advisor dashboard matched handoff notes to questions by verbatim question text. Two identically worded questions would each show the *newest* handoff's note — an advisor could read the wrong client instruction. The exact key already existed (the handoff's sourceMessageId pointing at the assistant reply it was created from).

**How to apply:** Before writing a `find(x => x.text === y.text)` join, check whether the producing flow stores an id linking the records (it usually does). If no key exists, add one at write time rather than fuzzy-matching at read time. Add a regression case with two identical texts and distinct payloads.
