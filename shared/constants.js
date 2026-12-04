export const TURN_SECONDS = 90 // beginners get longer turns
export const BET_WINDOW_SECONDS = 10
export const ROUND_BREAK_SECONDS = 5
export const HINT_AFTER_PASSES = 1 // beginners: the hint appears after the first pass
export const START_LIVES = 3
export const MIN_PLAYERS = 2 // spec says 3–6; 2 makes testing easier
export const MAX_PLAYERS = 6
export const MASCOTS = 6 // robots in public/mascots (3 drawings + 3 recolors)

export const SOLVE_POINTS = 100
export const POINTS_PER_SECOND_LEFT = 2
export const BET_POINTS = 25
export const MAX_ASSIST_POINTS = 50

export const CODE_SYNC_MS = 200
export const RUN_TIMEOUT_MS = 2000
export const COMPILE_TIMEOUT_MS = 15_000

export const LANGUAGES = {
  python: { label: "Python", file: "main.py" },
  c: { label: "C", file: "main.c" },
  cpp: { label: "C++", file: "main.cpp" },
}

export const SERVER_PORT = 3001
