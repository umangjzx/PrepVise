const { companyTagsFor, replicateAcrossCompanies, COMPANIES } = require("./utils");

const HR_QUESTIONS = [
  { title: "Tell me about yourself.", modelAnswer: "Structure: current role, relevant experience, key strengths, why you're a fit for this role.", difficulty: "easy" },
  { title: "What are your greatest strengths?", modelAnswer: "Pick 2-3 strengths directly relevant to the role, back each with a brief concrete example.", difficulty: "easy" },
  { title: "What is your biggest weakness?", modelAnswer: "Choose a genuine, non-disqualifying weakness and describe concrete steps you're taking to improve it.", difficulty: "easy" },
  { title: "Why do you want to work at this company?", modelAnswer: "Reference specific products, values, or mission that genuinely resonate, tied to your own goals.", difficulty: "easy" },
  { title: "Describe a time you handled conflict within a team.", modelAnswer: "Use the STAR method: Situation, Task, Action, Result, focusing on communication and resolution.", difficulty: "medium" },
  { title: "Tell me about a time you missed a deadline. What happened?", modelAnswer: "Own the mistake honestly, explain the root cause, and focus on what you changed afterward to prevent recurrence.", difficulty: "medium" },
  { title: "Describe a situation where you had to work under significant pressure.", modelAnswer: "Use STAR; emphasize prioritization, staying calm, and the outcome achieved despite the pressure.", difficulty: "medium" },
  { title: "Tell me about a time you disagreed with your manager. How did you handle it?", modelAnswer: "Show respectful pushback with data/reasoning, and describe how you ultimately aligned or escalated appropriately.", difficulty: "medium" },
  { title: "Give an example of a time you showed leadership without having formal authority.", modelAnswer: "Describe influencing peers through communication, initiative, or expertise rather than title.", difficulty: "medium" },
  { title: "Describe a time you failed. What did you learn?", modelAnswer: "Be honest about the failure, own your part in it, and clearly articulate the lesson and behavior change.", difficulty: "medium" },
  { title: "How do you prioritize tasks when everything feels urgent?", modelAnswer: "Discuss a framework (e.g. impact vs effort, deadlines, stakeholder alignment) with a concrete example.", difficulty: "medium" },
  { title: "Tell me about a time you received difficult feedback. How did you respond?", modelAnswer: "Show openness to feedback, a specific example of acting on it, and the resulting improvement.", difficulty: "medium" },
  { title: "Describe a time you had to give difficult feedback to someone else.", modelAnswer: "Emphasize empathy, specificity, and framing feedback constructively around behavior and impact.", difficulty: "medium" },
  { title: "Tell me about a time you had to adapt quickly to a major change.", modelAnswer: "Describe the change, your mindset/actions to adapt, and the outcome, showing flexibility.", difficulty: "medium" },
  { title: "How do you handle working on multiple projects simultaneously?", modelAnswer: "Discuss time-blocking, communication with stakeholders, and explicit prioritization tradeoffs.", difficulty: "medium" },
  { title: "What are your salary expectations for this role?", modelAnswer: "Give a researched range based on market data and role level, while staying open to negotiation.", difficulty: "medium" },
  { title: "Why is there a gap in your work history?", modelAnswer: "Answer honestly and concisely, then pivot to what you learned or how you stayed engaged/upskilled during the gap.", difficulty: "medium" },
  { title: "Are you willing to relocate or work in a hybrid/remote arrangement?", modelAnswer: "Be clear and honest about constraints and preferences; align with what the role requires.", difficulty: "easy" },
  { title: "Describe a successful team project you contributed to.", modelAnswer: "Use STAR, highlighting your specific contribution and the measurable team outcome.", difficulty: "easy" },
  { title: "Tell me about a time you proposed an innovative or unconventional solution.", modelAnswer: "Describe the problem, why the standard approach fell short, your idea, and the measured impact.", difficulty: "medium" },
  { title: "Describe an ethical dilemma you faced at work and how you resolved it.", modelAnswer: "Explain the conflicting interests, the principles you weighed, and the reasoning behind your final decision.", difficulty: "hard" },
  { title: "How do you approach diversity and inclusion in a team setting?", modelAnswer: "Give concrete examples of inclusive behaviors (seeking diverse input, equitable opportunities) rather than abstract statements.", difficulty: "medium" },
  { title: "How do you maintain work-life balance?", modelAnswer: "Discuss practical habits (boundaries, planning, communication) rather than claiming it's never a challenge.", difficulty: "easy" },
  { title: "Tell me about a time you had to make an unpopular decision.", modelAnswer: "Explain the reasoning, how you communicated it, and how you managed the fallout or pushback.", difficulty: "hard" },
  { title: "Why are you leaving (or why did you leave) your current/previous job?", modelAnswer: "Stay positive and forward-looking; focus on growth/opportunity rather than criticizing the previous employer.", difficulty: "easy" },
  { title: "Describe a time you had to deal with ambiguity or incomplete information.", modelAnswer: "Show how you gathered available data, made reasonable assumptions explicit, and moved forward while managing risk.", difficulty: "hard" },
  { title: "Tell me about a time you mentored or coached someone.", modelAnswer: "Describe the person's starting point, your approach, and the measurable growth or outcome.", difficulty: "medium" },
  { title: "Describe a time you dealt with a difficult stakeholder or customer.", modelAnswer: "Emphasize active listening, empathy, and a concrete resolution that balanced their needs with constraints.", difficulty: "medium" },
  { title: "Where do you see yourself in five years?", modelAnswer: "Show ambition aligned with a realistic growth path relevant to the company/role, not a generic answer.", difficulty: "easy" },
  { title: "What motivates you at work?", modelAnswer: "Give a genuine, specific answer (e.g. solving hard problems, mentoring, ownership) with a supporting example.", difficulty: "easy" },
  { title: "Describe a time you went above and beyond your job responsibilities.", modelAnswer: "Use STAR, showing initiative and the tangible value it created for the team or business.", difficulty: "medium" },
  { title: "How do you handle receiving criticism in front of others?", modelAnswer: "Show composure, focus on the substance of the feedback rather than the delivery, and describe a real instance.", difficulty: "medium" },
  { title: "Tell me about a time you had to learn a new skill quickly for a project.", modelAnswer: "Describe your learning approach (structured practice, seeking mentorship) and how it paid off under the deadline.", difficulty: "medium" },
  { title: "Describe a time your team missed a goal. What was your role in the retrospective?", modelAnswer: "Focus on blameless analysis of root causes and concrete process changes you helped implement afterward.", difficulty: "hard" },
  { title: "How would your previous manager describe you?", modelAnswer: "Give a balanced, specific answer supported by an example, ideally consistent with any reference checks.", difficulty: "easy" },
  { title: "Tell me about a time you had to persuade someone to see things your way.", modelAnswer: "Emphasize understanding their perspective first, then using data/framing that addressed their concerns.", difficulty: "medium" },
  { title: "Describe how you handle repetitive or mundane tasks that are still important.", modelAnswer: "Show professionalism and ownership; discuss any process improvements you introduced to reduce tedium.", difficulty: "easy" },
  { title: "Tell me about a time you had to say no to a request from a senior stakeholder.", modelAnswer: "Show respectful, well-reasoned pushback grounded in priorities/capacity, and how you offered alternatives.", difficulty: "hard" },
  { title: "How do you stay current with trends and developments in your field?", modelAnswer: "Name specific habits (communities, courses, projects) and how they've concretely influenced your work.", difficulty: "easy" },
  { title: "Describe a time you took a calculated risk. What was the outcome?", modelAnswer: "Explain the reasoning behind the risk, how you mitigated downside, and the actual result (success or lesson learned).", difficulty: "hard" },
];

function generateHR() {
  const companies = COMPANIES;
  const baseItems = HR_QUESTIONS.map((q, i) => ({
    type: "subjective",
    difficulty: q.difficulty,
    companyTags: companyTagsFor(i, companies, 2),
    title: q.title,
    modelAnswer: q.modelAnswer,
  }));
  return replicateAcrossCompanies(baseItems, 7500, companies);
}

module.exports = { generateHR };
