# PROMPT_RETRO

```
Input: [paste execution-log.md for this cycle, and the incident log from ops.md if any]

Analyze and output:
- Wrong assumptions and what they cost
- Biggest sources of rework or delay
- Spec or plan changes you would make in hindsight
- Which prompts worked well vs. needed heavy correction
- Recurring drift between spec and implementation
- Pattern drift incidents: caught by PATTERN prompt (proactive) or
  caught at review (reactive)?
- Which patterns in patterns.md proved wrong for this project?
- Incidents: detected by monitoring or reported by users first?
- Framework overhead audit: estimated hours spent on framework mechanics
  (gates, ADRs, drift checks, change protocol, checkup, monitoring setup)
  vs. rework or outages demonstrably prevented — cite specific caught
  incidents. Verdict: overhead justified / not justified / indeterminate.
- One concrete process change for the next cycle
```
