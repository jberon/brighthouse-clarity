#!/bin/bash
set -e
pnpm install --frozen-lockfile
pnpm --filter db push
# Regenerate API clients + server validators from the OpenAPI spec, then
# rebuild composite libs. Task merges that touch lib/api-spec/openapi.yaml
# without re-running codegen otherwise leave generated outputs stale and
# break typecheck (this happened with MessageInput.simplify).
pnpm --filter @workspace/api-spec run codegen
