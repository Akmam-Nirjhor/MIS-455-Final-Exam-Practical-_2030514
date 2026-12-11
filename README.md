# Meal Finder

MIS 455 Final Exam (Practical) - 2030514

A responsive web page that searches [TheMealDB](https://www.themealdb.com) for meals.

API used: `https://www.themealdb.com/api/json/v1/1/search.php?s=typedtext`

## Features

- Search for any meal by typing a word or words
- Choose **how many results** to display; only that many meals are rendered
- **SHOW ALL** button reveals the rest of the meals returned by the API
- A new search erases the previous results and starts again from the top
- Each meal shows its id, name, image, category / area and cooking instructions
- "View full recipe" modal with ingredients, full instructions and a YouTube link
- Header and footer, loading skeletons, empty / error states, input validation
- Custom animated cursor (ring, trail, click sparks), animated floating-food hero background,
  3D tilt cards, loading / empty / error state animations, scroll progress bar and button ripples
- Offer bar with live countdown, promo banner with copyable coupon code, and a footer with offer perks and a newsletter form (demo content, nothing is sent anywhere)
- Built with **Tailwind CSS** (CDN) plus a little custom CSS for animations

## Run

No build step. Open `index.html` in a browser (internet connection required).

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and Tailwind classes |
| `style.css` | Custom animations (gradient text, blobs, shimmer, modal) |
| `script.js` | API call, rendering, result limit, SHOW ALL, modal |
