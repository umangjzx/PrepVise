// Single source of truth for domain/difficulty values, mirroring the backend
// enums in server/models/Question.js. Import from here instead of redeclaring
// these lists per-page so they can't drift out of sync with each other.
export const DOMAINS = ["DSA", "Web Development", "HR", "Aptitude", "Computer Science"];
export const DIFFICULTIES = ["easy", "medium", "hard"];
