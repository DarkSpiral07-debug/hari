# 🧩 8-Puzzle Solver

A beautiful, fully-featured 8-puzzle sliding tile solver with multiple AI algorithms, interactive playback, and mobile-responsive design.

## ✨ Features

- **Interactive boards** — Click tiles to manually arrange Initial and Goal states
- **4 solving algorithms**:
  - **BFS** (Breadth-First Search) — Optimal, shortest path
  - **DFS** (Depth-First Search) — Fast but non-optimal
  - **A★** (A-Star) — Optimal + efficient via Manhattan Distance heuristic
  - **Greedy Best-First** — Very fast, heuristic-only
- **Step-by-step playback** — Navigate through each move, auto-play mode
- **Statistics** — Moves, nodes explored, time taken
- **Export** — Download the solution as a `.txt` file
- **Shuffle** — Randomize the initial state
- **Mobile + PC** responsive

## 🚀 Deploy

### Vercel (Recommended)
1. Push to GitHub
2. Go to [vercel.com](https://vercel.com) → Import Git Repository
3. Select this repo → Deploy (zero config needed)

### GitHub Pages
1. Push to GitHub
2. Go to Settings → Pages → Source: `main` branch → `/root`
3. Site live at `https://yourusername.github.io/8-puzzle`

### Local
```bash
# Just open index.html in your browser, or:
npx serve .
```

## 📁 File Structure

```
8-puzzle/
├── index.html    # App shell + markup
├── style.css     # Theming, layout, animations
├── puzzle.js     # All game logic + algorithms
├── vercel.json   # Vercel deployment config
└── README.md
```

## 🧠 Algorithms

| Algorithm | Optimal? | Speed | Memory |
|-----------|----------|-------|--------|
| BFS | ✅ Yes | Medium | High |
| DFS | ❌ No | Fast | Low |
| A★ | ✅ Yes | Fast | Medium |
| Greedy | ❌ No | Fastest | Low |

## 📐 The Problem

The 8-puzzle is a 3×3 grid with tiles numbered 1–8 and one blank space. Tiles adjacent to the blank can slide into it. The goal is to transform an initial arrangement into a desired goal state.

---

Built with vanilla HTML, CSS, and JavaScript — no dependencies required.
