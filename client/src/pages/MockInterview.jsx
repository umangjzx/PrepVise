import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Confetti from "../components/Confetti";
import Icon from "../components/Icon";
import { SkeletonPage } from "../components/Skeleton";
import { DOMAINS } from "../constants";

const DIFFICULTIES = ["any", "easy", "medium", "hard"];
const COUNT_OPTIONS = [5, 10, 15];
const MODES = ["standard", "adaptive"];
const SECONDS_PER_QUESTION = 90;

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function MockInterview() {
  const { showToast } = useToast();
  const { refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const [domain, setDomain] = useState(searchParams.get("domain") || "");
  const [difficulty, setDifficulty] = useState("any");
  const [count, setCount] = useState(10);
  const [mode, setMode] = useState("standard");
  const [companyTag] = useState(searchParams.get("companyTag") || "");
  const [deckId] = useState(searchParams.get("deckId") || "");
  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [responses, setResponses] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [pendingNext, setPendingNext] = useState(null);
  const [aiGrading, setAiGrading] = useState({});
  const [manualOverride, setManualOverride] = useState({});
  const [aiExplaining, setAiExplaining] = useState({});
  const [aiExplanations, setAiExplanations] = useState({});
  const questionRefs = useRef({});
  const submitRef = useRef(() => {});

  async function runStart(payload) {
    setLoading(true);
    try {
      const res = await api.post("/attempts/start", payload);
      setAttemptId(res.data.attemptId);
      setResponses({});
      setPendingNext(null);

      if (res.data.mode === "adaptive") {
        setQuestions([res.data.question]);
        setSessionSeconds(res.data.totalQuestions * SECONDS_PER_QUESTION);
        setSecondsLeft(res.data.totalQuestions * SECONDS_PER_QUESTION);
      } else {
        setQuestions(res.data.questions);
        setSessionSeconds(res.data.questions.length * SECONDS_PER_QUESTION);
        setSecondsLeft(res.data.questions.length * SECONDS_PER_QUESTION);
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to start session", "error");
    } finally {
      setLoading(false);
    }
  }

  function startSession(e) {
    e.preventDefault();
    const payload = { domain, count, mode };
    if (difficulty !== "any") payload.difficulty = difficulty;
    if (companyTag) payload.companyTag = companyTag;
    runStart(payload);
  }

  useEffect(() => {
    if (deckId && !attemptId && !result) {
      runStart({ deckId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckId]);

  function setResponse(questionId, value, key) {
    setResponses((prev) => ({ ...prev, [questionId]: { ...prev[questionId], [key]: value } }));
  }

  async function submitSession() {
    setLoading(true);
    try {
      const answers = questions.map((q) => ({
        question: q._id,
        selectedOptionIndex: responses[q._id]?.selectedOptionIndex,
        subjectiveResponse: responses[q._id]?.subjectiveResponse,
      }));
      const res = await api.post(`/attempts/${attemptId}/submit`, { answers });
      setResult(res.data);
      (res.data.newAchievements || []).forEach((a) => showToast(`🏆 Achievement unlocked: ${a.label}`, "success"));
      refreshUser();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to submit session", "error");
    } finally {
      setLoading(false);
    }
  }

  async function submitAdaptiveAnswer() {
    const current = questions[questions.length - 1];
    setLoading(true);
    try {
      const answer = {
        selectedOptionIndex: responses[current._id]?.selectedOptionIndex,
        subjectiveResponse: responses[current._id]?.subjectiveResponse,
      };
      const res = await api.post(`/attempts/${attemptId}/next`, { answer });
      if (res.data.done) {
        setResult(res.data);
        (res.data.newAchievements || []).forEach((a) => showToast(`🏆 Achievement unlocked: ${a.label}`, "success"));
        refreshUser();
      } else {
        setPendingNext(res.data);
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to submit answer", "error");
    } finally {
      setLoading(false);
    }
  }

  async function selfRate(questionId, isCorrect) {
    try {
      const res = await api.patch(`/attempts/${result.attempt._id}/answers/${questionId}/self-rate`, { isCorrect });
      setResult((r) => ({ ...r, attempt: res.data.attempt }));
      setManualOverride((m) => ({ ...m, [questionId]: false }));
      (res.data.newAchievements || []).forEach((a) => showToast(`🏆 Achievement unlocked: ${a.label}`, "success"));
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save rating", "error");
    }
  }

  async function aiGrade(questionId) {
    setAiGrading((g) => ({ ...g, [questionId]: true }));
    try {
      const res = await api.post(
        `/attempts/${result.attempt._id}/answers/${questionId}/ai-grade`,
        {},
        { timeout: 30000 }
      );
      setResult((r) => ({ ...r, attempt: res.data.attempt }));
      (res.data.newAchievements || []).forEach((a) => showToast(`🏆 Achievement unlocked: ${a.label}`, "success"));
    } catch (err) {
      showToast(err.response?.data?.message || "AI grading failed", "error");
    } finally {
      setAiGrading((g) => ({ ...g, [questionId]: false }));
    }
  }

  async function aiExplain(questionId, userAnswer) {
    setAiExplaining((g) => ({ ...g, [questionId]: true }));
    try {
      const res = await api.post(
        `/questions/${questionId}/ai-explain`,
        { userAnswer },
        { timeout: 30000 }
      );
      setAiExplanations((e) => ({ ...e, [questionId]: res.data.explanation }));
    } catch (err) {
      showToast(err.response?.data?.message || "AI explanation failed", "error");
    } finally {
      setAiExplaining((g) => ({ ...g, [questionId]: false }));
    }
  }

  function continueAdaptive() {
    setQuestions((prev) => [...prev, pendingNext.nextQuestion]);
    setPendingNext(null);
  }

  async function handleAdaptiveTimeout() {
    try {
      const res = await api.get(`/attempts/${attemptId}`);
      const attempt = res.data;
      const modelAnswers = {};
      const answeredQuestions = [];
      attempt.answers.forEach((a) => {
        if (a.question) {
          modelAnswers[a.question._id] = {
            correctOptionIndex: a.question.correctOptionIndex,
            modelAnswer: a.question.modelAnswer,
          };
          answeredQuestions.push(a.question);
        }
      });
      const correctCount = attempt.answers.filter((a) => a.isCorrect).length;
      const score = attempt.answers.length ? Math.round((correctCount / attempt.answers.length) * 100) : 0;
      setQuestions(answeredQuestions);
      setResult({ attempt: { ...attempt, score, answers: attempt.answers.map((a) => ({ ...a, question: a.question?._id })) }, modelAnswers });
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to end session", "error");
    }
  }

  submitRef.current = mode === "adaptive" ? handleAdaptiveTimeout : submitSession;

  useEffect(() => {
    if (!attemptId || result) return;
    if (secondsLeft <= 0) {
      // If a manual submit is already in flight, don't fire a second, overlapping
      // one — once it resolves and `loading` flips back to false, this effect
      // re-runs (loading is a dependency below) and will end the session then.
      if (loading) return;
      showToast("Time's up! Ending your session.", "info");
      submitRef.current();
      return;
    }
    const t = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, attemptId, result, loading]);

  function resetSession() {
    setAttemptId(null);
    setQuestions([]);
    setResponses({});
    setResult(null);
    setDomain("");
    setPendingNext(null);
    setMode("standard");
  }

  const answeredCount = useMemo(
    () =>
      questions.filter((q) => {
        const r = responses[q._id];
        return r && (r.selectedOptionIndex !== undefined || (r.subjectiveResponse || "").trim());
      }).length,
    [questions, responses]
  );

  const timeRatio = sessionSeconds ? secondsLeft / sessionSeconds : 1;
  const timerClass = timeRatio < 0.15 ? "timer-pill danger" : timeRatio < 0.35 ? "timer-pill warn" : "timer-pill";

  function scrollToQuestion(id) {
    questionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  if (result) {
    const score = result.attempt.score;
    const gaugeColor = score >= 70 ? "var(--success)" : score >= 40 ? "var(--warning)" : "var(--danger)";
    return (
      <div className="page">
        {score >= 70 && <Confetti />}
        <p className="page-eyebrow">Session Complete</p>
        <h1>{domain} Results</h1>
        <div className="glass-panel score-gauge-wrap" style={{ margin: "1.5rem 0" }}>
          <div
            style={{
              width: 140,
              height: 140,
              borderRadius: "50%",
              background: `conic-gradient(${gaugeColor} ${score * 3.6}deg, rgba(255,255,255,0.06) 0deg)`,
              display: "grid",
              placeItems: "center",
            }}
          >
            <div
              style={{
                width: 108,
                height: 108,
                borderRadius: "50%",
                background: "var(--bg-deep)",
                display: "grid",
                placeItems: "center",
              }}
            >
              <div className="score-gauge-value">{score}%</div>
            </div>
          </div>
          <span className="score-gauge-label">
            {score >= 70 ? "Strong performance" : score >= 40 ? "Solid effort — keep practicing" : "Review and try again"}
          </span>
        </div>
        <ul className="question-list">
          {questions.map((q) => {
            const answer = result.attempt.answers.find((a) => a.question === q._id);
            const model = result.modelAnswers[q._id];
            return (
              <li key={q._id} className="glass-panel question-item">
                <p className="question-title" style={{ marginBottom: "0.5rem" }}>
                  {q.title}
                </p>
                {q.type === "mcq" ? (
                  <>
                    <p className={answer?.isCorrect ? "correct" : "incorrect"}>
                      Your answer: {q.options[responses[q._id]?.selectedOptionIndex] ?? "No answer"}{" "}
                      {answer?.isCorrect ? "✓" : `✗ (Correct: ${q.options[model.correctOptionIndex]})`}
                    </p>
                    {!answer?.isCorrect &&
                      (aiExplanations[q._id] ? (
                        <p className="explanation">✨ {aiExplanations[q._id]}</p>
                      ) : (
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ marginTop: "0.5rem" }}
                          disabled={aiExplaining[q._id]}
                          onClick={() => aiExplain(q._id, responses[q._id]?.selectedOptionIndex)}
                        >
                          {aiExplaining[q._id] ? "Explaining..." : "✨ Explain why"}
                        </button>
                      ))}
                  </>
                ) : (
                  <>
                    <p>Your answer: {responses[q._id]?.subjectiveResponse || "No answer"}</p>
                    <p className="explanation">Model answer: {model.modelAnswer}</p>
                    {answer?.selfRated && !manualOverride[q._id] ? (
                      <div style={{ marginTop: "0.4rem" }}>
                        <p className={answer.isCorrect ? "correct" : "incorrect"}>
                          {answer.gradedBy === "ai" ? "✨ AI graded" : "Self-rated"}:{" "}
                          {answer.isCorrect ? "✓ Correct" : "✗ Incorrect"}
                        </p>
                        {answer.feedback && <p className="explanation">{answer.feedback}</p>}
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ marginTop: "0.5rem" }}
                          onClick={() => setManualOverride((m) => ({ ...m, [q._id]: true }))}
                        >
                          Rate differently
                        </button>
                      </div>
                    ) : (
                      result.attempt.completedAt && (
                        <div className="admin-form-actions" style={{ marginTop: "0.5rem" }}>
                          <span className="page-sub" style={{ alignSelf: "center" }}>
                            Rate your answer:
                          </span>
                          <button
                            className="btn btn-primary btn-sm"
                            disabled={aiGrading[q._id]}
                            onClick={() => aiGrade(q._id)}
                          >
                            {aiGrading[q._id] ? "Grading..." : "✨ AI Grade"}
                          </button>
                          <button className="btn btn-ghost btn-sm" onClick={() => selfRate(q._id, true)}>
                            Mark Correct
                          </button>
                          <button className="btn btn-ghost btn-sm" onClick={() => selfRate(q._id, false)}>
                            Mark Incorrect
                          </button>
                        </div>
                      )
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <button className="btn btn-primary" style={{ marginTop: "1.25rem" }} onClick={resetSession}>
          Start Another Session
        </button>
      </div>
    );
  }

  if (attemptId && mode === "adaptive") {
    const current = questions[questions.length - 1];
    return (
      <div className="page">
        <div className="interview-top-row">
          <div>
            <p className="page-eyebrow">Adaptive · In Progress</p>
            <h1>{domain} Mock Interview</h1>
          </div>
          <span className={timerClass}>⏱ {formatTime(secondsLeft)}</span>
        </div>
        <div className="interview-progress-bar">
          <div className="interview-progress-fill" style={{ width: `${(questions.length / (sessionSeconds / SECONDS_PER_QUESTION)) * 100}%` }} />
        </div>
        <p className="page-sub" style={{ marginBottom: "1rem" }}>
          Question {questions.length} of {Math.round(sessionSeconds / SECONDS_PER_QUESTION)} · Difficulty:{" "}
          <span className={`badge badge-${current.difficulty}`}>{current.difficulty}</span>
        </p>

        <div className="glass-panel question-item" style={{ maxWidth: 640, margin: "0 auto" }}>
          {pendingNext ? (
            <div style={{ textAlign: "center", padding: "1rem 0" }}>
              <p style={{ fontSize: "1.4rem", fontWeight: 700 }} className={pendingNext.isCorrect ? "correct" : "incorrect"}>
                {pendingNext.isCorrect ? "✓ Correct!" : "✗ Not quite"}
              </p>
              <p className="page-sub" style={{ margin: "0.5rem 0 1.25rem" }}>
                Next question difficulty: <strong>{pendingNext.currentDifficulty}</strong>
              </p>
              <button className="btn btn-primary" onClick={continueAdaptive}>
                Continue
              </button>
            </div>
          ) : (
            <>
              <p className="question-title" style={{ marginBottom: "0.75rem" }}>
                {current.title}
              </p>
              {current.type === "mcq" ? (
                <div className="option-group">
                  {current.options.map((opt, i) => (
                    <label
                      key={i}
                      className={
                        responses[current._id]?.selectedOptionIndex === i ? "option-label selected" : "option-label"
                      }
                    >
                      <input
                        type="radio"
                        name={current._id}
                        checked={responses[current._id]?.selectedOptionIndex === i}
                        onChange={() => setResponse(current._id, i, "selectedOptionIndex")}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  rows={3}
                  value={responses[current._id]?.subjectiveResponse || ""}
                  onChange={(e) => setResponse(current._id, e.target.value, "subjectiveResponse")}
                  placeholder="Type your answer..."
                />
              )}
              <button
                className="btn btn-primary"
                style={{ marginTop: "1.25rem" }}
                onClick={submitAdaptiveAnswer}
                disabled={loading}
              >
                {loading ? "Checking..." : "Submit Answer"}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (attemptId) {
    return (
      <div className="page">
        <div className="interview-top-row">
          <div>
            <p className="page-eyebrow">In Progress</p>
            <h1>{domain} Mock Interview</h1>
          </div>
          <span className={timerClass}>⏱ {formatTime(secondsLeft)}</span>
        </div>
        <div className="interview-progress-bar">
          <div
            className="interview-progress-fill"
            style={{ width: `${(answeredCount / questions.length) * 100}%` }}
          />
        </div>
        <p className="page-sub" style={{ marginBottom: "1rem" }}>
          {answeredCount} of {questions.length} answered
        </p>
        <div className="question-nav">
          {questions.map((q, idx) => {
            const answered = !!(
              responses[q._id] &&
              (responses[q._id].selectedOptionIndex !== undefined || (responses[q._id].subjectiveResponse || "").trim())
            );
            return (
              <button
                key={q._id}
                type="button"
                className={`question-dot${answered ? " answered" : ""}`}
                onClick={() => scrollToQuestion(q._id)}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <ul className="question-list">
          {questions.map((q, idx) => (
            <li
              key={q._id}
              ref={(el) => (questionRefs.current[q._id] = el)}
              className="glass-panel question-item"
            >
              <p className="question-title" style={{ marginBottom: "0.4rem" }}>
                {idx + 1}. {q.title}
              </p>
              {q.type === "mcq" ? (
                <div className="option-group">
                  {q.options.map((opt, i) => (
                    <label
                      key={i}
                      className={
                        responses[q._id]?.selectedOptionIndex === i ? "option-label selected" : "option-label"
                      }
                    >
                      <input
                        type="radio"
                        name={q._id}
                        checked={responses[q._id]?.selectedOptionIndex === i}
                        onChange={() => setResponse(q._id, i, "selectedOptionIndex")}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  rows={3}
                  value={responses[q._id]?.subjectiveResponse || ""}
                  onChange={(e) => setResponse(q._id, e.target.value, "subjectiveResponse")}
                  placeholder="Type your answer..."
                />
              )}
            </li>
          ))}
        </ul>
        <button className="btn btn-primary" style={{ marginTop: "1.25rem" }} onClick={submitSession} disabled={loading}>
          {loading ? "Submitting..." : "Submit Session"}
        </button>
      </div>
    );
  }

  if (deckId) {
    return <SkeletonPage />;
  }

  return (
    <div className="page">
      <p className="page-eyebrow">Practice</p>
      <div className="page-heading-row">
        <h1>Start a Mock Interview</h1>
      </div>
      <form className="auth-form glass-panel" style={{ maxWidth: 460, padding: "1.75rem" }} onSubmit={startSession}>
        {companyTag && (
          <p className="page-sub" style={{ margin: 0 }}>
            <Icon name="briefcase" size={13} /> Targeting <strong>{companyTag}</strong> questions
          </p>
        )}
        <label>
          Domain
          <select value={domain} onChange={(e) => setDomain(e.target.value)} required>
            <option value="">Select a domain</option>
            {DOMAINS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mode
          <div className="segmented">
            {MODES.map((m) => (
              <button
                type="button"
                key={m}
                className={mode === m ? "segmented-btn active" : "segmented-btn"}
                onClick={() => setMode(m)}
              >
                {m}
              </button>
            ))}
          </div>
        </label>
        <label>
          {mode === "adaptive" ? "Starting Difficulty" : "Difficulty"}
          <div className="segmented">
            {DIFFICULTIES.map((d) => (
              <button
                type="button"
                key={d}
                className={difficulty === d ? "segmented-btn active" : "segmented-btn"}
                onClick={() => setDifficulty(d)}
              >
                {d}
              </button>
            ))}
          </div>
        </label>
        <label>
          Number of Questions
          <div className="segmented">
            {COUNT_OPTIONS.map((c) => (
              <button
                type="button"
                key={c}
                className={count === c ? "segmented-btn active" : "segmented-btn"}
                onClick={() => setCount(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </label>
        <p className="page-sub" style={{ margin: 0 }}>
          {mode === "adaptive"
            ? "Difficulty rises after 3 correct in a row and drops after 2 wrong in a row."
            : `${SECONDS_PER_QUESTION}s per question · auto-submits when time runs out`}
        </p>
        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? "Starting..." : "Start Session"}
        </button>
      </form>
    </div>
  );
}
