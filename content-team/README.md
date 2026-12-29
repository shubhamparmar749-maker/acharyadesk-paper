# AI content team
1. WRITER.md: one author agent per 2 chapters writes original questions to a draft file.
2. validate.py: automatic check (format, formulas, counts, duplicates).
3. blind.py + CHECKER.md: a different agent solves the questions without seeing the answers, compares, fixes and reports.
4. merge.py: spreads the right options over A-D, adds the questions to the pack and updates the manifest.
Done so far: Std 11 and 12 Physics (826 new questions each, 29-12-2026).
- Std 12 Physics ch 1 top-up: +105 questions, 7 weak old ones rewritten (pack 2.1.0). Use `validate.py ... --extra` for top-up sets.
