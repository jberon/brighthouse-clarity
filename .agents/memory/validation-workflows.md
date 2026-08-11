---
name: Validation workflows vs configureWorkflow
description: Test workflows in this project are validation commands; manage them with setValidationCommand, not configureWorkflow.
---
The test-* workflows (test-evidence, typecheck, etc.) are validation commands.
**Why:** configureWorkflow can't update a validation workflow ("cannot be switched to a non-validation workflow"), and creating one via configureWorkflow makes a non-validation workflow that startValidationRun won't see.
**How to apply:** use setValidationCommand/startValidationRun for test suites. Also note the 10-workflow cap counts artifact services; consolidate test commands with `&&` when adding new suites.
