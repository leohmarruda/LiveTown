# PROMPT_VALIDATION_SCENARIOS

```
Input: [paste M5.1 validation questions + thresholds] + [paste spec §2.10 workflows]
       + [target user profile from §1.4] + [supported languages from §2.3a, if any]

Produce, per validation question:
1. One realistic task scenario a user of the target profile would plausibly
   attempt, phrased without product vocabulary or hand-holding language.
2. The observable completion criterion (binary or numeric, matching the threshold).
3. What to record: completion, time, stuck points, verbatim quotes.
4. One failure-mode variant of the scenario (wrong input, interrupted flow).

If the product is multilingual, add one first-visit scenario per tested language
that checks the autodetected language and the switcher.

Flag any validation question for which no observable scenario can be written —
that question is not testable and must be rewritten in M5.1.
```
