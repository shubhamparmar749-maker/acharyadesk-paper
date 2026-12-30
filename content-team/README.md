# AI content team
1. WRITER.md: one author agent per 2 chapters writes original questions to a draft file.
2. validate.py: automatic check (format, formulas, counts, duplicates).
3. blind.py + CHECKER.md: a different agent solves the questions without seeing the answers, compares, fixes and reports.
4. merge.py: spreads the right options over A-D, adds the questions to the pack and updates the manifest.
Done so far: Std 11 and 12 Physics (826 new questions each, 29-12-2026).
- Std 12 Physics ch 1 top-up: +105 questions, 7 weak old ones rewritten (pack 2.1.0). Use `validate.py ... --extra` for top-up sets.
- Std 10 Science (rationalised, 13 chapters): new pack std10_science, 1203 new questions + 41 moved from std9_10, every key solved blind by a second agent (29-12-2026). Compact source format: build.py + WRITER_SCIENCE10.md.
- Std 12 Physics ch 1 second top-up: +86 questions for topics found in the teacher's own Drive material that the pack lacked, own wording and numbers (pack 2.2.0).
- Figures: figures.py draws q.fig (question, setup only) and q.figA (answer, forces/fields) as SVG for Std 12 Physics ch 1. Run it after merge.py (pack 2.3.0).
- MCQ bank: every MCQ needs exam (board/gujcet/jee/neet) and level (easy/medium/hard). tag_mcq.py fills the missing ones; CI refuses untagged MCQs.

## રકમ બદલતાં આપોઆપ ગણતરી (`public/calc.js`)

એપમાં પ્રશ્ન સુધારતી વખતે રકમ બદલીએ તો `calc.js` લખેલા ઉકેલને વાંચીને જવાબ, વિકલ્પ, સમજૂતી અને આકૃતિની રકમ ફરી ગણે છે. તે ત્યારે જ ચાલે જ્યારે ઉકેલની દરેક સંખ્યા પ્રશ્નની રકમ કે સૂત્ર સાથે જોડી શકાય, નહીં તો જવાબ જાતે લખવાનું કહે છે. નવા દાખલા લખતી વખતે:

- `સૂત્ર = રકમ મૂકેલી ગણતરી = જવાબ` આખી સાંકળ લખવી, વચ્ચેનું પગલું મોઢે ગણીને છોડવું નહીં.
- `આપેલ માહિતી` માં `m = 2 kg` જેવું નામ સાથે લખવું અને સૂત્રમાં એ જ નામ વાપરવું.
