const { buildMCQ, companyTagsFor, difficultyByRatio, COMPANIES } = require("./utils");

function trainPole(companies) {
  const out = [];
  let idx = 0;
  for (let L = 50; L <= 500; L += 10) {
    for (let S = 30; S <= 150; S += 5) {
      const speedMs = (S * 5) / 18;
      const time = Math.round((L / speedMs) * 10) / 10;
      const correct = `${time} sec`;
      const distractors = [
        `${Math.round((time + 2) * 10) / 10} sec`,
        `${Math.round((time > 1.5 ? time - 1.5 : time + 1.5) * 10) / 10} sec`,
        `${Math.round(time * 1.5 * 10) / 10} sec`,
      ];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: difficultyByRatio(S, 30, 150),
        companyTags: companyTagsFor(idx, companies),
        title: `A train ${L}m long is running at ${S} km/hr. How long does it take to cross a stationary pole?`,
        options,
        correctOptionIndex,
        explanation: `Speed = ${S} km/hr = ${speedMs.toFixed(2)} m/s. Time = Length / Speed = ${L} / ${speedMs.toFixed(2)} ≈ ${time} sec.`,
      });
      idx += 1;
    }
  }
  return out;
}

function trainPlatform(companies) {
  const out = [];
  let idx = 0;
  for (let L = 100; L <= 300; L += 20) {
    for (let P = 100; P <= 300; P += 20) {
      for (let S = 40; S <= 100; S += 10) {
        const speedMs = (S * 5) / 18;
        const time = Math.round(((L + P) / speedMs) * 10) / 10;
        const correct = `${time} sec`;
        const distractors = [
          `${Math.round((time + 3) * 10) / 10} sec`,
          `${Math.round((time > 2 ? time - 2 : time + 2) * 10) / 10} sec`,
          `${Math.round(time * 1.3 * 10) / 10} sec`,
        ];
        const { options, correctOptionIndex } = buildMCQ(correct, distractors);
        out.push({
          type: "mcq",
          difficulty: difficultyByRatio(S, 40, 100),
          companyTags: companyTagsFor(idx, companies),
          title: `A train ${L}m long crosses a platform ${P}m long while running at ${S} km/hr. How long does it take to completely cross the platform?`,
          options,
          correctOptionIndex,
          explanation: `Total distance = ${L} + ${P} = ${L + P}m. Speed = ${speedMs.toFixed(2)} m/s. Time = ${L + P} / ${speedMs.toFixed(2)} ≈ ${time} sec.`,
        });
        idx += 1;
      }
    }
  }
  return out;
}

const RATIO_PAIRS = [
  [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5],
  [1, 6], [5, 6], [2, 7], [3, 7], [4, 7], [5, 7],
];

function ratioSum(companies) {
  const out = [];
  let idx = 0;
  for (const [a, b] of RATIO_PAIRS) {
    for (let k = 3; k <= 80; k += 1) {
      const sum = k * (a + b);
      const larger = k * b;
      const smaller = k * a;
      const correct = `${larger}`;
      const distractors = [`${smaller}`, `${larger + a}`, `${larger + b}`];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: difficultyByRatio(sum, 15, 800),
        companyTags: companyTagsFor(idx, companies),
        title: `The ratio of two numbers is ${a}:${b} and their sum is ${sum}. What is the larger number?`,
        options,
        correctOptionIndex,
        explanation: `Let the numbers be ${a}x and ${b}x. (${a}+${b})x = ${sum} → x = ${k}. Larger number = ${b} × ${k} = ${larger}.`,
      });
      idx += 1;
    }
  }
  return out;
}

function percentageChange(companies) {
  const out = [];
  let idx = 0;
  for (let V = 100; V <= 2000; V += 25) {
    for (let P = 5; P <= 95; P += 5) {
      for (const dir of ["increased", "decreased"]) {
        const newVal =
          dir === "increased" ? Math.round(V * (1 + P / 100)) : Math.round(V * (1 - P / 100));
        const correct = `${newVal}`;
        const distractors = [
          `${newVal + 10}`,
          `${Math.max(newVal - 10, 0)}`,
          `${Math.round(V * (1 + (dir === "increased" ? -1 : 1) * (P / 100)))}`,
        ];
        const { options, correctOptionIndex } = buildMCQ(correct, distractors);
        out.push({
          type: "mcq",
          difficulty: difficultyByRatio(P, 5, 95),
          companyTags: companyTagsFor(idx, companies),
          title: `A quantity of ${V} is ${dir} by ${P}%. What is the resulting value (rounded to nearest whole number)?`,
          options,
          correctOptionIndex,
          explanation: `New value = ${V} × (1 ${dir === "increased" ? "+" : "-"} ${P}/100) ≈ ${newVal}.`,
        });
        idx += 1;
      }
    }
  }
  return out;
}

function profitLoss(companies) {
  const out = [];
  let idx = 0;
  for (let CP = 100; CP <= 5000; CP += 50) {
    for (let pct = -40; pct <= 80; pct += 4) {
      const SP = Math.round(CP * (1 + pct / 100));
      const label = pct >= 0 ? "profit" : "loss";
      const correct = `₹${SP}`;
      const distractors = [`₹${SP + 20}`, `₹${Math.max(SP - 20, 0)}`, `₹${Math.round(CP * (1 - pct / 100))}`];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: difficultyByRatio(Math.abs(pct), 0, 80),
        companyTags: companyTagsFor(idx, companies),
        title: `A shopkeeper buys an article for ₹${CP} and sells it at a ${Math.abs(pct)}% ${label}. What is the selling price?`,
        options,
        correctOptionIndex,
        explanation: `SP = CP × (1 + ${pct}/100) = ${CP} × ${(1 + pct / 100).toFixed(2)} = ₹${SP}.`,
      });
      idx += 1;
    }
  }
  return out;
}

function simpleInterest(companies) {
  const out = [];
  let idx = 0;
  for (let P = 1000; P <= 50000; P += 2000) {
    for (let R = 2; R <= 20; R += 2) {
      for (let T = 1; T <= 10; T += 1) {
        const SI = Math.round((P * R * T) / 100);
        const correct = `₹${SI}`;
        const distractors = [`₹${SI + 200}`, `₹${Math.max(SI - 150, 0)}`, `₹${Math.round(SI * 1.2)}`];
        const { options, correctOptionIndex } = buildMCQ(correct, distractors);
        out.push({
          type: "mcq",
          difficulty: difficultyByRatio(T, 1, 10),
          companyTags: companyTagsFor(idx, companies),
          title: `Find the simple interest on ₹${P} at ${R}% per annum for ${T} year(s).`,
          options,
          correctOptionIndex,
          explanation: `SI = (P × R × T) / 100 = (${P} × ${R} × ${T}) / 100 = ₹${SI}.`,
        });
        idx += 1;
      }
    }
  }
  return out;
}

function compoundInterest(companies) {
  const out = [];
  let idx = 0;
  for (let P = 1000; P <= 40000; P += 3000) {
    for (let R = 2; R <= 20; R += 2) {
      const CI = Math.round(P * (Math.pow(1 + R / 100, 2) - 1));
      const correct = `₹${CI}`;
      const distractors = [`₹${CI + 150}`, `₹${Math.max(CI - 150, 0)}`, `₹${Math.round((P * R * 2) / 100)}`];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: difficultyByRatio(R, 2, 20),
        companyTags: companyTagsFor(idx, companies),
        title: `Find the compound interest on ₹${P} at ${R}% per annum, compounded annually, for 2 years.`,
        options,
        correctOptionIndex,
        explanation: `CI = P[(1 + R/100)^2 - 1] = ${P}[(1 + ${R}/100)^2 - 1] ≈ ₹${CI}.`,
      });
      idx += 1;
    }
  }
  return out;
}

function timeAndWork(companies) {
  const out = [];
  let idx = 0;
  for (let x = 2; x <= 40; x += 1) {
    for (let y = 2; y <= 40; y += 1) {
      if (x === y) continue;
      const days = Math.round((1 / (1 / x + 1 / y)) * 100) / 100;
      const correct = `${days} days`;
      const distractors = [
        `${Math.round(((x + y) / 2) * 100) / 100} days`,
        `${Math.round((days + 1) * 100) / 100} days`,
        `${Math.round((days > 0.5 ? days - 0.5 : days + 0.5) * 100) / 100} days`,
      ];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: difficultyByRatio(Math.max(x, y), 2, 40),
        companyTags: companyTagsFor(idx, companies),
        title: `A can complete a piece of work in ${x} days and B can complete it in ${y} days. Working together, how many days will they take?`,
        options,
        correctOptionIndex,
        explanation: `Combined rate = 1/${x} + 1/${y}. Time = 1 / (1/${x} + 1/${y}) ≈ ${days} days.`,
      });
      idx += 1;
    }
  }
  return out;
}

function agesSumDiff(companies) {
  const out = [];
  let idx = 0;
  for (let S = 20; S <= 100; S += 2) {
    for (let D = 2; D <= 40; D += 2) {
      if (D >= S) continue;
      const elder = (S + D) / 2;
      const younger = (S - D) / 2;
      if (!Number.isInteger(elder) || !Number.isInteger(younger) || younger <= 0) continue;
      const correct = `${elder} years`;
      const distractors = [`${younger} years`, `${elder + 2} years`, `${elder - 2} years`];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: difficultyByRatio(S, 20, 100),
        companyTags: companyTagsFor(idx, companies),
        title: `The sum of the ages of two friends is ${S} years and the difference between their ages is ${D} years. What is the elder friend's age?`,
        options,
        correctOptionIndex,
        explanation: `Elder = (Sum + Diff) / 2 = (${S} + ${D}) / 2 = ${elder}. Younger = (${S} - ${D}) / 2 = ${younger}.`,
      });
      idx += 1;
    }
  }
  return out;
}

function averagesReplacement(companies) {
  const out = [];
  let idx = 0;
  for (let n = 5; n <= 15; n += 1) {
    for (let oldAvg = 20; oldAvg <= 80; oldAvg += 5) {
      for (let delta = 1; delta <= 10; delta += 1) {
        const newAvg = oldAvg + delta;
        const oldNumber = 15 + ((n * 3 + oldAvg) % 40);
        const newNumber = oldNumber + n * delta;
        const correct = `${oldNumber}`;
        const distractors = [`${newNumber}`, `${oldNumber + 5}`, `${Math.max(oldNumber - 5, 0)}`];
        const { options, correctOptionIndex } = buildMCQ(correct, distractors);
        out.push({
          type: "mcq",
          difficulty: difficultyByRatio(delta, 1, 10),
          companyTags: companyTagsFor(idx, companies),
          title: `The average of ${n} numbers is ${oldAvg}. If one of the numbers is replaced by ${newNumber}, the average rises to ${newAvg}. What was the number that got replaced?`,
          options,
          correctOptionIndex,
          explanation: `Increase in total = n × (newAvg - oldAvg) = ${n} × ${delta} = ${n * delta}. Replaced number = ${newNumber} - ${n * delta} = ${oldNumber}.`,
        });
        idx += 1;
      }
    }
  }
  return out;
}

function factorial(n) {
  let r = 1;
  for (let i = 2; i <= n; i += 1) r *= i;
  return r;
}

function permCombo(companies) {
  const out = [];
  let idx = 0;
  for (let n = 2; n <= 15; n += 1) {
    for (let r = 0; r <= n; r += 1) {
      const nCr = Math.round(factorial(n) / (factorial(r) * factorial(n - r)));
      const correct = `${nCr}`;
      const distractors = [`${nCr + n}`, `${Math.max(nCr - n, 1)}`, `${nCr * 2}`];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: difficultyByRatio(n, 2, 15),
        companyTags: companyTagsFor(idx, companies),
        title: `In how many ways can you choose ${r} items out of ${n} distinct items (order doesn't matter)? i.e. what is ${n}C${r}?`,
        options,
        correctOptionIndex,
        explanation: `nCr = n! / (r! × (n-r)!) = ${n}! / (${r}! × ${n - r}!) = ${nCr}.`,
      });
      idx += 1;

      if (r <= n && r <= 8) {
        const nPr = Math.round(factorial(n) / factorial(n - r));
        const correctP = `${nPr}`;
        const distractorsP = [`${nPr + n}`, `${Math.max(nPr - n, 1)}`, `${Math.round(nPr / 2) || 1}`];
        const { options: optionsP, correctOptionIndex: correctOptionIndexP } = buildMCQ(correctP, distractorsP);
        out.push({
          type: "mcq",
          difficulty: difficultyByRatio(n, 2, 15),
          companyTags: companyTagsFor(idx, companies),
          title: `In how many ways can you arrange ${r} items out of ${n} distinct items (order matters)? i.e. what is ${n}P${r}?`,
          options: optionsP,
          correctOptionIndex: correctOptionIndexP,
          explanation: `nPr = n! / (n-r)! = ${n}! / ${n - r}! = ${nPr}.`,
        });
        idx += 1;
      }
    }
  }
  return out;
}

function numberSeries(companies) {
  const out = [];
  let idx = 0;
  for (let start = 1; start <= 30; start += 1) {
    for (let diff = 1; diff <= 15; diff += 1) {
      const series = [start, start + diff, start + 2 * diff, start + 3 * diff, start + 4 * diff];
      const next = start + 5 * diff;
      const correct = `${next}`;
      const distractors = [`${next + diff}`, `${next - diff}`, `${next + 1}`];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: difficultyByRatio(diff, 1, 15),
        companyTags: companyTagsFor(idx, companies),
        title: `What comes next in the series: ${series.join(", ")}, ?`,
        options,
        correctOptionIndex,
        explanation: `This is an arithmetic series with common difference ${diff}. Next term = ${series[4]} + ${diff} = ${next}.`,
      });
      idx += 1;
    }
  }
  for (let start = 1; start <= 20; start += 1) {
    for (let ratio = 2; ratio <= 5; ratio += 1) {
      const series = [start, start * ratio, start * ratio ** 2, start * ratio ** 3];
      const next = start * ratio ** 4;
      const correct = `${next}`;
      const distractors = [`${next + start}`, `${Math.max(next - start, 1)}`, `${next * ratio}`];
      const { options, correctOptionIndex } = buildMCQ(correct, distractors);
      out.push({
        type: "mcq",
        difficulty: difficultyByRatio(ratio, 2, 5),
        companyTags: companyTagsFor(idx, companies),
        title: `What comes next in the series: ${series.join(", ")}, ?`,
        options,
        correctOptionIndex,
        explanation: `This is a geometric series with common ratio ${ratio}. Next term = ${series[3]} × ${ratio} = ${next}.`,
      });
      idx += 1;
    }
  }
  return out;
}

function boatStream(companies) {
  const out = [];
  let idx = 0;
  for (let B = 5; B <= 25; B += 1) {
    for (let S = 1; S <= 10; S += 1) {
      if (S >= B) continue;
      for (const dir of ["downstream", "upstream"]) {
        const speed = dir === "downstream" ? B + S : B - S;
        const correct = `${speed} km/hr`;
        const distractors = [`${speed + 2} km/hr`, `${Math.max(speed - 2, 1)} km/hr`, `${B} km/hr`];
        const { options, correctOptionIndex } = buildMCQ(correct, distractors);
        out.push({
          type: "mcq",
          difficulty: difficultyByRatio(S, 1, 10),
          companyTags: companyTagsFor(idx, companies),
          title: `A boat's speed in still water is ${B} km/hr and the stream's speed is ${S} km/hr. What is the boat's ${dir} speed?`,
          options,
          correctOptionIndex,
          explanation:
            dir === "downstream"
              ? `Downstream speed = Boat speed + Stream speed = ${B} + ${S} = ${speed} km/hr.`
              : `Upstream speed = Boat speed - Stream speed = ${B} - ${S} = ${speed} km/hr.`,
        });
        idx += 1;
      }
    }
  }
  return out;
}

const APTITUDE_SUBJECTIVE = [
  { title: "Explain your general approach to solving 'time, speed and distance' word problems under time pressure.", modelAnswer: "Identify knowns/unknowns, convert units consistently (km/hr to m/s via ×5/18), write the relevant formula (distance = speed × time), and sanity-check the final answer's order of magnitude.", difficulty: "easy" },
  { title: "Explain how you would approach a 'ratio and proportion' problem when the total is not directly given.", modelAnswer: "Express quantities as multiples of a common variable x based on the ratio, use any other given equation (sum, difference, product) to solve for x, then substitute back.", difficulty: "medium" },
  { title: "Explain the difference between simple interest and compound interest and when each applies in real-world aptitude questions.", modelAnswer: "Simple interest is calculated only on principal each period; compound interest is calculated on principal + accumulated interest, so it compounds. CI > SI for the same rate/time beyond year 1.", difficulty: "medium" },
  { title: "Walk through your strategy for solving permutation vs combination questions without confusing the two.", modelAnswer: "Ask whether order matters. If yes, use permutations (nPr); if no, use combinations (nCr). Watch for repeated elements and 'at least/at most' phrasing that requires complementary counting.", difficulty: "medium" },
  { title: "Explain how you'd quickly estimate answers in a timed aptitude test without doing full precise calculations.", modelAnswer: "Round numbers to convenient values, use approximation for percentages/ratios, eliminate answer choices that are off by an order of magnitude, and verify only the shortlisted options precisely.", difficulty: "hard" },
  { title: "Explain the 'work equivalence' method for solving time-and-work problems involving multiple people joining/leaving midway.", modelAnswer: "Convert each person's work rate to 'work done per day', sum rates for overlapping periods, and track total work completed as a fraction of 1 (whole job) over each time segment.", difficulty: "hard" },
];

function generateAptitude() {
  const companies = COMPANIES;
  const groups = [
    trainPole(companies),
    trainPlatform(companies),
    ratioSum(companies),
    percentageChange(companies),
    profitLoss(companies),
    simpleInterest(companies),
    compoundInterest(companies),
    timeAndWork(companies),
    agesSumDiff(companies),
    averagesReplacement(companies),
    permCombo(companies),
    numberSeries(companies),
    boatStream(companies),
  ];
  const mcqs = groups.flat();
  const subjective = APTITUDE_SUBJECTIVE.map((q, i) => ({
    type: "subjective",
    difficulty: q.difficulty,
    companyTags: companyTagsFor(i, companies, 2),
    title: q.title,
    modelAnswer: q.modelAnswer,
  }));
  return [...mcqs, ...subjective];
}

module.exports = { generateAptitude };
