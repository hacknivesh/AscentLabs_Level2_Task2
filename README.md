# DEVCARD — Live GitHub Developer Telemetry Dashboard (Level 2 - Task 2)

**Live Demo:** https://ascentlabsl2t2.netlify.app/
## Overview
**DEVCARD** is a live developer analytics dashboard powered by the public GitHub REST API, built for the **Ascent Labs Web Development & Designing Internship**. Typing any GitHub username fetches their profile and public repositories asynchronously, rendering a 3D mouse-reactive holographic developer ID card, an animated SVG programming language distribution chart, and a sortable/filterable repository showcase.

## Tech Stack
- **HTML5 & CSS3:** Cyber-grid space telemetry UI, 3D CSS perspective tilt with specular glare (`mousemove`), animated SVG donut rings, skeleton shimmer loaders, and responsive grid layout
- **Vanilla JavaScript (`async/await` + Fetch API):** Concurrent API requests via `Promise.all()`, graceful HTTP `404` & `403` rate-limit error states, language aggregation engine, dynamic repository sorting/filtering, and `localStorage` search history

## Key Features Implemented
- **Concurrent GitHub REST API Fetching:** Fetches profile details (`/users/{username}`) and up to 100 public repositories (`/users/{username}/repos`) in parallel using `async/await` and `Promise.all()`
- **3D Holographic Developer Card:** Displays avatar with animated orbit ring, bio, company/location/website links, and follower/following/repo counters
- **Level-Up Language Breakdown Chart:** Aggregates primary languages across public repositories and renders an animated multi-segment SVG donut chart alongside color-coded percentage bars
- **Graceful Loading & Error Handling:** Shimmer skeleton cards while fetching and dedicated error states for non-existent usernames (`404`) or rate limits (`403`)
- **Interactive Repository Explorer:** Filter repositories by programming language and sort by stars, recent updates, or forks

## Reflection
- **What I built:** A live GitHub developer telemetry dashboard featuring parallel `async/await` API calls, a 3D holographic profile card, skeleton loading states, graceful error handling, and an SVG language distribution chart.
- **What broke:** Rapidly clicking multiple quick-scan chips or typing an invalid username initially left stale repository filters from the previous developer and threw uncaught JSON errors on 404 responses; resolved by checking `userRes.ok` explicitly with custom 404/403 error handlers and resetting the language filter dropdown on every new scan.
- **What I would do differently:** Add a GitHub commit activity sparkline and a side-by-side "Compare Two Developers" mode.
