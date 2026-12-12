# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-12-12: Building the ten-question sales dashboard

- **Asked:** "Answer each question on your site in its own section, labeled Q1 to Q10." The request specified the full-dataset rules and rankings for Q1–Q6, plus visitor-controlled, data-computed answers for Q7–Q10.
- **Agent produced:** Replaced the placeholder with a responsive dashboard that loads the CSV, computes all ten answers, renders labeled bar, slope, line, and histogram charts, and provides city/campus tables. Added the data definitions and live-site details to the README.
- **Checked or changed:** Verified in a browser that all 35,442 rows load, all ten sections render, Q7–Q10 recalculate when their controls change, and Q1–Q6 remain independent of those controls. Caught and corrected an initial chart-renderer assumption that values could not be negative; Q4 now plots decreases on the negative side of zero. JavaScript syntax and `git diff --check` pass.
