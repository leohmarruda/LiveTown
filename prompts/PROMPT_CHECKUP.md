# PROMPT_CHECKUP

```
Input: [automated reports: accessibility scan, Lighthouse, dependency audit,
        lint/type check, missing-key check — or their file paths]
       + [list of key pages/screens and spec §2.10 workflows]
       + [spec §2.3a language decisions, §2.14 privacy decisions]

Produce, per area in §3.4a (accessibility, performance, security, code quality,
privacy & legal, internationalization, SEO & sharing, resilience, docs):
1. Findings from the reports, each with: evidence (report, rule id, page or
   file), severity (Blocker / Major / Minor), and a proposed fix.
2. What the reports cannot detect for this product — a concrete manual
   checklist (e.g. which workflows to walk with keyboard only, which screen
   to test with a screen reader, which language has the longest strings).
3. Areas not applicable to this product, with a one-line reason.

Rules: report only figures that appear in the reports (Input Integrity Rule).
Do not declare the product accessible or compliant — state what was checked
and what remains for the manual pass.
```
