# Prompts

| File | Use it |
|---|---|
| `PROMPT_CONTEXT_livetown.md` | At the start of any work on the code |
| `PROMPT_CHALLENGE.md` | Before leaving a stage |
| `PROMPT_CHANGE_IMPACT.md` | When a change comes up in the middle of a phase |
| `PROMPT_CHECKUP.md` | Before showing it to strangers |
| `PROMPT_RETRO.md` | At a review |
| `PROMPT_POSTMORTEM.md` | After a fault that players met |
| `PROMPT_VALIDATION_SCENARIOS.md`, `PROMPT_VALIDATION_SYNTHESIS.md` | For tests with people |

All except the first are the templates of the framework v1.10, Appendix B. The patterns and drift prompts are in its §3.3.

The prompts the town itself sends to Claude are in `app/ai.js`: `AI.world`, `AI.law`, `AI.invent`, `AI.think` and `AI.tell`.
