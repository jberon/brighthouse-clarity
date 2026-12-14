#!/usr/bin/env node
/**
 * Run the Clarity assistant evaluation and write the report next to this file.
 *
 *   node evals/assistant/run.mjs [base-url]
 *
 * Defaults to the live demo. Needs Node 18 or later and nothing else.
 * Exits with status 1 if any question fails.
 */
import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeClient, runEval, summarize, toMarkdown } from "./eval.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const baseUrl = (process.argv[2] ?? process.env.CLARITY_URL ?? "https://brighthouse-demo.replit.app").replace(
  /\/+$/,
  "",
);

console.log(`Evaluating the Clarity assistant at ${baseUrl}\n`);
const run = await runEval({
  client: makeClient(baseUrl),
  baseUrl,
  onProgress: (done, total, result) =>
    console.log(
      `[${String(done).padStart(2)}/${total}] ${result.error ? `error: ${result.error}` : "replied"}  ${result.question}`,
    ),
});

const summary = summarize(run);
await writeFile(join(here, "results.json"), `${JSON.stringify(run, null, 2)}\n`);
await writeFile(join(here, "README.md"), toMarkdown(run));

console.log(`\n${summary.passed} of ${summary.total} passed. Report: evals/assistant/README.md`);
for (const result of run.results.filter((r) => !r.pass)) console.log(`  failed: ${result.question}`);
process.exitCode = summary.passed === summary.total ? 0 : 1;
