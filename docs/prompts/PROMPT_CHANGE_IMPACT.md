# PROMPT_CHANGE_IMPACT

```
Input: [describe the change] + [paste affected spec/decisions/patterns sections]
       + [paste current dev-plan.md task list for the active phase]

Output:
- List of tasks invalidated (deliverable, acceptance criterion, or ordering
  must change), with a one-line reason per task
- Classification per §3.3b thresholds: Minor / Moderate / Major / External
  (state the task-invalidation count and which threshold condition applied)
- Artifacts requiring update, in the fixed order from §3.3b
- Recommendation: in-place update or loop-back (with re-entry point per M4.4)
- If External: reclassified severity after impact assessment
```
