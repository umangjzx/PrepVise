const COMPANIES = [
  "Google", "Amazon", "Microsoft", "Meta", "Apple", "Netflix", "Adobe", "Oracle",
  "Salesforce", "Uber", "Airbnb", "LinkedIn", "Flipkart", "Swiggy", "Zomato",
  "Paytm", "PhonePe", "Ola", "Myntra", "TCS", "Infosys", "Wipro", "Accenture",
  "Cognizant", "Capgemini", "HCL", "Deloitte", "Goldman Sachs", "JPMorgan Chase",
  "Morgan Stanley", "Visa", "Mastercard", "Intuit", "ServiceNow", "Atlassian",
  "Spotify", "Samsung", "IBM", "SAP", "Startup", "General",
];

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildMCQ(correct, distractorCandidates) {
  const seen = new Set([correct]);
  const distractors = [];
  for (const d of distractorCandidates) {
    if (!seen.has(d)) {
      seen.add(d);
      distractors.push(d);
    }
    if (distractors.length === 3) break;
  }
  let suffix = 1;
  while (distractors.length < 3) {
    const filler = `${correct} (alt ${suffix})`;
    if (!seen.has(filler)) {
      seen.add(filler);
      distractors.push(filler);
    }
    suffix++;
  }
  const options = shuffleArray([correct, ...distractors]);
  return { options, correctOptionIndex: options.indexOf(correct) };
}

function companyTagsFor(index, companies, count = 1) {
  const tags = [];
  for (let k = 0; k < count; k++) {
    tags.push(companies[(index + k * 7) % companies.length]);
  }
  return [...new Set(tags)];
}

function difficultyByRatio(x, lo, hi) {
  const ratio = (x - lo) / (hi - lo || 1);
  if (ratio < 0.34) return "easy";
  if (ratio < 0.7) return "medium";
  return "hard";
}

function replicateAcrossCompanies(baseItems, targetCount, companies) {
  const out = [];
  let cycle = 0;
  while (out.length < targetCount) {
    for (const base of baseItems) {
      if (out.length >= targetCount) break;
      const tagCount = 1 + (cycle % 3);
      out.push({ ...base, companyTags: companyTagsFor(out.length, companies, tagCount) });
    }
    cycle++;
  }
  return out;
}

module.exports = {
  COMPANIES,
  shuffleArray,
  buildMCQ,
  companyTagsFor,
  difficultyByRatio,
  replicateAcrossCompanies,
};
