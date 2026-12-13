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

## 2026-12-13: Adding data-quality and coding-agent insights

- **Asked:**
  ```text
  Add a new section titled "Insights" to our site (between Part 1 and Part 3, or right after Part 1). Keep the exact styling, typography, and light/dark mode support of the existing site, and add an entry to AGENT_LOG.md.

  Include both answers below (150–300 words each):

  1. P1 (Data quality): Pick one data-quality problem from "Five things that will bite you" in docs/data_description_sheet.md. Explain how our site handled it and compute the exact effect on our dataset's numbers (showing the median, mean, or ranking before and after applying the rule, matching the numbers on our site). Include at least one chart or table in this section.

  2. P2 (Working with a coding agent): Discuss how using GitHub Copilot Agent to build this site and run the analysis compared to doing it myself with pandas or SQL in a Jupyter notebook, and which method I prefer. Use these specific details from my experience:
  - [e.g., Building the interactive charts and filters in HTML/JS went much faster than coding them from scratch]
  - [e.g., A mistake I had to catch/fix was: ...]
  - [e.g., Something that would have been harder in a notebook was building the live interactive UI / map]
  ```
- **Agent produced:** Added an Insights card after Q1 with a 177-word data-quality answer, a 186-word coding-agent answer, and two tables showing dataset-wide price statistics and the Q3 city mean/rank changes. Added light/dark theme colors while preserving the page’s existing typography and card styles. The P2 comparison reflects the user's preference for combining Copilot Agent for the site with pandas/SQL for analysis.
- **Checked or changed:** Read the data description sheet before analyzing. Computed the price-rule effects from the CSV and verified the city means and ranks against the live Q3 table in the browser; confirmed the page loads all 35,442 rows and displays Insights after Q1. Checked the inline JavaScript syntax, response word counts, and `git diff --check`.
