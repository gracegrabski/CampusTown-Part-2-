# College-town home sales

An interactive, data-driven site answering ten questions about 35,442 completed home sales in 18 college towns and 11 campus areas. The site uses plain HTML, CSS, and JavaScript and calculates its answers and charts in the browser from the published CSV. Bar, slope, line, and histogram charts present the results; controls recalculate Q7–Q10 while Q1–Q6 remain fixed to the full dataset.

## Live site

https://gracegrabski.github.io/CampusTown-Part-2-/

## Data notes

The site reads `data/college_town_home_sales.csv` without changing the source dataset. The footer cites the dataset and notes that its values are reported by the collection source, not verified against county records. Repeated addresses remain separate sales.

Each question states its inclusion rule. In brief: Q1 medians use sale prices of at least $1,000; Q2 means and medians use all rows and no price rule; Q3 compares all rows with prices from $10,000 through $5,000,000 inclusive; Q4 annual campus-area medians use sale prices of at least $1,000 and sale dates in 2024 or 2025; Q5 days on market is the median of contract date minus list date where both exist; Q6 uses tax and price sums from valid-price rows whose tax is greater than zero and less than 10% of sale price. Q7, Q8, and Q10 enforce the $10,000–$5,000,000 sale-price scope, including the endpoints; Q8 also uses the entered range inclusively. Q9 counts every row with a sale date and has no price filter. See `docs/data_description_sheet.md` for source limitations and field descriptions.

## Tools

Plain HTML, CSS, and JavaScript; no build step or external chart library. GitHub Pages publishes the repository files as committed.

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
