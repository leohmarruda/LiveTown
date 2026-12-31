# PROMPT_POSTMORTEM

```
Input: [incident entry from ops.md] + [alert, error-tracker and log excerpts]
       + [deploys and changes in the 48h before the incident]

Output (blameless; facts from the inputs only — mark anything inferred):
1. Timeline: start, detection, mitigation, resolution (with sources).
2. User impact: who and what was affected, from data; "unknown" where
   the data does not say.
3. Root cause and contributing factors.
4. Detection: did monitoring catch it, or a user? Why that long?
5. Action items, each tagged prevent / detect / mitigate, as tasks with
   an owner. Prefer one strong item over many weak ones.
6. Does any action item invalidate tasks, design or decisions? If yes,
   state the §3.3b class to propose.
```
