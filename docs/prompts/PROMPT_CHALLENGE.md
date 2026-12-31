# PROMPT_CHALLENGE

```
Stage: [IDEATION | SPEC | DESIGN | PHASE_CLOSE]
Input: [paste the artifact or decisions being evaluated, or give the file paths]

Produce:
1. The three strongest reasons this [idea / spec / design / implementation]
   will fail or be wrong.
2. The single assumption that, if false, causes the most damage.
3. A simpler version that achieves the same core goal with less scope.
4. One thing I am probably not seeing because I am too close to it.

For SPEC stage, add:
5. Which architectural decision in decisions.md is most likely to be
   regretted by the halfway point, and why?
6. Is the MVP truly minimal, or is it a full product in disguise?
7. Which failure in production would go unnoticed longest under the
   §2.14b plan?

For DESIGN stage, add:
5. Where did AI tool defaults drive design decisions instead of stated intent?
6. Which screen is the designer least confident about, and what would
   resolve that uncertainty?
7. Which screen is hardest to use with a keyboard only or a screen reader,
   or in the longest supported language?

For PHASE_CLOSE stage, add:
5. Is there any code in this phase that was optimized — cached, denormalized,
   memoized, or restructured for performance — without a profiling result or
   measured regression to justify it? Name it, or confirm there is none.
6. Does any abstraction, configuration flag, or extensibility hook in this
   phase exist for a requirement that is not yet real? If so, name it and
   evaluate whether it should be removed.
7. Does any figure in code comments, docs, or UI copy lack a traced measurement
   or source? Name it, or confirm there is none.
8. Does any failure path added in this phase fail silently (no user message,
   no error-tracker event)? Name it, or confirm there is none.
```
