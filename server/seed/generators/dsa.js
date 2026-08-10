const { buildMCQ, companyTagsFor, replicateAcrossCompanies, COMPANIES } = require("./utils");

const COMPLEXITY_POOL = [
  "O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n^2)", "O(n^3)", "O(2^n)",
  "O(V + E)", "O(k) (k = key length)",
];

const STRUCTURES = [
  { name: "Unsorted Array", difficulty: "easy", ops: { search: "O(n)", insert: "O(1) at end", delete: "O(n)", "access by index": "O(1)", traverse: "O(n)" } },
  { name: "Sorted Array", difficulty: "easy", ops: { search: "O(log n)", insert: "O(n)", delete: "O(n)", "access by index": "O(1)", traverse: "O(n)" } },
  { name: "Singly Linked List", difficulty: "easy", ops: { search: "O(n)", insert: "O(1) at head", delete: "O(n)", "access by index": "O(n)", traverse: "O(n)" } },
  { name: "Doubly Linked List", difficulty: "medium", ops: { search: "O(n)", insert: "O(1) at head/tail", delete: "O(1) given the node", "access by index": "O(n)", traverse: "O(n)" } },
  { name: "Stack (array-backed)", difficulty: "easy", ops: { search: "O(n)", insert: "O(1) push", delete: "O(1) pop", "access by index": "O(n)", traverse: "O(n)" } },
  { name: "Queue (array-backed)", difficulty: "easy", ops: { search: "O(n)", insert: "O(1) enqueue", delete: "O(1) dequeue", "access by index": "O(n)", traverse: "O(n)" } },
  { name: "Hash Table (average case)", difficulty: "medium", ops: { search: "O(1)", insert: "O(1)", delete: "O(1)", traverse: "O(n)" } },
  { name: "Hash Table (worst case, heavy collisions)", difficulty: "hard", ops: { search: "O(n)", insert: "O(n)", delete: "O(n)", traverse: "O(n)" } },
  { name: "Balanced Binary Search Tree", difficulty: "medium", ops: { search: "O(log n)", insert: "O(log n)", delete: "O(log n)", traverse: "O(n)" } },
  { name: "Unbalanced Binary Search Tree (worst case)", difficulty: "hard", ops: { search: "O(n)", insert: "O(n)", delete: "O(n)", traverse: "O(n)" } },
  { name: "AVL Tree", difficulty: "hard", ops: { search: "O(log n)", insert: "O(log n)", delete: "O(log n)", traverse: "O(n)" } },
  { name: "Binary Min-Heap", difficulty: "medium", ops: { search: "O(n)", insert: "O(log n)", delete: "O(log n) extract-min", traverse: "O(n)" } },
  { name: "Trie", difficulty: "hard", ops: { search: "O(k) (k = key length)", insert: "O(k) (k = key length)", delete: "O(k) (k = key length)", traverse: "O(n)" } },
  { name: "Graph (Adjacency List, BFS/DFS)", difficulty: "hard", ops: { search: "O(V + E)", insert: "O(1) add edge", delete: "O(E)", traverse: "O(V + E)" } },
];

function complexityGrid(companies) {
  const out = [];
  let idx = 0;
  for (const s of STRUCTURES) {
    for (const [op, correct] of Object.entries(s.ops)) {
      const distractorPool = COMPLEXITY_POOL.filter((c) => c !== correct && !correct.startsWith(c));
      const distractors = [distractorPool[idx % distractorPool.length], distractorPool[(idx + 2) % distractorPool.length], distractorPool[(idx + 4) % distractorPool.length]];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: s.difficulty,
        companyTags: companyTagsFor(idx, companies),
        title: `What is the time complexity of the "${op}" operation on a ${s.name}?`,
        options,
        correctOptionIndex,
        explanation: `A ${s.name} supports "${op}" in ${correct}.`,
      });
      idx += 1;
    }
  }
  return out;
}

const SORT_ALGOS = [
  { name: "Bubble Sort", best: "O(n)", avg: "O(n^2)", worst: "O(n^2)", space: "O(1)" },
  { name: "Selection Sort", best: "O(n^2)", avg: "O(n^2)", worst: "O(n^2)", space: "O(1)" },
  { name: "Insertion Sort", best: "O(n)", avg: "O(n^2)", worst: "O(n^2)", space: "O(1)" },
  { name: "Merge Sort", best: "O(n log n)", avg: "O(n log n)", worst: "O(n log n)", space: "O(n)" },
  { name: "Quick Sort", best: "O(n log n)", avg: "O(n log n)", worst: "O(n^2)", space: "O(log n)" },
  { name: "Heap Sort", best: "O(n log n)", avg: "O(n log n)", worst: "O(n log n)", space: "O(1)" },
  { name: "Counting Sort", best: "O(n + k)", avg: "O(n + k)", worst: "O(n + k)", space: "O(n + k)" },
  { name: "Radix Sort", best: "O(nk)", avg: "O(nk)", worst: "O(nk)", space: "O(n + k)" },
  { name: "Bucket Sort", best: "O(n + k)", avg: "O(n + k)", worst: "O(n^2)", space: "O(n)" },
  { name: "Shell Sort", best: "O(n log n)", avg: "O(n (log n)^2)", worst: "O(n (log n)^2)", space: "O(1)" },
];

function sortingGrid(companies) {
  const out = [];
  let idx = 0;
  const cases = [
    ["best", "best"], ["avg", "average"], ["worst", "worst"], ["space", "space"],
  ];
  for (const algo of SORT_ALGOS) {
    for (const [key, label] of cases) {
      const correct = algo[key];
      const pool = [...new Set(SORT_ALGOS.map((a) => a[key]).filter((c) => c !== correct))];
      const distractors = [pool[idx % pool.length], pool[(idx + 1) % pool.length], pool[(idx + 2) % pool.length]];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: key === "worst" || key === "space" ? "medium" : "easy",
        companyTags: companyTagsFor(idx, companies),
        title:
          key === "space"
            ? `What is the space complexity of ${algo.name}?`
            : `What is the ${label}-case time complexity of ${algo.name}?`,
        options,
        correctOptionIndex,
        explanation:
          key === "space"
            ? `${algo.name}'s space complexity is ${correct}.`
            : `${algo.name}'s ${label}-case time complexity is ${correct}.`,
      });
      idx += 1;
    }
  }
  return out;
}

const CONCEPTUAL_MCQ = [
  { title: "Which data structure is used to implement LRU cache efficiently?", options: ["Array", "HashMap + Doubly Linked List", "Stack", "Binary Tree"], correctOptionIndex: 1, explanation: "A HashMap gives O(1) lookup while a doubly linked list gives O(1) reordering/eviction.", difficulty: "medium" },
  { title: "Which traversal of a Binary Search Tree yields elements in sorted order?", options: ["Pre-order", "In-order", "Post-order", "Level-order"], correctOptionIndex: 1, explanation: "In-order traversal (left, root, right) visits BST nodes in ascending order.", difficulty: "easy" },
  { title: "What technique does Dynamic Programming primarily use to avoid recomputation?", options: ["Backtracking", "Memoization / tabulation", "Greedy selection", "Randomization"], correctOptionIndex: 1, explanation: "DP stores results of subproblems (memoization top-down or tabulation bottom-up) to avoid recomputation.", difficulty: "medium" },
  { title: "Which algorithm is guaranteed to find the shortest path in a graph with non-negative edge weights?", options: ["DFS", "Dijkstra's algorithm", "Bubble sort", "Kruskal's algorithm"], correctOptionIndex: 1, explanation: "Dijkstra's algorithm finds shortest paths from a source in graphs with non-negative weights.", difficulty: "medium" },
  { title: "Which data structure underlies a typical implementation of recursion (function calls)?", options: ["Queue", "Stack", "Heap", "Graph"], correctOptionIndex: 1, explanation: "Function call frames are pushed/popped on the call stack, mirroring recursive calls.", difficulty: "easy" },
  { title: "What is the main advantage of a Trie over a Hash Table for prefix-based string search?", options: ["Lower memory usage always", "Efficient prefix queries (autocomplete)", "O(1) insertion always", "Better for numeric keys"], correctOptionIndex: 1, explanation: "Tries organize strings by shared prefixes, enabling efficient prefix search / autocomplete.", difficulty: "hard" },
  { title: "Which technique does Kadane's Algorithm use to solve the Maximum Subarray problem?", options: ["Divide and conquer", "Dynamic programming (running max)", "Binary search", "Union-Find"], correctOptionIndex: 1, explanation: "Kadane's algorithm keeps a running max-ending-here value, a form of 1D dynamic programming.", difficulty: "medium" },
  { title: "What does the Union-Find (Disjoint Set) data structure efficiently support?", options: ["Sorting elements", "Grouping elements into disjoint sets with fast merge/query", "Finding shortest paths", "String matching"], correctOptionIndex: 1, explanation: "Union-Find supports near-O(1) union and find operations with path compression and union by rank, used in Kruskal's MST and cycle detection.", difficulty: "hard" },
  { title: "Which two pointers technique is commonly used to detect a cycle in a linked list?", options: ["Kadane's algorithm", "Floyd's cycle detection (slow/fast pointers)", "Binary search", "Topological sort"], correctOptionIndex: 1, explanation: "Floyd's algorithm advances a slow pointer by 1 and a fast pointer by 2; they meet if a cycle exists.", difficulty: "medium" },
  { title: "What is the time complexity of building a heap from an unsorted array (heapify)?", options: ["O(n log n)", "O(n)", "O(n^2)", "O(log n)"], correctOptionIndex: 1, explanation: "Bottom-up heap construction runs in O(n), not O(n log n), due to amortized analysis of sift-down costs.", difficulty: "hard" },
  { title: "Which sorting algorithm is preferred when data is a linked list rather than an array?", options: ["Quick sort", "Merge sort", "Counting sort", "Heap sort"], correctOptionIndex: 1, explanation: "Merge sort doesn't need random access, making it well-suited to linked lists, unlike quicksort/heapsort which rely on indexed access.", difficulty: "medium" },
  { title: "What is memoization?", options: ["A sorting technique", "Caching results of expensive function calls to reuse later", "A way to allocate memory on the heap", "A graph traversal method"], correctOptionIndex: 1, explanation: "Memoization stores previously computed results keyed by input, avoiding redundant computation.", difficulty: "easy" },
  { title: "Which graph traversal uses a queue rather than a stack?", options: ["DFS", "BFS", "Both use stacks", "Neither uses either"], correctOptionIndex: 1, explanation: "BFS explores level by level using a FIFO queue; DFS uses a stack (explicit or via recursion).", difficulty: "easy" },
  { title: "What problem does the Sliding Window technique typically optimize?", options: ["Sorting large arrays", "Finding a subarray/substring satisfying a condition in O(n)", "Balancing a BST", "Graph coloring"], correctOptionIndex: 1, explanation: "Sliding window avoids recomputing overlapping subarray/substring results by expanding/shrinking window boundaries in O(n).", difficulty: "medium" },
  { title: "In a min-heap, where is the smallest element always located?", options: ["At a leaf node", "At the root", "At the last index", "Anywhere randomly"], correctOptionIndex: 1, explanation: "A min-heap maintains the heap property: every parent is ≤ its children, so the minimum is always at the root.", difficulty: "easy" },
  { title: "Which algorithm finds a Minimum Spanning Tree by repeatedly picking the smallest edge that doesn't form a cycle?", options: ["Dijkstra's", "Kruskal's algorithm", "Bellman-Ford", "Floyd-Warshall"], correctOptionIndex: 1, explanation: "Kruskal's algorithm sorts edges by weight and greedily adds them (using Union-Find to avoid cycles) to build an MST.", difficulty: "hard" },
  { title: "What is the key difference between BFS and DFS traversal order?", options: ["BFS explores depth-first, DFS breadth-first", "BFS explores level-by-level, DFS explores as deep as possible first", "They always give the same order", "BFS is only for trees"], correctOptionIndex: 1, explanation: "BFS visits all neighbors before going deeper (level order); DFS goes as deep as possible before backtracking.", difficulty: "easy" },
  { title: "Why is quicksort's worst case O(n^2)?", options: ["It always compares every pair", "A poor pivot choice can create maximally unbalanced partitions", "It uses extra memory", "It is a stable sort"], correctOptionIndex: 1, explanation: "If the pivot is always the smallest/largest element (e.g. already-sorted input with a naive pivot), partitions become size n-1 and 0, giving O(n^2).", difficulty: "hard" },
  { title: "What does 'stable' mean for a sorting algorithm?", options: ["It never crashes", "Equal elements retain their relative input order after sorting", "It runs in O(n log n)", "It uses constant extra memory"], correctOptionIndex: 1, explanation: "A stable sort preserves the relative order of elements that compare as equal.", difficulty: "medium" },
  { title: "What is the space complexity of recursive Depth-First Search on a graph with V vertices, in the worst case?", options: ["O(1)", "O(V) due to the call stack", "O(V^2)", "O(E)"], correctOptionIndex: 1, explanation: "The recursion/call stack can hold up to O(V) frames in the worst case (e.g. a long path graph).", difficulty: "medium" },
];

const SUBJECTIVE_BANK = [
  { title: "Explain how you would design a rate limiter for a public API.", modelAnswer: "Discuss token bucket / sliding window algorithms, storage (Redis for shared state), and distributed considerations (clock skew, race conditions).", difficulty: "hard" },
  { title: "Explain how you would design a URL shortening service like bit.ly.", modelAnswer: "Cover ID generation (base62 counter or hash), a key-value store for mappings, redirect handling (301 vs 302), and scaling reads with caching.", difficulty: "hard" },
  { title: "Walk through how you would detect and remove a cycle in a linked list.", modelAnswer: "Use Floyd's slow/fast pointer to detect a cycle, then reset one pointer to head and advance both by 1 to find the cycle's start node, then unlink it.", difficulty: "medium" },
  { title: "Explain the tradeoffs between an array-based and a linked-list-based implementation of a stack.", modelAnswer: "Arrays offer better cache locality and O(1) access but may need resizing; linked lists give O(1) insert/delete without resizing but have pointer overhead and worse cache behavior.", difficulty: "medium" },
  { title: "Describe how you would design an autocomplete / typeahead feature.", modelAnswer: "Use a Trie (or a prefix-indexed search structure) to store terms, rank by frequency/recency, and consider client-side debouncing plus server-side caching of popular prefixes.", difficulty: "hard" },
  { title: "Explain the difference between greedy algorithms and dynamic programming, with an example of each.", modelAnswer: "Greedy makes locally optimal choices without reconsidering (e.g. activity selection); DP explores overlapping subproblems and combines optimal substructure with memoization (e.g. knapsack). Greedy doesn't always yield a global optimum; DP does when the problem has optimal substructure.", difficulty: "medium" },
  { title: "How would you find the k-th largest element in an unsorted array efficiently?", modelAnswer: "Use a min-heap of size k (O(n log k)), or Quickselect for average O(n) time, discussing tradeoffs vs full sort O(n log n).", difficulty: "medium" },
  { title: "Explain how a hash table resolves collisions and the tradeoffs between approaches.", modelAnswer: "Chaining (linked lists/trees per bucket) handles unlimited collisions but adds pointer overhead; open addressing (linear/quadratic probing, double hashing) keeps data in-place but needs careful load-factor management and can suffer clustering.", difficulty: "medium" },
  { title: "Describe your approach to solving 'find all pairs in an array that sum to a target value'.", modelAnswer: "Use a hash set to track seen values, checking target - current for a match in O(n) time and O(n) space; discuss handling duplicates and returning indices vs values.", difficulty: "easy" },
  { title: "Explain how you would design a distributed job queue.", modelAnswer: "Cover producer/consumer model, a durable broker (Redis/RabbitMQ/Kafka), at-least-once vs exactly-once delivery, retries with backoff, dead-letter queues, and worker scaling.", difficulty: "hard" },
];

function generateDSA() {
  const companies = COMPANIES;
  const grid = [...complexityGrid(companies), ...sortingGrid(companies)];
  const conceptual = CONCEPTUAL_MCQ.map((q, i) => ({
    type: "mcq",
    difficulty: q.difficulty,
    companyTags: companyTagsFor(i, companies),
    title: q.title,
    options: q.options,
    correctOptionIndex: q.correctOptionIndex,
    explanation: q.explanation,
  }));
  const subjective = SUBJECTIVE_BANK.map((q, i) => ({
    type: "subjective",
    difficulty: q.difficulty,
    companyTags: companyTagsFor(i, companies, 2),
    title: q.title,
    modelAnswer: q.modelAnswer,
  }));

  const baseItems = [...grid, ...conceptual, ...subjective];
  return replicateAcrossCompanies(baseItems, 16000, companies);
}

module.exports = { generateDSA };
