---
name: pg DO-block parameter binding
description: node-postgres cannot bind parameters inside DO $$ ... $$ blocks; inline server constants with sql.raw instead.
---

# pg can't bind params inside DO $$ blocks

Drizzle/node-postgres template interpolation (`${value}`) becomes a bound
parameter (`$1`). PostgreSQL does not support bind parameters inside a
`DO $$ ... $$` anonymous code block — the statement fails at runtime.

**Why:** `DO` bodies are opaque strings to the protocol; there is no
parameter substitution inside them.

**How to apply:** when a `DO $$` block (or any dynamically-executed SQL
string) needs a server-side constant, inline it with `sql.raw(String(n))`
— never template-interpolate. Only do this for trusted constants, never
user input. If the value is user-supplied, restructure the query so binding
happens outside the DO block.
