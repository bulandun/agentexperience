# AX paired retrieval tests

Apply these files at the root of bulandun/agentexperience based on 6835c455. Includes replacements for public/tests.js and api/agents.js. Add lib/trial.mjs and trial.test.mjs. Run node trial.test.mjs and node indexer.test.mjs. The tests use fixtures and consume no Gemini quota.

Use the existing Vercel deployment configuration with GEMINI_API_KEY and a supported GEMINI_MODEL. Limit provider spending and restrict access to trusted users. Each pair uses four requests, in addition to the initial three for index preparation and analysis.

Scan your public site, run Gemini, then open Validate. Choose a short, unambiguous fact in the original excerpts. Ask a question without including the answer. Copy the precise answer into Expected wording. Run both agents. Expand a pair to inspect the selected excerpts and citations. Download comparison to preserve results before changing the index. The tab retains the latest 20 pairs for the checked index. Revalidating edits resets the trial list.

Each agent sees a directory with 90-character previews and can select up to five records. Its second call sees only the selected passages. The server checks the quoted phrase and the answer key. A quote can still be out of context. Review each source. Time includes selection and answering. Token counts include both model calls, excluding index preparation.

Choose tasks before looking at the index, keep question wording fixed and repeat each task. Count losses and ties alongside wins. Compare token use and latency on successful pairs. This measures retrieval from snapshots only. It does not measure browser navigation or transactions.
