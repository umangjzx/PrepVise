const { buildMCQ, companyTagsFor, replicateAcrossCompanies, COMPANIES } = require("./utils");

const TERMS = [
  { term: "useEffect", tech: "React", answer: "Runs side effects (data fetching, subscriptions, DOM mutations) after render", distractors: ["Manages local component styling", "Only runs during server-side rendering", "Replaces the need for a virtual DOM"], difficulty: "easy" },
  { term: "useMemo", tech: "React", answer: "Memoizes an expensive computed value between renders", distractors: ["Memoizes a function reference only", "Forces a component to re-render", "Manages global state"], difficulty: "medium" },
  { term: "useCallback", tech: "React", answer: "Memoizes a function reference between renders to avoid unnecessary re-renders of children", distractors: ["Memoizes a computed value", "Schedules a callback after paint", "Debounces event handlers automatically"], difficulty: "medium" },
  { term: "useRef", tech: "React", answer: "Holds a mutable value that persists across renders without causing re-renders when changed", distractors: ["Triggers a re-render on every change", "Only used for DOM refs, never values", "Replaces useState entirely"], difficulty: "easy" },
  { term: "Virtual DOM", tech: "React", answer: "An in-memory representation of the UI used to diff and batch real DOM updates efficiently", distractors: ["A browser API for direct DOM manipulation", "A caching layer for API responses", "A CSS rendering engine"], difficulty: "easy" },
  { term: "key prop", tech: "React lists", answer: "Helps React identify which list items changed, were added, or removed for efficient reconciliation", distractors: ["Sets the CSS z-index of an element", "Encrypts component props", "Controls component load order"], difficulty: "easy" },
  { term: "Context API", tech: "React", answer: "Shares state across a component tree without manually passing props at every level (prop drilling)", distractors: ["Replaces all need for local state", "Only works with class components", "A routing mechanism"], difficulty: "medium" },
  { term: "Higher-Order Component", tech: "React", answer: "A function that takes a component and returns a new component with added behavior/props", distractors: ["A component rendered at the top of the DOM tree", "A component with higher CSS specificity", "A deprecated React 15 feature only"], difficulty: "medium" },
  { term: "Suspense", tech: "React", answer: "Lets components 'wait' for something (like lazy-loaded code or data) before rendering, showing a fallback", distractors: ["Pauses all JavaScript execution", "A testing utility for async code", "Replaces error boundaries"], difficulty: "hard" },
  { term: "Reconciliation", tech: "React", answer: "The algorithm React uses to diff the virtual DOM tree and apply minimal real DOM updates", distractors: ["The process of bundling JS modules", "A state management pattern", "Server-side hydration"], difficulty: "hard" },
  { term: "Closures", tech: "JavaScript", answer: "A function that retains access to its lexical scope's variables even after the outer function has returned", distractors: ["A way to close browser tabs from JS", "A type of loop construct", "A memory leak prevention API"], difficulty: "medium" },
  { term: "Hoisting", tech: "JavaScript", answer: "Variable and function declarations are moved to the top of their scope during compilation", distractors: ["Automatically minifies code before execution", "A CSS positioning technique", "A way to lazy-load scripts"], difficulty: "medium" },
  { term: "Event Loop", tech: "JavaScript", answer: "The mechanism that handles execution of the call stack, callback queue, and microtask queue to enable async, non-blocking behavior", distractors: ["A loop construct for iterating DOM events", "A browser rendering pipeline stage", "A polyfill for async/await"], difficulty: "hard" },
  { term: "Promises", tech: "JavaScript", answer: "Objects representing the eventual completion (or failure) of an asynchronous operation", distractors: ["Synchronous callback wrappers", "A way to declare constants", "A browser storage API"], difficulty: "easy" },
  { term: "async/await", tech: "JavaScript", answer: "Syntactic sugar over Promises that lets asynchronous code be written in a synchronous-looking style", distractors: ["A way to make code run in parallel threads", "Only usable inside React components", "A deprecated ES5 feature"], difficulty: "easy" },
  { term: "Prototypal inheritance", tech: "JavaScript", answer: "Objects inherit properties/methods directly from other objects via the prototype chain", distractors: ["A class-only inheritance model like Java", "A CSS inheritance mechanism", "A module bundling strategy"], difficulty: "medium" },
  { term: "Debounce", tech: "JavaScript", answer: "Delays invoking a function until after a period of inactivity, useful for search-as-you-type inputs", distractors: ["Limits a function to run at most once per fixed interval", "Caches API responses", "Batches multiple network requests into one"], difficulty: "medium" },
  { term: "Throttle", tech: "JavaScript", answer: "Ensures a function runs at most once in a specified time interval, regardless of how often it's triggered", distractors: ["Delays execution until inactivity ends", "Cancels duplicate API calls only", "A garbage collection strategy"], difficulty: "medium" },
  { term: "Currying", tech: "JavaScript", answer: "Transforming a function with multiple arguments into a sequence of functions each taking a single argument", distractors: ["Compressing function bytecode", "A caching technique for pure functions", "A way to bind 'this' permanently"], difficulty: "hard" },
  { term: "Event delegation", tech: "JavaScript", answer: "Attaching a single event listener to a parent element to handle events from its children via bubbling", distractors: ["Removing all event listeners at once", "A security feature blocking untrusted events", "A React-only pattern"], difficulty: "medium" },
  { term: "Flexbox", tech: "CSS", answer: "A one-dimensional layout model for distributing space along a row or column", distractors: ["A two-dimensional grid layout system", "A CSS preprocessor", "An animation timing function"], difficulty: "easy" },
  { term: "CSS Grid", tech: "CSS", answer: "A two-dimensional layout system for arranging content in rows and columns simultaneously", distractors: ["A one-dimensional layout model", "A JavaScript charting library", "A browser dev tool panel"], difficulty: "easy" },
  { term: "Specificity", tech: "CSS", answer: "The algorithm browsers use to determine which CSS rule applies when multiple rules match the same element", distractors: ["The order scripts are loaded in", "A way to minify stylesheets", "A CSS unit of measurement"], difficulty: "medium" },
  { term: "box-sizing: border-box", tech: "CSS", answer: "Makes an element's declared width/height include padding and border, not just content", distractors: ["Removes all box shadows", "Forces elements into a flex container", "Disables margin collapsing"], difficulty: "easy" },
  { term: "Media queries", tech: "CSS", answer: "Apply CSS rules conditionally based on device characteristics like viewport width, enabling responsive design", distractors: ["Query the DOM for elements by class", "A way to lazy-load images", "A JavaScript API for fetching data"], difficulty: "easy" },
  { term: "BEM naming convention", tech: "CSS", answer: "A methodology (Block__Element--Modifier) for writing maintainable, scoped-feeling class names", distractors: ["A CSS-in-JS library", "A browser compatibility layer", "A way to bundle stylesheets"], difficulty: "medium" },
  { term: "Semantic HTML", tech: "HTML", answer: "Using tags that convey meaning about content structure (e.g. <article>, <nav>) rather than only <div>/<span>", distractors: ["HTML that includes inline JavaScript", "A deprecated HTML4 feature", "HTML optimized only for search engines"], difficulty: "easy" },
  { term: "ARIA attributes", tech: "HTML accessibility", answer: "Attributes that improve accessibility for assistive technologies like screen readers", distractors: ["Attributes that improve SEO ranking only", "A CSS animation library", "Attributes used only in SVG"], difficulty: "medium" },
  { term: "REST", tech: "HTTP APIs", answer: "An architectural style using stateless requests over HTTP with resources identified by URLs and standard verbs", distractors: ["A binary RPC protocol", "A real-time bidirectional protocol", "A database query language"], difficulty: "easy" },
  { term: "Idempotency", tech: "HTTP", answer: "A property where making the same request multiple times produces the same result as making it once (e.g. PUT, DELETE)", distractors: ["A property meaning a request can never fail", "A caching strategy", "A property unique to GET requests only"], difficulty: "medium" },
  { term: "HTTP status code 401 vs 403", tech: "HTTP", answer: "401 means unauthenticated (no/invalid credentials); 403 means authenticated but not authorized for the resource", distractors: ["Both mean the same thing", "401 is a server error, 403 is a client error", "403 means the resource doesn't exist"], difficulty: "medium" },
  { term: "CORS", tech: "HTTP / browsers", answer: "A browser security mechanism that restricts cross-origin HTTP requests unless the server explicitly allows them via headers", distractors: ["A way to compress HTTP responses", "A caching protocol", "A JavaScript module system"], difficulty: "medium" },
  { term: "Cache-Control header", tech: "HTTP", answer: "Directs how responses can be cached by browsers/proxies (e.g. max-age, no-store)", distractors: ["Controls which cookies are sent", "Forces HTTPS on all requests", "Sets the response content type"], difficulty: "medium" },
  { term: "Middleware", tech: "Express", answer: "Functions that have access to the request/response objects and can execute code, modify them, or end the cycle, chained via next()", distractors: ["A database connection pool", "A templating engine", "A frontend routing library"], difficulty: "easy" },
  { term: "Express routing", tech: "Express", answer: "Defining how an application responds to client requests at specific endpoints (URI + HTTP method)", distractors: ["A way to route database queries", "A CSS routing mechanism", "A message queue pattern"], difficulty: "easy" },
  { term: "Connection pooling", tech: "MongoDB / databases", answer: "Reusing a set of open database connections across requests instead of opening/closing one per request, for performance", distractors: ["Encrypting database traffic", "Sharding data across servers", "A backup strategy"], difficulty: "medium" },
  { term: "Indexing", tech: "MongoDB", answer: "A data structure (e.g. B-tree) that speeds up query lookups at the cost of extra storage and slower writes", distractors: ["Automatically validates schema", "Compresses documents on disk", "Encrypts fields at rest"], difficulty: "medium" },
  { term: "Aggregation pipeline", tech: "MongoDB", answer: "A framework for processing documents through a sequence of stages (match, group, sort, etc.) to transform/analyze data", distractors: ["A replication strategy", "A way to define schemas", "An index type"], difficulty: "hard" },
  { term: "JWT", tech: "Authentication", answer: "A compact, signed token format (JSON Web Token) used to securely transmit claims like user identity between parties", distractors: ["A database encryption standard", "A session storage mechanism only", "A CSS framework"], difficulty: "easy" },
  { term: "OAuth", tech: "Authentication", answer: "An authorization framework that lets applications obtain limited access to a user's resources on another service without sharing passwords", distractors: ["A password hashing algorithm", "A database migration tool", "A CSS-in-JS library"], difficulty: "medium" },
  { term: "bcrypt", tech: "Authentication", answer: "A slow, salted password hashing algorithm designed to resist brute-force attacks", distractors: ["A fast checksum for file integrity", "A token signing algorithm", "A database indexing strategy"], difficulty: "medium" },
  { term: "Sessions vs tokens", tech: "Authentication", answer: "Sessions store state server-side (keyed by a session ID cookie); tokens (like JWT) are stateless and self-contained", distractors: ["They are functionally identical", "Sessions are always more secure", "Tokens require a database on every request"], difficulty: "medium" },
  { term: "XSS (Cross-Site Scripting)", tech: "Security", answer: "An attack where malicious scripts are injected into trusted web pages and executed in victims' browsers", distractors: ["An attack that floods a server with requests", "A database privilege escalation attack", "A DNS spoofing technique"], difficulty: "medium" },
  { term: "CSRF (Cross-Site Request Forgery)", tech: "Security", answer: "An attack that tricks an authenticated user's browser into making unwanted requests to a site they're logged into", distractors: ["An attack that steals cookies via XSS", "A brute-force login attack", "A type of SQL injection"], difficulty: "hard" },
  { term: "SQL Injection", tech: "Security", answer: "An attack that inserts malicious SQL via unsanitized input to manipulate or exfiltrate database data", distractors: ["An attack targeting NoSQL databases exclusively", "A denial-of-service technique", "A phishing technique"], difficulty: "medium" },
  { term: "Rate limiting", tech: "Security / API design", answer: "Restricting how many requests a client can make in a given time window to prevent abuse or overload", distractors: ["Encrypting request payloads", "Compressing API responses", "Caching database queries"], difficulty: "medium" },
  { term: "Environment variables", tech: "DevOps", answer: "Configuration values (like secrets, URLs) injected at runtime, kept out of source code", distractors: ["Variables shared between browser tabs", "A CSS custom property", "A React hook"], difficulty: "easy" },
  { term: "CI/CD", tech: "DevOps", answer: "Practices that automate building, testing, and deploying code changes continuously and reliably", distractors: ["A database replication technique", "A frontend state management pattern", "A CSS build tool only"], difficulty: "easy" },
  { term: "Docker containers", tech: "DevOps", answer: "Lightweight, isolated environments that package an app with its dependencies for consistent deployment", distractors: ["Full virtual machines with separate kernels", "A cloud storage service", "A JavaScript bundler"], difficulty: "medium" },
  { term: "Load balancing", tech: "System Design", answer: "Distributing incoming traffic across multiple servers to improve availability and performance", distractors: ["Compressing responses before sending", "A database sharding technique only", "Caching static assets"], difficulty: "medium" },
  { term: "Horizontal vs vertical scaling", tech: "System Design", answer: "Horizontal scaling adds more machines; vertical scaling adds more resources (CPU/RAM) to an existing machine", distractors: ["They mean the same thing", "Horizontal scaling always requires downtime", "Vertical scaling means adding more servers"], difficulty: "medium" },
  { term: "Caching strategies", tech: "System Design", answer: "Storing frequently accessed data closer to the consumer (in-memory, CDN, etc.) to reduce latency and backend load", distractors: ["A way to permanently store all data", "A database backup method", "A compression algorithm"], difficulty: "medium" },
  { term: "Message queues", tech: "System Design", answer: "Middleware (e.g. Kafka, RabbitMQ) that decouples producers and consumers by buffering messages asynchronously", distractors: ["A synchronous RPC mechanism", "A database query optimizer", "A frontend state container"], difficulty: "hard" },
  { term: "Microservices", tech: "System Design", answer: "An architecture style where an application is composed of small, independently deployable services", distractors: ["A single deployable unit containing all logic", "A frontend-only architecture", "A database normalization technique"], difficulty: "medium" },
  { term: "WebSockets", tech: "Networking", answer: "A protocol providing full-duplex, persistent communication channels over a single TCP connection", distractors: ["A one-way server-to-client streaming protocol only", "A REST API convention", "A DNS resolution protocol"], difficulty: "medium" },
  { term: "Lazy loading", tech: "Performance", answer: "Deferring the loading of non-critical resources (images, code) until they're actually needed", distractors: ["Loading all resources upfront for speed", "A server-side rendering technique only", "A database query optimization"], difficulty: "easy" },
  { term: "Code splitting", tech: "Performance", answer: "Breaking a JS bundle into smaller chunks loaded on demand, reducing initial load time", distractors: ["Minifying variable names", "Splitting CSS into multiple files only", "A database sharding strategy"], difficulty: "medium" },
  { term: "Tree shaking", tech: "Performance", answer: "A bundler optimization that removes unused ('dead') code from the final JavaScript bundle", distractors: ["A garbage collection algorithm", "A CSS purging tool only", "A way to lazy-load images"], difficulty: "medium" },
  { term: "Critical rendering path", tech: "Performance", answer: "The sequence of steps the browser takes to convert HTML/CSS/JS into pixels on screen; optimizing it reduces time-to-first-paint", distractors: ["The path a request takes through a CDN", "A database query execution plan", "A CI/CD pipeline stage"], difficulty: "hard" },
];

const PHRASINGS = [
  (term, tech) => `What is the primary purpose of ${term} in ${tech}?`,
  (term, tech) => `In ${tech}, what does ${term} refer to?`,
  (term, tech) => `Which of the following best describes ${term} in the context of ${tech}?`,
];

function conceptQuestions(companies) {
  const out = [];
  let idx = 0;
  for (const item of TERMS) {
    for (const phrasing of PHRASINGS) {
      const { options, correctOptionIndex } = buildMCQ(item.answer, item.distractors);
      out.push({
        type: "mcq",
        difficulty: item.difficulty,
        companyTags: companyTagsFor(idx, companies),
        title: phrasing(item.term, item.tech),
        options,
        correctOptionIndex,
        explanation: `${item.term} (${item.tech}): ${item.answer}.`,
      });
      idx += 1;
    }
  }
  return out;
}

const DIFF_PAIRS = [
  { a: "REST", b: "GraphQL", note: "REST uses fixed endpoints and resources with over/under-fetching tradeoffs; GraphQL uses a single endpoint with flexible, client-specified queries.", difficulty: "medium" },
  { a: "SQL", b: "NoSQL", note: "SQL databases are relational with fixed schemas and strong consistency (ACID); NoSQL databases (document, key-value, etc.) offer flexible schemas and often favor availability/partition tolerance.", difficulty: "medium" },
  { a: "let", b: "var", note: "let is block-scoped and not hoisted-initialized (temporal dead zone); var is function-scoped and hoisted with an initial value of undefined.", difficulty: "easy" },
  { a: "==", b: "===", note: "== compares with type coercion; === compares value and type strictly without coercion.", difficulty: "easy" },
  { a: "null", b: "undefined", note: "undefined means a variable was declared but not assigned; null is an explicit assignment representing 'no value'.", difficulty: "easy" },
  { a: "props", b: "state", note: "Props are passed into a component from its parent (read-only); state is managed internally by the component and can change over time.", difficulty: "easy" },
  { a: "client-side rendering", b: "server-side rendering", note: "CSR renders in the browser after JS loads (faster subsequent navigation, slower first paint); SSR renders HTML on the server per request (faster first paint, better SEO, more server load).", difficulty: "medium" },
  { a: "monolith architecture", b: "microservices architecture", note: "A monolith is one deployable unit with all logic; microservices split functionality into independently deployable services with tradeoffs in complexity vs scalability.", difficulty: "medium" },
  { a: "authentication", b: "authorization", note: "Authentication verifies who a user is; authorization determines what an authenticated user is allowed to do.", difficulty: "easy" },
  { a: "cookies", b: "localStorage", note: "Cookies are sent with every HTTP request and can be httpOnly/secure; localStorage is client-only, larger capacity, and not sent to the server automatically.", difficulty: "medium" },
  { a: "TCP", b: "UDP", note: "TCP is connection-oriented, reliable, and ordered; UDP is connectionless, faster, and doesn't guarantee delivery or order.", difficulty: "medium" },
  { a: "a process", b: "a thread", note: "A process has its own isolated memory space; threads share memory within the same process but have their own execution stack.", difficulty: "medium" },
  { a: "git merge", b: "git rebase", note: "git merge creates a new merge commit preserving both histories; git rebase replays commits on top of another branch, producing a linear history.", difficulty: "medium" },
  { a: "a unit test", b: "an integration test", note: "Unit tests verify a single isolated piece of logic (often with mocks); integration tests verify multiple components working together (e.g. API + database).", difficulty: "easy" },
  { a: "horizontal scaling", b: "vertical scaling", note: "Horizontal scaling adds more machines to share load; vertical scaling increases the resources of a single machine.", difficulty: "medium" },
  { a: "optimistic UI updates", b: "pessimistic UI updates", note: "Optimistic updates reflect a change immediately, rolling back on failure; pessimistic updates wait for server confirmation before reflecting the change.", difficulty: "hard" },
  { a: "controlled components", b: "uncontrolled components", note: "Controlled components have their form state driven by React state; uncontrolled components manage their own state internally, accessed via refs.", difficulty: "medium" },
  { a: "synchronous JavaScript", b: "asynchronous JavaScript", note: "Synchronous code executes line by line, blocking further execution until done; asynchronous code (callbacks/promises/async-await) allows other work to proceed while waiting.", difficulty: "easy" },
  { a: "PUT", b: "PATCH", note: "PUT typically replaces an entire resource; PATCH applies a partial update to a resource.", difficulty: "medium" },
  { a: "npm dependencies", b: "npm devDependencies", note: "dependencies are needed at runtime in production; devDependencies are only needed for development/build/test tooling.", difficulty: "easy" },
];

function diffQuestions(companies) {
  return DIFF_PAIRS.map((p, i) => ({
    type: "subjective",
    difficulty: p.difficulty,
    companyTags: companyTagsFor(i, companies, 2),
    title: `Explain the difference between ${p.a} and ${p.b}.`,
    modelAnswer: p.note,
  }));
}

const DESIGN_QUESTIONS = [
  "Design a URL shortening service.",
  "Design a rate limiter for a public REST API.",
  "Design a real-time notification system.",
  "Design the backend for a chat application.",
  "Design a news feed / activity feed system.",
  "Design an autocomplete / search-suggestions service.",
  "Design a caching layer in front of a slow database.",
  "Design a file upload and storage service.",
  "Design a background job processing queue.",
  "Design the cart and checkout flow for an e-commerce site.",
  "Design a system to handle idempotent payment processing.",
  "Design a scalable image/video thumbnail generation pipeline.",
  "Design an API for a multi-tenant SaaS application.",
  "Design a system for real-time collaborative editing.",
  "Design a leaderboard system that updates in real time.",
  "Design a booking system that avoids double-booking under concurrent requests.",
  "Design a logging and monitoring pipeline for a distributed system.",
  "Design a service that sends scheduled email reminders at scale.",
  "Design an authentication system supporting both email/password and OAuth.",
  "Design a content delivery strategy for a global user base.",
];

function designQuestions(companies) {
  return DESIGN_QUESTIONS.map((q, i) => ({
    type: "subjective",
    difficulty: "hard",
    companyTags: companyTagsFor(i, companies, 2),
    title: q,
    modelAnswer: "Cover requirements clarification, high-level architecture, data model, API design, scaling bottlenecks, and tradeoffs (consistency vs availability, caching, cost).",
  }));
}

function generateWebDev() {
  const companies = COMPANIES;
  const baseItems = [...conceptQuestions(companies), ...diffQuestions(companies), ...designQuestions(companies)];
  return replicateAcrossCompanies(baseItems, 13000, companies);
}

module.exports = { generateWebDev };
