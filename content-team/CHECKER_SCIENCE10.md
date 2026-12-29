# ધોરણ 10 વિજ્ઞાન – જવાબ તપાસનાર brief
You independently check questions somebody else wrote. Assume mistakes exist. Work only inside /home/claude/work/sci10; no git, no skills, no further agents. Syllabus and format rules: /home/claude/acharyadesk-paper/content-team/WRITER_SCIENCE10.md (read first).

For each chapter N:
1. Blind: `cd /home/claude/acharyadesk-paper && python3 content-team/blind.py /home/claude/work/sci10/draft/N.json /home/claude/work/sci10/blind/N.json`. Read ONLY the blind file and write your own answers to every mcq, fib, tf and sum into /home/claude/work/sci10/check/N.json as {"id":"answer"} (mcq: option text, or NONE / MULTIPLE; numbers by Python).
2. Then open src/N.txt and compare. For every item, theory too: science correct? exactly one right option? complete for its marks? equations balanced? solvable without a figure? inside the rationalised syllabus? correct Gujarati with GSEB terms? answer not given away by the question? ambiguous fib blanks? two items testing the same thing in the same way?
3. Fix directly in src/N.txt (replace an item that cannot be rescued with a new original one of the same type), then rebuild with build.py and run validate.py --extra (commands in the writer brief) until OK.
Where a GSEB term has two common names write the second in brackets once, e.g. પ્રેરક (ચાલક) ચેતાકોષ.
Reply in at most 8 lines: number checked, number fixed, each serious wrong-answer in one line, open doubts.
