import { useState, useEffect, useRef } from "react";
import {
  Shield, Code2, BookOpen, Wrench, CheckCircle2,
  Upload, Download, Copy, Trash2, Play, AlertTriangle,
  LayoutDashboard, Sparkles, ArrowRight, History, ExternalLink,
  RefreshCw, ChevronRight, Info, Trophy, Flame, Zap,
  MessageSquare, Send, X, Search, GitCompare, Printer, HelpCircle, Sun, Moon
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid
} from "recharts";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV &bull; "http://127.0.0.1:8000" : "");
const HISTORY_KEY = "skillguard_ai_history_v1";
const LEARNING_KEY = "skillguard_learning_v1";

const SAMPLE_SNIPPETS = {
  Python: `import sqlite3

def authenticate_user(username, password):
    conn = sqlite3.connect("users.db")
    cursor = conn.cursor()
    query = f"SELECT * FROM users WHERE username = '{username}' AND password = '{password}'"
    cursor.execute(query)
    return cursor.fetchone()
`,
  JavaScript: `import React from "react";

export function CommentBox({ rawHtml }) {
  const api_key = "sk_live_hardcoded_secret_token_9988";
  return <div dangerouslySetInnerHTML={{ __html: rawHtml }} />;
}
`,
  Java: `import java.sql.*;

public class UserRepo {
    public ResultSet findUser(Connection conn, String userId) throws SQLException {
        Statement stmt = conn.createStatement();
        return stmt.executeQuery("SELECT * FROM accounts WHERE id = '" + userId + "'");
    }
}
`,
  "C++": `#include <cstring>
#include <iostream>

void copyInput(const char* userInput) {
    char buffer[16];
    strcpy(buffer, userInput);
    std::cout << buffer << std::endl;
}
`
};

const DAILY_CHALLENGES = [
  {
    id: "dc-1",
    difficulty: "Beginner",
    xp: 50,
    language: "Python",
    title: "Spot the SQL Injection Trap",
    snippet: `cursor.execute(f"DELETE FROM orders WHERE order_id = '{user_input}'")`,
    question: "What happens if an attacker enters `' OR '1'='1` as `user_input`?",
    options: [
      "Only order ID 1 is deleted",
      "A syntax error safely blocks the query",
      "The WHERE condition becomes always true and deletes every order in the table",
      "SQLite automatically escapes single quotes inside f-strings"
    ],
    correctIndex: 2,
    hint: "Look at how f-strings paste raw text directly inside the single quotes of the SQL command.",
    explanation: "Because f-strings interpolate raw text before SQL parsing, `' OR '1'='1` closes the string literal and makes the WHERE clause true for every row. Use parameterized queries (`WHERE order_id = ?`) instead."
  },
  {
    id: "dc-2",
    difficulty: "Intermediate",
    xp: 75,
    language: "JavaScript",
    title: "DOM XSS in React Components",
    snippet: `<div dangerouslySetInnerHTML={{ __html: userBio }} />`,
    question: "Which payload inside `userBio` can execute arbitrary JavaScript in a visitor's browser?",
    options: [
      "`Hello <b>world</b>`",
      "`<img src=x onerror=alert(document.cookie)>`",
      "`{alert('xss')}`",
      "`SELECT * FROM users`"
    ],
    correctIndex: 1,
    hint: "Browsers execute inline event handlers like `onerror` when an image fails to load.",
    explanation: "Modern browsers block `<script>` tags inserted via innerHTML, but inline event attributes like `<img src=x onerror=...>` execute immediately unless sanitized with DOMPurify."
  },
  {
    id: "dc-3",
    difficulty: "Beginner",
    xp: 50,
    language: "Python",
    title: "Unsafe Deserialization & Dynamic Execution",
    snippet: `user_config = eval(request.args.get("settings"))`,
    question: "Why is `eval()` dangerous on untrusted web request parameters?",
    options: [
      "It slows down JSON parsing by 10%",
      "It executes arbitrary Python expressions such as `__import__('os').system('rm -rf ...')`",
      "It only works on integers",
      "It exposes the database password in the URL"
    ],
    correctIndex: 1,
    hint: "Unlike `json.loads()`, `eval()` runs full Python bytecode.",
    explanation: "`eval()` evaluates any valid Python expression, giving attackers full remote code execution. Always use `json.loads()` or `ast.literal_eval()` for data parsing."
  }
];

const ACHIEVEMENTS_META = [
  { id: "first_review", title: "First Code Review", desc: "Complete your first code security scan", xp: 40 },
  { id: "vuln_hunter", title: "Vulnerability Hunter", desc: "Detect 5 or more total vulnerabilities", xp: 60 },
  { id: "security_beginner", title: "Security Beginner", desc: "Complete your first security quiz or daily challenge", xp: 50 },
  { id: "fix_master", title: "Fix Master", desc: "Generate AI fixes for 3 code reviews", xp: 75 },
  { id: "perfect_verification", title: "Perfect Verification", desc: "Score 100% on a vulnerability verification quiz", xp: 100 },
];

const SEVERITY_COLORS = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#38bdf8",
};

// Subtle Cybersecurity & AI SVG Illustrations
function CyberShieldGraphic() {
  return (
    <svg width="76" height="76" viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <circle cx="40" cy="40" r="36" stroke="url(#sgGrad)" strokeWidth="1.5" strokeDasharray="4 4" />
      <path d="M40 14L60 22V39C60 52.5 51.5 64.5 40 68C28.5 64.5 20 52.5 20 39V22L40 14Z" fill="rgba(59,130,246,0.14)" stroke="#60a5fa" strokeWidth="2" />
      <path d="M33 40L38 45L48 34" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <defs>
        <linearGradient id="sgGrad" x1="0" y1="0" x2="80" y2="80">
          <stop stopColor="#3b82f6" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function EmptyRadarGraphic() {
  return (
    <svg width="84" height="84" viewBox="0 0 84 84" fill="none" aria-hidden="true">
      <circle cx="42" cy="42" r="34" stroke="#1e293b" strokeWidth="2" />
      <circle cx="42" cy="42" r="22" stroke="#334155" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="42" cy="42" r="10" fill="rgba(99,102,241,0.2)" stroke="#818cf8" strokeWidth="1.5" />
      <line x1="42" y1="42" x2="66" y2="22" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  // Theme: dark | light
  const [theme, setTheme] = useState(() => localStorage.getItem("skillguard_theme") || "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("skillguard_theme", theme);
  }, [theme]);

  // Navigation: landing | dashboard | workspace | history
  const [page, setPage] = useState("landing");

  // Backend health
  const [backendStatus, setBackendStatus] = useState({
    online: false,
    geminiConfigured: false,
    engineMode: "Checking server...",
  });

  // Persistent History (localStorage)
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }, [history]);

  // Persistent Developer Learning Progress
  const [learning, setLearning] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LEARNING_KEY) || "null");
      if (saved) return saved;
    } catch {}
    return {
      xp: 0,
      quizzesCompleted: 0,
      fixesGenerated: 0,
      conceptsMastered: [],
      streakDays: 0,
      lastActiveDate: null,
      unlockedAchievements: [],
      completedDailyIds: [],
    };
  });

  useEffect(() => {
    localStorage.setItem(LEARNING_KEY, JSON.stringify(learning));
  }, [learning]);

  const recordLearningActivity = ({ xpGain = 0, newConcept = null, quizCompleted = false, perfectQuiz = false, fixGenerated = false, dailyId = null, totalReviews = history.length, totalVulnsCount = 0 }) => {
    setLearning((prev) => {
      const today = new Date().toISOString().slice(0, 10);
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      let streak = prev.streakDays || 0;
      if (prev.lastActiveDate !== today) {
        streak = prev.lastActiveDate === yesterday &bull; streak + 1 : 1;
      }

      const concepts = newConcept && !prev.conceptsMastered.includes(newConcept)
        &bull; [...prev.conceptsMastered, newConcept]
        : prev.conceptsMastered;

      const nextQuizzes = prev.quizzesCompleted + (quizCompleted &bull; 1 : 0);
      const nextFixes = prev.fixesGenerated + (fixGenerated &bull; 1 : 0);
      const nextDaily = dailyId && !prev.completedDailyIds.includes(dailyId)
        &bull; [...prev.completedDailyIds, dailyId]
        : prev.completedDailyIds;

      const unlocked = new Set(prev.unlockedAchievements);
      let bonusXp = 0;

      const tryUnlock = (id, cond) => {
        if (cond && !unlocked.has(id)) {
          unlocked.add(id);
          const meta = ACHIEVEMENTS_META.find((a) => a.id === id);
          if (meta) bonusXp += meta.xp;
        }
      };

      tryUnlock("first_review", totalReviews >= 1);
      tryUnlock("vuln_hunter", totalVulnsCount >= 5);
      tryUnlock("security_beginner", nextQuizzes >= 1 || nextDaily.length >= 1);
      tryUnlock("fix_master", nextFixes >= 3);
      tryUnlock("perfect_verification", perfectQuiz);

      return {
        ...prev,
        xp: prev.xp + xpGain + bonusXp,
        quizzesCompleted: nextQuizzes,
        fixesGenerated: nextFixes,
        conceptsMastered: concepts,
        streakDays: streak,
        lastActiveDate: today,
        unlockedAchievements: Array.from(unlocked),
        completedDailyIds: nextDaily,
      };
    });
  };

  // Dashboard Interactive Filter States
  const [chartDateFilter, setChartDateFilter] = useState("all"); // 7d | 30d | all
  const [compareIds, setCompareIds] = useState([]);

  // Daily Security Challenge State
  const dayIndex = Math.floor(Date.now() / 86400000) % DAILY_CHALLENGES.length;
  const [challengeIdx, setChallengeIdx] = useState(dayIndex);
  const activeChallenge = DAILY_CHALLENGES[challengeIdx];
  const [challengeChoice, setChallengeChoice] = useState(null);
  const [challengeSubmitted, setChallengeSubmitted] = useState(false);
  const [showChallengeHint, setShowChallengeHint] = useState(false);

  // Floating AI Mentor Chat State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I'm your SkillGuard AI Mentor. Ask me to explain any detected vulnerability, walk through your code line by line, or give you a practice security question!"
    }
  ]);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatOpen]);

  // Workspace State
  const [projectName, setProjectName] = useState("AuthService.py");
  const [language, setLanguage] = useState("Auto");
  const [code, setCode] = useState(SAMPLE_SNIPPETS.Python);
  const [errorBanner, setErrorBanner] = useState("");
  const [toast, setToast] = useState("");
  const fileInputRef = useRef(null);

  // Analysis & Sub-tabs
  const [analyzing, setAnalyzing] = useState(false);
  const [currentRecordId, setCurrentRecordId] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [workspaceTab, setWorkspaceTab] = useState("issues"); // issues | beginner | fix | quiz | ground
  const [severityFilter, setSeverityFilter] = useState("All");
  const [selectedIssueIdx, setSelectedIssueIdx] = useState(0);

  // Fix & Diff State
  const [fixing, setFixing] = useState(false);
  const [fixResult, setFixResult] = useState(null);

  // MCQ Quiz State
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizData, setQuizData] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // History & Reports Filters
  const [historySearch, setHistorySearch] = useState("");
  const [historyLangFilter, setHistoryLangFilter] = useState("All");
  const [historySevFilter, setHistorySevFilter] = useState("All");
  const [historySort, setHistorySort] = useState("newest"); // newest | oldest | score_desc | score_asc

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((r) => r.json())
      .then((d) =>
        setBackendStatus({
          online: true,
          geminiConfigured: Boolean(d.gemini_configured),
          engineMode: d.engine_mode || "Online",
        })
      )
      .catch(() =>
        setBackendStatus({
          online: false,
          geminiConfigured: false,
          engineMode: "Backend Offline",
        })
      );
  }, []);

  // File Upload Handler
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedExt = [".py", ".js", ".jsx", ".ts", ".tsx", ".java", ".cpp", ".c", ".h"];
    const ext = "." + file.name.split(".").pop().toLowerCase();
    if (!allowedExt.includes(ext)) {
      setErrorBanner(`Unsupported file type (${ext}). Upload Python, JavaScript/TypeScript, Java, or C++ source files.`);
      return;
    }
    if (file.size > 200 * 1024) {
      setErrorBanner("File size exceeds the 200 KB safety limit.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setErrorBanner("");
      setProjectName(file.name);
      setCode(String(ev.target?.result || ""));
      setLanguage("Auto");
      setAnalysis(null);
      setFixResult(null);
      setQuizData(null);
      notify(`Loaded file: ${file.name}`);
    };
    reader.readAsText(file);
  };

  // Run Analysis
  const handleAnalyze = async () => {
    setErrorBanner("");
    if (!code.trim()) {
      setErrorBanner("Code input is empty. Paste code or upload a source file before running analysis.");
      return;
    }
    setAnalyzing(true);
    setAnalysis(null);
    setFixResult(null);
    setQuizData(null);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setSelectedIssueIdx(0);

    try {
      const res = await fetch(`${API_BASE}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          language,
          project_name: projectName || "Untitled Project",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || `Server returned ${res.status}`);
      }
      setAnalysis(data);
      setWorkspaceTab("issues");
      setSeverityFilter("All");

      const recId = `scan-${Date.now()}`;
      setCurrentRecordId(recId);
      const newRecord = {
        id: recId,
        timestamp: Date.now(),
        projectName: projectName || "Untitled Project",
        language: data.detected_language,
        date: new Date().toLocaleString(),
        code,
        analysis: data,
        fixResult: null,
        resolvedCount: 0,
        understandingVerified: false,
      };
      const updatedHistory = [newRecord, ...history];
      setHistory(updatedHistory);

      const newTotalVulns = updatedHistory.reduce(
        (acc, h) => acc + (h.analysis?.issues?.length || 0),
        0
      );
      recordLearningActivity({
        xpGain: 30,
        totalReviews: updatedHistory.length,
        totalVulnsCount: newTotalVulns,
      });

      notify(`Analysis complete (${data.detected_language}) +30 XP`);
    } catch (err) {
      setErrorBanner(err.message || "Analysis could not be completed. Check backend connection.");
    } finally {
      setAnalyzing(false);
    }
  };

  // Generate AI Fix
  const handleGenerateFix = async () => {
    if (!analysis) return;
    setErrorBanner("");
    setFixing(true);
    try {
      const res = await fetch(`${API_BASE}/api/fix`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          language: analysis.detected_language,
          issues: analysis.issues,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Fix generation failed");
      setFixResult(data);
      setWorkspaceTab("fix");
      if (currentRecordId) {
        setHistory((prev) =>
          prev.map((h) =>
            h.id === currentRecordId
              &bull; { ...h, fixResult: data, resolvedCount: analysis.issues.length }
              : h
          )
        );
      }
      recordLearningActivity({ xpGain: 25, fixGenerated: true });
      notify("Suggested fix generated (+25 XP) &bull; review carefully before applying.");
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setFixing(false);
    }
  };

  // Generate 3-5 MCQ Quiz
  const handleGenerateQuiz = async (issueObj) => {
    const targetIssue = issueObj || analysis?.issues?.[selectedIssueIdx];
    if (!targetIssue) return;
    setErrorBanner("");
    setLoadingQuiz(true);
    setQuizData(null);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setWorkspaceTab("quiz");

    try {
      const res = await fetch(`${API_BASE}/api/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          language: analysis.detected_language,
          issue_title: targetIssue.title,
          issue_explanation: targetIssue.explanation,
          recommended_solution: targetIssue.recommended_solution,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Could not generate quiz");
      setQuizData(data);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!quizData?.questions?.length) return;
    setQuizSubmitted(true);
    const correctCount = quizData.questions.filter(
      (q, idx) => selectedAnswers[idx] === q.correct_option_index
    ).length;
    const pct = Math.round((correctCount / quizData.questions.length) * 100);
    const concept = analysis?.issues?.[selectedIssueIdx]?.beginner_guide?.concept_to_understand || null;

    if (pct >= 75) {
      if (currentRecordId) {
        setHistory((prev) =>
          prev.map((h) =>
            h.id === currentRecordId &bull; { ...h, understandingVerified: true } : h
          )
        );
      }
      recordLearningActivity({
        xpGain: pct === 100 &bull; 80 : 50,
        newConcept: concept,
        quizCompleted: true,
        perfectQuiz: pct === 100,
      });
      notify(`Understanding Verified! (${pct}%) +${pct === 100 &bull; 80 : 50} XP`);
    } else {
      recordLearningActivity({ xpGain: 15, quizCompleted: true });
      notify("Quiz submitted (+15 XP). Review explanations and retry to verify mastery.");
    }
  };

  // Floating AI Mentor Chat Send Handler
  const handleSendChat = async (overrideMsg) => {
    const text = (overrideMsg ?? chatInput).trim();
    if (!text || chatLoading) return;
    const nextMsgs = [...chatMessages, { role: "user", content: text }];
    setChatMessages(nextMsgs);
    if (!overrideMsg) setChatInput("");
    setChatLoading(true);

    const issuesSummary = analysis?.issues?.length
      &bull; analysis.issues.map((i) => `- [${i.severity}] Line ${i.line_number || "?"}: ${i.title} (${i.cwe_id || "General"})`).join("\n")
      : "";

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          code,
          language: analysis?.detected_language || language,
          project_name: projectName,
          issues_summary: issuesSummary,
          chat_history: nextMsgs.slice(-6),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "AI Mentor error");
      setChatMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Unable to reach AI Mentor: ${err.message}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Download Markdown & Printable PDF Report helpers
  const downloadTextFile = (filename, content) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildMarkdownReport = (recAnalysis, recProject, recCode, recFix, verified) => {
    const lines = [
      `# SkillGuard AI &bull; Code Security & Learning Report`,
      `**Project:** ${recProject}`,
      `**Detected Language:** ${recAnalysis.detected_language}`,
      `**Overall Score:** ${recAnalysis.overall_score}/100`,
      `**Engine Status:** ${recAnalysis.ai_analysis_status}`,
      `**Knowledge Verification Status:** ${verified &bull; "Understanding Verified" : "Learning in Progress"}`,
      ``,
      `> *Disclaimer: ${recAnalysis.disclaimer}*`,
      ``,
      `## Executive Summary`,
      recAnalysis.summary,
      ``,
      `## Findings (${recAnalysis.issues.length})`,
    ];
    recAnalysis.issues.forEach((iss, i) => {
      lines.push(
        `### ${i + 1}. [${iss.severity}] ${iss.title} ${iss.cwe_id &bull; `(${iss.cwe_id})` : ""}`,
        `- **Line:** ${iss.line_number || "N/A"} | **Source:** ${iss.detection_source} (${iss.confidence})`,
        `- **Explanation:** ${iss.explanation}`,
        `- **Why It Matters:** ${iss.why_it_matters}`,
        `- **Recommended Solution:** ${iss.recommended_solution}`,
        iss.reference &bull; `- **Reference:** [${iss.reference.title}](${iss.reference.url})` : "",
        ``
      );
    });
    if (recFix?.fixed_code) {
      lines.push(`## Suggested Corrected Code`, "```", recFix.fixed_code, "```");
    }
    return lines.join("\n");
  };

  const exportPdfReport = (recAnalysis, recProject, recFix, verified) => {
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) {
      notify("Please allow pop-ups to generate the printable PDF report.");
      return;
    }
    const issuesHtml = recAnalysis.issues
      .map(
        (iss, i) => `
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:12px;">
          <strong>${i + 1}. [${iss.severity}] ${iss.title} ${iss.cwe_id &bull; `(${iss.cwe_id})` : ""} &bull; Line ${iss.line_number || "N/A"}</strong>
          <p style="margin:6px 0;font-size:13px;">${iss.explanation}</p>
          <p style="margin:4px 0;font-size:12px;color:#0f172a;"><strong>Recommended Fix:</strong> ${iss.recommended_solution}</p>
        </div>`
      )
      .join("");
    win.document.write(`
      <html>
        <head><title>${recProject} &bull; SkillGuard AI Report</title></head>
        <body style="font-family:system-ui,sans-serif;padding:32px;color:#0f172a;line-height:1.5;">
          <h1>SkillGuard AI &bull; Security & Learning Audit Report</h1>
          <p><strong>Project:</strong> ${recProject} | <strong>Language:</strong> ${recAnalysis.detected_language} | <strong>Score:</strong> ${recAnalysis.overall_score}/100 | <strong>Verification:</strong> ${verified &bull; "Verified" : "In Progress"}</p>
          <p style="background:#f1f5f9;padding:10px;border-radius:6px;font-size:13px;">${recAnalysis.summary}</p>
          <h2>Detected Findings (${recAnalysis.issues.length})</h2>
          ${issuesHtml}
          ${recFix?.fixed_code &bull; `<h2>Suggested Corrected Code</h2><pre style="background:#0f172a;color:#f8fafc;padding:14px;border-radius:8px;font-size:12px;overflow-x:auto;">${recFix.fixed_code.replace(/</g, "&lt;")}</pre>` : ""}
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  // Real Dashboard Computations
  const totalProjects = history.length;
  const totalVulns = history.reduce((acc, h) => acc + (h.analysis?.issues?.length || 0), 0);
  const criticalVulns = history.reduce(
    (acc, h) =>
      acc + (h.analysis?.issues?.filter((i) => i.severity === "Critical").length || 0),
    0
  );
  const resolvedIssues = history.reduce((acc, h) => acc + (h.resolvedCount || 0), 0);

  const severityCounts = ["Critical", "High", "Medium", "Low"].map((sev) => ({
    name: sev,
    count: history.reduce(
      (acc, h) =>
        acc + (h.analysis?.issues?.filter((i) => i.severity === sev).length || 0),
      0
    ),
  }));

  const nowMs = Date.now();
  const filteredHistoryForChart = history.filter((h) => {
    if (!h.timestamp || chartDateFilter === "all") return true;
    const days = chartDateFilter === "7d" &bull; 7 : 30;
    return nowMs - h.timestamp <= days * 86400000;
  });

  const scoreTrendData = [...filteredHistoryForChart]
    .slice(0, 10)
    .reverse()
    .map((h, idx) => ({
      name: h.projectName.slice(0, 12) || `Run ${idx + 1}`,
      score: h.analysis?.overall_score || 0,
      vulns: h.analysis?.issues?.length || 0,
      resolved: h.resolvedCount || 0,
    }));

  // Developer Level Calculation
  const devLevel = Math.floor(learning.xp / 150) + 1;
  const xpInCurrentLevel = learning.xp % 150;
  const levelProgressPct = Math.round((xpInCurrentLevel / 150) * 100);

  // Navigate from Dashboard Stat or Donut Slice to Filtered Findings
  const jumpToFilteredFindings = (targetSev = "All") => {
    if (analysis) {
      setSeverityFilter(targetSev);
      setWorkspaceTab("issues");
      setPage("workspace");
      return;
    }
    const matchingRec =
      targetSev === "All"
        &bull; history[0]
        : history.find((h) => h.analysis?.issues?.some((i) => i.severity === targetSev)) || history[0];
    if (matchingRec) {
      setProjectName(matchingRec.projectName);
      setCode(matchingRec.code);
      setAnalysis(matchingRec.analysis);
      setFixResult(matchingRec.fixResult || null);
      setCurrentRecordId(matchingRec.id);
      setSeverityFilter(targetSev);
      setWorkspaceTab("issues");
      setPage("workspace");
    } else {
      setPage("workspace");
    }
  };

  // Filtered & Sorted History for Reports Page
  const availableLanguages = ["All", ...Array.from(new Set(history.map((h) => h.language).filter(Boolean)))];
  const filteredHistoryList = history
    .filter((item) => {
      const matchesSearch = item.projectName.toLowerCase().includes(historySearch.toLowerCase());
      const matchesLang = historyLangFilter === "All" || item.language === historyLangFilter;
      const matchesSev =
        historySevFilter === "All" ||
        item.analysis?.issues?.some((i) => i.severity === historySevFilter);
      return matchesSearch && matchesLang && matchesSev;
    })
    .sort((a, b) => {
      if (historySort === "oldest") return (a.timestamp || 0) - (b.timestamp || 0);
      if (historySort === "score_desc") return (b.analysis?.overall_score || 0) - (a.analysis?.overall_score || 0);
      if (historySort === "score_asc") return (a.analysis?.overall_score || 0) - (b.analysis?.overall_score || 0);
      return (b.timestamp || 0) - (a.timestamp || 0);
    });

  const comparedItems = history.filter((h) => compareIds.includes(h.id)).slice(0, 2);

  const issues = analysis?.issues || [];
  const filteredIssues =
    severityFilter === "All"
      &bull; issues
      : issues.filter((i) => i.severity === severityFilter);
  const activeIssue = issues[selectedIssueIdx] || issues[0];

  const quizCorrectCount = quizData?.questions
    &bull; quizData.questions.filter((q, idx) => selectedAnswers[idx] === q.correct_option_index).length
    : 0;
  const quizPct = quizData?.questions?.length
    &bull; Math.round((quizCorrectCount / quizData.questions.length) * 100)
    : 0;

  return (
    <div className="app-wrapper">
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 86,
            right: 24,
            zIndex: 9999,
            background: "#0f172a",
            border: "1px solid #3b82f6",
            padding: "12px 18px",
            borderRadius: 10,
            color: "#f8fafc",
            fontSize: 13,
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
          }}
        >
          {toast}
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="top-nav glass-panel">
        <div
          className="brand-section"
          style={{ cursor: "pointer" }}
          onClick={() => setPage("landing")}
        >
          <div className="brand-icon">
            <Shield size={22} />
          </div>
          <div className="brand-titles">
            <h1>
              SkillGuard AI <span className="version-pill">LVL {devLevel} &bull; {learning.xp} XP</span>
            </h1>
            <p className="tagline">Understand Your Code. Secure Your Future.</p>
          </div>
        </div>

        <nav className="nav-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { id: "landing", label: "Home", icon: Sparkles },
            { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
            { id: "workspace", label: "Code Review Workspace", icon: Code2 },
            { id: "history", label: `Reports & History (${history.length})`, icon: History },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={page === item.id &bull; "btn-primary" : "btn-secondary"}
                onClick={() => setPage(item.id)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Icon size={15} />
                {item.label}
              </button>
            );
          })}

          <button
            className="btn-secondary"
            onClick={() => setTheme((prev) => (prev === "dark" &bull; "light" : "dark"))}
            title={theme === "dark" &bull; "Switch to Light Mode" : "Switch to Dark Mode"}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            {theme === "dark" &bull; <Sun size={15} color="#fbbf24" /> : <Moon size={15} color="#3b82f6" />}
            {theme === "dark" &bull; "Light" : "Dark"}
          </button>

          <div className="status-badge">
            <span
              className="status-dot"
              style={{
                backgroundColor: backendStatus.geminiConfigured
                  &bull; "#10b981"
                  : backendStatus.online
                  &bull; "#f59e0b"
                  : "#ef4444",
              }}
            />
            <span>{backendStatus.engineMode}</span>
          </div>
        </nav>
      </header>

      {/* ================================================================= */}
      {/* PAGE A: LANDING PAGE                                              */}
      {/* ================================================================= */}
      {page === "landing" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <section
            className="glass-panel"
            style={{
              padding: "48px 32px",
              textAlign: "center",
              borderRadius: 16,
              boxShadow: "0 0 40px rgba(59,130,246,0.12)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
              <CyberShieldGraphic />
            </div>
            <span className="version-pill" style={{ marginBottom: 14, display: "inline-block" }}>
              DON&apos;T JUST GENERATE IT. UNDERSTAND IT. VERIFY IT. TRUST IT.
            </span>
            <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 800, margin: "12px 0" }}>
              Your AI Code Reviewer. Your Personal Tech Mentor.
            </h1>
            <p
              style={{
                maxWidth: 720,
                margin: "0 auto 28px",
                color: "var(--text-secondary)",
                fontSize: 16,
                lineHeight: 1.6,
              }}
            >
              SkillGuard AI bridges the expertise gap for students, self-taught developers, and builders using AI-generated code &bull; combining static analysis rules, Gemini contextual review, beginner-first 6-step explanations, minimal fixes, and interactive comprehension quizzes.
            </p>
            <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
              <button
                className="btn-primary"
                onClick={() => setPage("workspace")}
                style={{ padding: "12px 24px", fontSize: 15, display: "inline-flex", alignItems: "center", gap: 8 }}
              >
                Start Reviewing Code <ArrowRight size={17} />
              </button>
              <button
                className="btn-secondary"
                onClick={() => setPage("dashboard")}
                style={{ padding: "12px 24px", fontSize: 15 }}
              >
                Open Learning Dashboard
              </button>
            </div>
          </section>

          <section
            id="features-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 16,
            }}
          >
            {[
              {
                icon: Code2,
                title: "1. Intelligent Code Review",
                desc: "Combines Python AST & deterministic static rules with Google Gemini contextual inspection across Python, Java, JavaScript, and C++.",
              },
              {
                icon: BookOpen,
                title: "2. Beginner-Friendly Explanations",
                desc: "Every finding breaks down what is happening, why it is wrong, real-world impact, and the core CS concept in plain English.",
              },
              {
                icon: Shield,
                title: "3. Security Risk Detection",
                desc: "Flags Critical, High, Medium, and Low issues mapped to verified CWE identifiers without inventing fake line numbers.",
              },
              {
                icon: Wrench,
                title: "4. AI-Powered Minimal Fixes",
                desc: "Generates side-by-side diffs that preserve your original logic while patching only the vulnerable lines.",
              },
              {
                icon: CheckCircle2,
                title: "5. Knowledge Verification",
                desc: "Generates 3-5 custom multiple-choice questions on your actual bug so you verify understanding before trusting the fix.",
              },
              {
                icon: ExternalLink,
                title: "6. Documentation Grounding",
                desc: "Clearly separates Static Rule findings from Gemini AI suggestions and links directly to OWASP, MITRE CWE, and official docs.",
              },
            ].map((f, idx) => {
              const Icon = f.icon;
              return (
                <div key={idx} className="glass-panel" style={{ padding: 22, borderRadius: 14 }}>
                  <Icon size={24} color="#60a5fa" style={{ marginBottom: 10 }} />
                  <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{f.title}</h3>
                  <p style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </section>

          <section className="glass-panel" style={{ padding: 24, borderRadius: 14 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>How SkillGuard AI Works</h2>
            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                alignItems: "center",
                fontSize: 13,
                color: "#cbd5e1",
              }}
            >
              {[
                "1. Paste or Upload Code",
                "2. Static Rules + Gemini Analysis",
                "3. 6-Part Beginner Guide",
                "4. Minimal-Diff AI Fix",
                "5. MCQ Understanding Quiz",
                "6. Grounded Audit Report",
              ].map((step, i, arr) => (
                <span key={step} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <span className="sample-chip">{step}</span>
                  {i < arr.length - 1 && <ChevronRight size={14} />}
                </span>
              ))}
            </div>
          </section>

          <footer
            style={{
              textAlign: "center",
              padding: "16px 0",
              color: "var(--text-muted)",
              fontSize: 12.5,
            }}
          >
            SkillGuard AI &bull; Built for Students, Self-Taught Developers & Safe Software Engineering
          </footer>
        </div>
      )}

      {/* ================================================================= */}
      {/* PAGE B: INTERACTIVE DASHBOARD + LEARNING JOURNEY + DAILY CHALLENGE*/}
      {/* ================================================================= */}
      {page === "dashboard" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {/* Welcome Banner with Custom Cyber Shield Graphic */}
          <div
            className="glass-panel"
            style={{
              padding: 22,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
              boxShadow: "0 0 30px rgba(56,189,248,0.08)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <CyberShieldGraphic />
              <div>
                <h2 style={{ fontSize: 21, fontWeight: 800 }}>Welcome back to SkillGuard AI</h2>
                <p style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
                  Click any metric card or chart segment below to inspect matching vulnerabilities and reports.
                </p>
              </div>
            </div>
            <button
              className="btn-primary"
              onClick={() => setPage("workspace")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <Play size={16} /> New Code Review
            </button>
          </div>

          {/* 1. Interactive Clickable Statistics Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: 14,
            }}
          >
            {[
              {
                label: "Total Projects Reviewed",
                value: totalProjects,
                color: "#60a5fa",
                hint: "Click to view all reports",
                onClick: () => setPage("history"),
              },
              {
                label: "Total Vulnerabilities Detected",
                value: totalVulns,
                color: "#a78bfa",
                hint: "Click to inspect all findings",
                onClick: () => jumpToFilteredFindings("All"),
              },
              {
                label: "Critical Issues Identified",
                value: criticalVulns,
                color: "#f87171",
                hint: "Click to filter Critical issues",
                onClick: () => jumpToFilteredFindings("Critical"),
              },
              {
                label: "Issues With Fixes Generated",
                value: resolvedIssues,
                color: "#34d399",
                hint: "Click to view patched reviews",
                onClick: () => setPage("history"),
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="glass-panel"
                onClick={stat.onClick}
                style={{
                  padding: 20,
                  cursor: "pointer",
                  transition: "transform 0.2s ease, border-color 0.2s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = stat.color)}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border-subtle)")}
              >
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{stat.label}</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: stat.color, margin: "6px 0" }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{stat.hint} &rarr;</div>
              </div>
            ))}
          </div>

          {/* 2. Developer Learning Progress ("Your Learning Journey") */}
          <section className="glass-panel" style={{ padding: 24 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                  <Trophy size={20} color="#fbbf24" /> Your Learning Journey
                </h3>
                <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  Earn XP and unlock badges by auditing code, generating fixes, and passing quizzes.
                </p>
              </div>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <span className="version-pill">Developer Level {devLevel}</span>
                <span className="sample-chip" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Flame size={14} color="#f97316" /> {learning.streakDays} Day Streak
                </span>
              </div>
            </div>

            {/* Level Progress Bar */}
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 6 }}>
                <span>Total XP: <strong>{learning.xp} XP</strong></span>
                <span style={{ color: "var(--text-secondary)" }}>
                  {xpInCurrentLevel} / 150 XP to Level {devLevel + 1}
                </span>
              </div>
              <div className="progress-track" style={{ height: 10 }}>
                <div
                  className="progress-fill fill-security"
                  style={{ width: `${levelProgressPct}%`, transition: "width 0.5s ease" }}
                />
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
                marginBottom: 18,
              }}
            >
              <div className="detail-block" style={{ padding: 14 }}>
                <span className="detail-label">Completed Security Quizzes</span>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#818cf8", marginTop: 4 }}>
                  {learning.quizzesCompleted}
                </div>
              </div>
              <div className="detail-block" style={{ padding: 14 }}>
                <span className="detail-label">Security Concepts Mastered</span>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#34d399", marginTop: 4 }}>
                  {learning.conceptsMastered.length}
                </div>
              </div>
              <div className="detail-block" style={{ padding: 14 }}>
                <span className="detail-label">Achievements Unlocked</span>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#fbbf24", marginTop: 4 }}>
                  {learning.unlockedAchievements.length} / {ACHIEVEMENTS_META.length}
                </div>
              </div>
            </div>

            {/* Achievements Badges */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: 10,
              }}
            >
              {ACHIEVEMENTS_META.map((ach) => {
                const earned = learning.unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: earned &bull; "1px solid rgba(52,211,153,0.5)" : "1px solid var(--border-subtle)",
                      background: earned &bull; "rgba(16,185,129,0.12)" : theme === "dark" &bull; "rgba(15,23,42,0.5)" : "#f8fafc",
                      opacity: earned &bull; 1 : 0.65,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700 }}>
                      <span>{earned &bull; "Unlocked:" : "Locked:"} {ach.title}</span>
                      <span style={{ color: "#38bdf8" }}>+{ach.xp} XP</span>
                    </div>
                    <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>{ach.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Charts Section (Interactive Donut + Date-Filtered Security Score) */}
          {history.length === 0 &bull; (
            <div className="glass-panel" style={{ padding: 40, textAlign: "center" }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                <EmptyRadarGraphic />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>No Code Reviews Recorded Yet</h3>
              <p style={{ fontSize: 13.5, color: "var(--text-secondary)", margin: "8px 0 18px" }}>
                SkillGuard AI never displays fabricated charts. Run your first code review to populate live security score and vulnerability charts.
              </p>
              <button className="btn-primary" onClick={() => setPage("workspace")}>
                Open Code Review Workspace
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))",
                gap: 16,
              }}
            >
              <div className="glass-panel" style={{ padding: 20 }}>
                <div style={{ marginBottom: 12 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700 }}>
                    Vulnerability Distribution (Click a Slice to Filter)
                  </h3>
                  <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    Interactive breakdown across all scanned files
                  </p>
                </div>
                <div style={{ width: "100%", height: 230 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={severityCounts}
                        dataKey="count"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={82}
                        label
                        style={{ cursor: "pointer" }}
                        onClick={(entry) => {
                          if (entry?.name) jumpToFilteredFindings(entry.name);
                        }}
                      >
                        {severityCounts.map((entry) => (
                          <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: 20 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  <h3 style={{ fontSize: 15, fontWeight: 700 }}>Security Score by Project</h3>
                  <div style={{ display: "flex", gap: 6 }}>
                    {[
                      { id: "7d", label: "7 Days" },
                      { id: "30d", label: "30 Days" },
                      { id: "all", label: "All Time" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        className="sample-chip"
                        style={{
                          borderColor: chartDateFilter === f.id &bull; "#3b82f6" : "var(--border-subtle)",
                          color: chartDateFilter === f.id &bull; "#2563eb" : "var(--text-secondary)", fontWeight: chartDateFilter === f.id &bull; 700 : 500,
                        }}
                        onClick={() => setChartDateFilter(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ width: "100%", height: 230 }}>
                  <ResponsiveContainer>
                    <BarChart data={scoreTrendData}>
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="score" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* 4. Security Improvement Tracker & Version Comparison */}
          {history.length > 0 && (
            <section className="glass-panel" style={{ padding: 24 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  marginBottom: 14,
                }}
              >
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 700 }}>
                    Security Improvement Tracker & Version Comparison
                  </h3>
                  <p style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                    Track how your security scores evolve over time and select up to 2 scans below to compare side-by-side.
                  </p>
                </div>
                {compareIds.length > 0 && (
                  <button className="btn-secondary" onClick={() => setCompareIds([])}>
                    Clear Comparison ({compareIds.length}/2)
                  </button>
                )}
              </div>

              <div style={{ width: "100%", height: 190, marginBottom: 18 }}>
                <ResponsiveContainer>
                  <LineChart data={scoreTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#34d399" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                {history.slice(0, 6).map((item) => {
                  const selected = compareIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      className="sample-chip"
                      style={{
                        borderColor: selected &bull; "#8b5cf6" : "var(--border-subtle)",
                        background: selected &bull; "rgba(139,92,246,0.2)" : undefined,
                      }}
                      onClick={() => {
                        setCompareIds((prev) =>
                          prev.includes(item.id)
                            &bull; prev.filter((x) => x !== item.id)
                            : [...prev.slice(-1), item.id]
                        );
                      }}
                    >
                      <GitCompare size={12} style={{ marginRight: 5 }} />
                      {item.projectName} ({item.analysis?.overall_score}/100)
                    </button>
                  );
                })}
              </div>

              {comparedItems.length === 2 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: 14,
                    marginTop: 12,
                  }}
                >
                  {comparedItems.map((ver, idx) => (
                    <div key={ver.id} className="detail-block" style={{ padding: 14 }}>
                      <span className="version-pill">Version {idx + 1}: {ver.projectName}</span>
                      <div style={{ fontSize: 13, marginTop: 8 }}>
                        <strong>Date:</strong> {ver.date}
                      </div>
                      <div style={{ fontSize: 13 }}>
                        <strong>Security Score:</strong> {ver.analysis?.overall_score}/100
                      </div>
                      <div style={{ fontSize: 13 }}>
                        <strong>Detected / Fixed:</strong> {ver.analysis?.issues?.length || 0} detected / {ver.resolvedCount || 0} patched
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 5. Daily Security Challenge */}
          <section className="glass-panel" style={{ padding: 24 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 14,
              }}
            >
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                  <Zap size={18} color="#38bdf8" /> Daily Security Challenge
                </h3>
                <p style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                  Sharpen your code-review instincts in 60 seconds and earn +{activeChallenge.xp} XP.
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span className="version-pill">{activeChallenge.difficulty}</span>
                <span className="sample-chip">{activeChallenge.language}</span>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setChallengeIdx((prev) => (prev + 1) % DAILY_CHALLENGES.length);
                    setChallengeChoice(null);
                    setChallengeSubmitted(false);
                    setShowChallengeHint(false);
                  }}
                >
                  Next Challenge
                </button>
              </div>
            </div>

            <div className="issue-snippet-box" style={{ marginBottom: 12 }}>
              <code>{activeChallenge.snippet}</code>
            </div>

            <div style={{ fontWeight: 700, marginBottom: 10 }}>{activeChallenge.question}</div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
              {activeChallenge.options.map((opt, idx) => {
                let border = "1px solid var(--border-subtle)";
                if (challengeSubmitted) {
                  if (idx === activeChallenge.correctIndex) border = "1px solid #10b981";
                  else if (challengeChoice === idx) border = "1px solid #ef4444";
                } else if (challengeChoice === idx) {
                  border = "1px solid #3b82f6";
                }
                return (
                  <button
                    key={idx}
                    onClick={() => !challengeSubmitted && setChallengeChoice(idx)}
                    style={{
                      textAlign: "left",
                      padding: "10px 14px",
                      borderRadius: 8,
                      background: theme === "dark" &bull; "rgba(15,23,42,0.75)" : "#f8fafc",
                      border,
                      color: "var(--text-primary)",
                      cursor: challengeSubmitted &bull; "default" : "pointer",
                      fontSize: 13.5,
                    }}
                  >
                    {String.fromCharCode(65 + idx)}. {opt}
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <button
                className="btn-primary"
                disabled={challengeChoice === null || challengeSubmitted}
                onClick={() => {
                  setChallengeSubmitted(true);
                  if (challengeChoice === activeChallenge.correctIndex) {
                    const alreadyDone = learning.completedDailyIds.includes(activeChallenge.id);
                    if (!alreadyDone) {
                      recordLearningActivity({
                        xpGain: activeChallenge.xp,
                        dailyId: activeChallenge.id,
                      });
                      notify(`Challenge Solved! +${activeChallenge.xp} XP`);
                    }
                  }
                }}
              >
                Submit Answer
              </button>
              <button
                className="btn-secondary"
                onClick={() => setShowChallengeHint(!showChallengeHint)}
                style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
              >
                <HelpCircle size={14} /> {showChallengeHint &bull; "Hide Hint" : "Show Hint"}
              </button>
            </div>

            {showChallengeHint && (
              <div style={{ marginTop: 10, fontSize: 13, color: "#fde68a" }}>
                Hint: {activeChallenge.hint}
              </div>
            )}

            {challengeSubmitted && (
              <div
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 8,
                  background:
                    challengeChoice === activeChallenge.correctIndex
                      &bull; "rgba(16,185,129,0.12)"
                      : "rgba(239,68,68,0.12)",
                  fontSize: 13.5,
                }}
              >
                <strong>
                  {challengeChoice === activeChallenge.correctIndex
                    &bull; "Correct! "
                    : "Not quite &bull; "}
                </strong>
                {activeChallenge.explanation}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* PAGE C: CODE REVIEW WORKSPACE                                     */}
      {/* ================================================================= */}
      {page === "workspace" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {errorBanner && (
            <div
              style={{
                padding: "14px 18px",
                borderRadius: 10,
                background: "rgba(239, 68, 68, 0.14)",
                border: "1px solid rgba(239, 68, 68, 0.5)",
                color: "#fecaca",
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 13.5,
              }}
            >
              <AlertTriangle size={18} color="#f87171" />
              <span>{errorBanner}</span>
            </div>
          )}

          {/* Editor Card */}
          <section className="editor-card glass-panel">
            <div className="editor-toolbar">
              <div className="toolbar-left" style={{ flexWrap: "wrap" }}>
                <input
                  type="text"
                  className="context-input"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Project / File Name"
                />

                <select
                  className="preset-dropdown"
                  value={language}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLanguage(val);
                    if (SAMPLE_SNIPPETS[val]) {
                      setCode(SAMPLE_SNIPPETS[val]);
                      setProjectName(`Sample.${val === "Python" &bull; "py" : val === "Java" &bull; "java" : val === "C++" &bull; "cpp" : "js"}`);
                    }
                  }}
                >
                  <option value="Auto">Language: Auto-Detect</option>
                  <option value="Python">Python</option>
                  <option value="JavaScript">JavaScript</option>
                  <option value="Java">Java</option>
                  <option value="C++">C++</option>
                </select>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".py,.js,.jsx,.ts,.tsx,.java,.cpp,.c,.h"
                  style={{ display: "none" }}
                  onChange={handleFileUpload}
                />
                <button
                  className="btn-secondary"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <Upload size={14} /> Upload Source File
                </button>
              </div>

              <div className="toolbar-right">
                <button
                  className="btn-secondary"
                  onClick={() => {
                    navigator.clipboard.writeText(code);
                    notify("Code copied!");
                  }}
                  style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                >
                  <Copy size={14} /> Copy
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setCode("");
                    setAnalysis(null);
                    setFixResult(null);
                    setQuizData(null);
                    setErrorBanner("");
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="code-editor-box">
              <div className="line-gutter">
                {code.split("\n").map((_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <textarea
                className="code-textarea"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="// Paste code or upload a .py, .js, .java, or .cpp file..."
                spellCheck="false"
              />
            </div>

            <div className="editor-bottom-bar">
              <div className="quick-samples">
                <span className="quick-label">Load Sample:</span>
                {Object.keys(SAMPLE_SNIPPETS).map((lang) => (
                  <button
                    key={lang}
                    className="sample-chip"
                    onClick={() => {
                      setLanguage(lang);
                      setCode(SAMPLE_SNIPPETS[lang]);
                      setProjectName(`Vulnerable_${lang}.${lang === "Python" &bull; "py" : lang === "Java" &bull; "java" : lang === "C++" &bull; "cpp" : "js"}`);
                      setAnalysis(null);
                      setFixResult(null);
                    }}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              <button
                className="btn-primary"
                onClick={handleAnalyze}
                disabled={analyzing}
                style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
              >
                {analyzing &bull; (
                  <>
                    <span className="spinner" /> Analysing Code...
                  </>
                ) : (
                  <>
                    <Shield size={16} /> Analyse Code
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Analysis Results Section */}
          {analysis && (
            <>
              <div
                className="glass-panel"
                style={{
                  padding: 18,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <span className="version-pill">Detected: {analysis.detected_language}</span>
                    <span className="sample-chip">{analysis.ai_analysis_status}</span>
                    <span style={{ fontWeight: 700, color: "#60a5fa" }}>
                      Security Score: {analysis.overall_score}/100
                    </span>
                  </div>
                  <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginTop: 8 }}>
                    {analysis.summary}
                  </p>
                  <p style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 4 }}>
                    Note: {analysis.disclaimer}
                  </p>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    className="btn-secondary"
                    onClick={() =>
                      exportPdfReport(
                        analysis,
                        projectName,
                        fixResult,
                        quizSubmitted && quizPct >= 75
                      )
                    }
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <Printer size={15} /> Export PDF Report
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() =>
                      downloadTextFile(
                        `${projectName.replace(/\.[^.]+$/, "")}_SkillGuard_Report.md`,
                        buildMarkdownReport(
                          analysis,
                          projectName,
                          code,
                          fixResult,
                          quizSubmitted && quizPct >= 75
                        )
                      )
                    }
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <Download size={15} /> Download .md
                  </button>
                </div>
              </div>

              {/* Sub-Navigation Tabs */}
              <div className="tabs-navigation">
                <button
                  className={`tab-btn ${workspaceTab === "issues" &bull; "active" : ""}`}
                  onClick={() => setWorkspaceTab("issues")}
                >
                  <span>1. Vulnerability Analysis</span>
                  <span className="badge-count">{issues.length}</span>
                </button>
                <button
                  className={`tab-btn ${workspaceTab === "beginner" &bull; "active" : ""}`}
                  onClick={() => setWorkspaceTab("beginner")}
                >
                  <span>2. Explain Like I&apos;m a Beginner</span>
                </button>
                <button
                  className={`tab-btn ${workspaceTab === "fix" &bull; "active" : ""}`}
                  onClick={() => {
                    setWorkspaceTab("fix");
                    if (!fixResult) handleGenerateFix();
                  }}
                >
                  <span>3. AI Fix & Comparison</span>
                </button>
                <button
                  className={`tab-btn ${workspaceTab === "quiz" &bull; "active" : ""}`}
                  onClick={() => {
                    setWorkspaceTab("quiz");
                    if (!quizData && activeIssue) handleGenerateQuiz(activeIssue);
                  }}
                >
                  <span>4. Understanding Quiz (MCQs)</span>
                </button>
                <button
                  className={`tab-btn ${workspaceTab === "ground" &bull; "active" : ""}`}
                  onClick={() => setWorkspaceTab("ground")}
                >
                  <span>5. Documentation Grounding</span>
                </button>
              </div>

              {/* TAB 1: INTELLIGENT VULNERABILITY ANALYSIS */}
              {workspaceTab === "issues" && (
                <div className="issues-feed">
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {["All", "Critical", "High", "Medium", "Low"].map((sev) => (
                      <button
                        key={sev}
                        className="sample-chip"
                        style={{
                          borderColor: severityFilter === sev &bull; "#3b82f6" : "var(--border-subtle)",
                          color: severityFilter === sev &bull; "#2563eb" : "var(--text-secondary)", fontWeight: severityFilter === sev &bull; 700 : 500,
                        }}
                        onClick={() => setSeverityFilter(sev)}
                      >
                        {sev}
                      </button>
                    ))}
                  </div>

                  {filteredIssues.length === 0 &bull; (
                    <div className="glass-panel" style={{ padding: 24 }}>
                      No issues match this severity filter.
                    </div>
                  ) : (
                    filteredIssues.map((iss, idx) => (
                      <div
                        key={iss.id || idx}
                        className={`issue-card-rich border-${iss.severity.toLowerCase()}`}
                      >
                        <div className="issue-header">
                          <div className="issue-title-group">
                            <span className={`severity-tag ${iss.severity.toLowerCase()}`}>
                              {iss.severity}
                            </span>
                            {iss.cwe_id && <span className="line-tag">{iss.cwe_id}</span>}
                            {iss.line_number && (
                              <span className="line-tag">Line {iss.line_number}</span>
                            )}
                            <span className="sample-chip">{iss.detection_source}</span>
                            <h3 className="issue-title">{iss.title}</h3>
                          </div>

                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <button
                              className="btn-secondary"
                              onClick={() => {
                                setChatOpen(true);
                                handleSendChat(`Explain the issue "${iss.title}" on line ${iss.line_number || "N/A"} in simple terms.`);
                              }}
                            >
                              Ask AI Mentor
                            </button>
                            <button
                              className="btn-secondary"
                              onClick={() => {
                                setSelectedIssueIdx(idx);
                                setWorkspaceTab("beginner");
                              }}
                            >
                              Beginner Guide
                            </button>
                            <button
                              className="btn-verify-jump"
                              onClick={() => {
                                setSelectedIssueIdx(idx);
                                handleGenerateQuiz(iss);
                              }}
                            >
                              Take MCQ Quiz &rarr;
                            </button>
                          </div>
                        </div>

                        {iss.code_snippet && (
                          <div className="issue-snippet-box">
                            <code>{iss.code_snippet}</code>
                          </div>
                        )}

                        <div className="issue-details-grid">
                          <div className="detail-block">
                            <span className="detail-label">Explanation</span>
                            <p className="detail-text">{iss.explanation}</p>
                          </div>
                          <div className="detail-block">
                            <span className="detail-label">Why This Matters</span>
                            <p className="detail-text">{iss.why_it_matters}</p>
                          </div>
                          <div className="detail-block">
                            <span className="detail-label">Possible Real-World Consequences</span>
                            <p className="detail-text">{iss.real_world_consequences}</p>
                          </div>
                          <div className="detail-block">
                            <span className="detail-label">Recommended Solution</span>
                            <p className="detail-text">{iss.recommended_solution}</p>
                          </div>
                        </div>

                        {iss.reference && (
                          <div className="issue-footer">
                            <a
                              href={iss.reference.url}
                              target="_blank"
                              rel="noreferrer"
                              className="doc-link"
                            >
                              Reference: {iss.reference.title}
                            </a>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: EXPLAIN LIKE I'M A BEGINNER */}
              {workspaceTab === "beginner" && activeIssue && (
                <div className="glass-panel" style={{ padding: 24 }}>
                  <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
                    {issues.map((iss, idx) => (
                      <button
                        key={iss.id || idx}
                        className={selectedIssueIdx === idx &bull; "btn-primary" : "btn-secondary"}
                        onClick={() => setSelectedIssueIdx(idx)}
                      >
                        Issue #{idx + 1}: {iss.title}
                      </button>
                    ))}
                  </div>

                  <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>
                    Beginner Breakdown: {activeIssue.title}
                  </h3>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                      gap: 14,
                    }}
                  >
                    {[
                      { title: "1. What is happening?", text: activeIssue.beginner_guide?.what_is_happening },
                      { title: "2. Why is it wrong?", text: activeIssue.beginner_guide?.why_is_it_wrong },
                      { title: "3. What could happen if unfixed?", text: activeIssue.beginner_guide?.what_could_happen },
                      { title: "4. How does the vulnerability work?", text: activeIssue.beginner_guide?.how_it_works },
                      { title: "5. Concept to understand", text: activeIssue.beginner_guide?.concept_to_understand },
                      { title: "6. How to prevent this in the future", text: activeIssue.beginner_guide?.how_to_prevent },
                    ].map((box) => (
                      <div key={box.title} className="detail-block" style={{ padding: 14 }}>
                        <span className="detail-label" style={{ color: "#60a5fa" }}>
                          {box.title}
                        </span>
                        <p className="detail-text" style={{ marginTop: 6 }}>
                          {box.text || activeIssue.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: AI FIX & SIDE-BY-SIDE COMPARISON */}
              {workspaceTab === "fix" && (
                <div className="diff-container">
                  <div className="diff-toolbar glass-panel">
                    <div>
                      <h3 style={{ fontSize: 16, fontWeight: 700 }}>
                        Suggested Fix & Side-by-Side Comparison
                      </h3>
                      <p style={{ fontSize: 12.5, color: "#fbbf24" }}>
                        {fixResult?.review_notice ||
                          "AI-generated fixes are suggestions requiring manual review and testing."}
                      </p>
                    </div>
                    <div className="diff-actions">
                      <button className="btn-secondary" onClick={handleGenerateFix} disabled={fixing}>
                        <RefreshCw size={14} /> {fixing &bull; "Generating..." : "Regenerate Fix"}
                      </button>
                      {fixResult && (
                        <>
                          <button
                            className="btn-secondary"
                            onClick={() => {
                              navigator.clipboard.writeText(fixResult.fixed_code);
                              notify("Corrected code copied!");
                            }}
                          >
                            <Copy size={14} /> Copy Code
                          </button>
                          <button
                            className="btn-primary"
                            onClick={() =>
                              downloadTextFile(`fixed_${projectName}`, fixResult.fixed_code)
                            }
                          >
                            <Download size={14} /> Download Corrected File
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {fixing && (
                    <div className="glass-panel" style={{ padding: 40, textAlign: "center" }}>
                      <span className="spinner" /> Generating minimal-change patch...
                    </div>
                  )}

                  {fixResult && !fixing && (
                    <>
                      <div className="diff-view-split">
                        <div className="diff-pane pane-original">
                          <div className="diff-pane-header">
                            <span>ORIGINAL CODE</span>
                            <span>{fixResult.original_code.split("\n").length} lines</span>
                          </div>
                          <pre className="diff-code-box">
                            <code>{fixResult.original_code}</code>
                          </pre>
                        </div>

                        <div className="diff-pane pane-fixed">
                          <div className="diff-pane-header">
                            <span>SUGGESTED CORRECTED CODE</span>
                            <span>{fixResult.fixed_code.split("\n").length} lines</span>
                          </div>
                          <pre className="diff-code-box">
                            <code>{fixResult.fixed_code}</code>
                          </pre>
                        </div>
                      </div>

                      <div className="fix-insights-grid">
                        <div className="insights-box">
                          <h4>Changes Made</h4>
                          <ul className="insights-list">
                            {fixResult.changes_made.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="insights-box">
                          <h4>Why This Version Is Safer</h4>
                          <p style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
                            {fixResult.why_safer}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 4: UNDERSTANDING VERIFICATION MODULE */}
              {workspaceTab === "quiz" && (
                <div className="glass-panel" style={{ padding: 24 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10,
                      marginBottom: 16,
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: 18, fontWeight: 700 }}>
                        Knowledge Verification Quiz
                      </h3>
                      <p style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                        Note: Passing this quiz verifies your understanding &bull; technical code testing is still separate.
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span className="version-pill">
                        Status:{" "}
                        {quizSubmitted && quizPct >= 75
                          &bull; "Understanding Verified"
                          : "Learning in Progress"}
                      </span>
                      {activeIssue && (
                        <button
                          className="btn-secondary"
                          onClick={() => handleGenerateQuiz(activeIssue)}
                          disabled={loadingQuiz}
                        >
                          {loadingQuiz &bull; "Building Quiz..." : "Retry / New Questions"}
                        </button>
                      )}
                    </div>
                  </div>

                  {loadingQuiz && (
                    <div style={{ padding: 30, textAlign: "center" }}>
                      <span className="spinner" /> Generating custom MCQs from your code...
                    </div>
                  )}

                  {quizData?.questions && !loadingQuiz && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                      {quizData.questions.map((q, qIdx) => {
                        const chosen = selectedAnswers[qIdx];
                        const isRight = chosen === q.correct_option_index;
                        return (
                          <div key={q.id || qIdx} className="detail-block" style={{ padding: 16 }}>
                            <div style={{ fontWeight: 700, marginBottom: 10 }}>
                              Q{qIdx + 1}. {q.question}
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                              {q.options.map((opt, optIdx) => {
                                let border = "1px solid var(--border-subtle)";
                                if (quizSubmitted) {
                                  if (optIdx === q.correct_option_index) border = "1px solid #10b981";
                                  else if (chosen === optIdx) border = "1px solid #ef4444";
                                } else if (chosen === optIdx) {
                                  border = "1px solid #3b82f6";
                                }
                                return (
                                  <button
                                    key={optIdx}
                                    onClick={() =>
                                      !quizSubmitted &&
                                      setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                                    }
                                    style={{
                                      textAlign: "left",
                                      padding: "10px 14px",
                                      borderRadius: 8,
                                      background: theme === "dark" &bull; "rgba(15, 23, 42, 0.7)" : "#f8fafc",
                                      border,
                                      color: "var(--text-primary)",
                                      cursor: quizSubmitted &bull; "default" : "pointer",
                                      fontSize: 13.5,
                                    }}
                                  >
                                    {String.fromCharCode(65 + optIdx)}. {opt}
                                  </button>
                                );
                              })}
                            </div>

                            {quizSubmitted && (
                              <div
                                style={{
                                  marginTop: 10,
                                  padding: 10,
                                  borderRadius: 8,
                                  background: isRight
                                    &bull; "rgba(16, 185, 129, 0.12)"
                                    : "rgba(239, 68, 68, 0.12)",
                                  fontSize: 13,
                                }}
                              >
                                <strong>{isRight &bull; "Correct: " : "Incorrect: "}</strong>
                                {q.explanation}
                                {!isRight && q.remediation_hint && (
                                  <div style={{ marginTop: 4, color: "#fde68a" }}>
                                    Mentor Tip: {q.remediation_hint}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                        <button
                          className="btn-primary"
                          onClick={handleSubmitQuiz}
                          disabled={Object.keys(selectedAnswers).length < quizData.questions.length}
                        >
                          Submit Answers
                        </button>
                        {quizSubmitted && (
                          <span style={{ fontWeight: 700, fontSize: 15 }}>
                            Score: {quizCorrectCount}/{quizData.questions.length} ({quizPct}%)
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: DOCUMENTATION GROUNDING */}
              {workspaceTab === "ground" && (
                <div className="glass-panel" style={{ padding: 24 }}>
                  <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
                    Authoritative Documentation Grounding & Provenance
                  </h3>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 16 }}>
                    Every finding explicitly indicates whether it was detected by deterministic static analysis rules or Gemini contextual review.
                  </p>

                  <div style={{ marginBottom: 18 }}>
                    <strong style={{ fontSize: 13 }}>Static Rules Executed on This File:</strong>
                    <ul style={{ marginTop: 6, paddingLeft: 20, fontSize: 13, color: "#93c5fd" }}>
                      {analysis.static_rules_executed.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <table className="report-table">
                    <thead>
                      <tr>
                        <th>Finding</th>
                        <th>Detection Provenance</th>
                        <th>Confidence</th>
                        <th>CWE / Standard</th>
                        <th>Official Documentation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {issues.map((iss, idx) => (
                        <tr key={idx}>
                          <td>{iss.title}</td>
                          <td>
                            <span className="sample-chip">{iss.detection_source}</span>
                          </td>
                          <td>{iss.confidence}</td>
                          <td>{iss.cwe_id || "General Best Practice"}</td>
                          <td>
                            {iss.reference &bull; (
                              <a
                                href={iss.reference.url}
                                target="_blank"
                                rel="noreferrer"
                                className="doc-link"
                              >
                                {iss.reference.title}
                              </a>
                            ) : (
                              "No external citation attached"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* PAGE D: ENHANCED REPORTS & HISTORY (SEARCH, FILTERS, SORT, PDF)   */}
      {/* ================================================================= */}
      {page === "history" && (
        <div className="glass-panel" style={{ padding: 24 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700 }}>Analysis History & Reports</h2>
              <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                Search, filter, sort, reopen past reviews, or export downloadable PDF & Markdown reports.
              </p>
            </div>
            {history.length > 0 && (
              <button
                className="btn-secondary"
                onClick={() => {
                  setHistory([]);
                  notify("History cleared.");
                }}
              >
                <Trash2 size={14} /> Clear All History
              </button>
            )}
          </div>

          {/* Search, Language, Severity & Sort Controls */}
          {history.length > 0 && (
            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 18,
                alignItems: "center",
              }}
            >
              <div style={{ position: "relative", flex: "1 1 220px" }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: 11, color: "#94a3b8" }} />
                <input
                  type="text"
                  className="context-input"
                  style={{ width: "100%", paddingLeft: 30 }}
                  placeholder="Search by project name..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                />
              </div>

              <select
                className="preset-dropdown"
                value={historyLangFilter}
                onChange={(e) => setHistoryLangFilter(e.target.value)}
              >
                {availableLanguages.map((l) => (
                  <option key={l} value={l}>
                    Language: {l}
                  </option>
                ))}
              </select>

              <select
                className="preset-dropdown"
                value={historySevFilter}
                onChange={(e) => setHistorySevFilter(e.target.value)}
              >
                <option value="All">Severity: All</option>
                <option value="Critical">Contains Critical</option>
                <option value="High">Contains High</option>
                <option value="Medium">Contains Medium</option>
                <option value="Low">Contains Low</option>
              </select>

              <select
                className="preset-dropdown"
                value={historySort}
                onChange={(e) => setHistorySort(e.target.value)}
              >
                <option value="newest">Sort: Newest First</option>
                <option value="oldest">Sort: Oldest First</option>
                <option value="score_desc">Sort: Highest Security Score</option>
                <option value="score_asc">Sort: Lowest Security Score</option>
              </select>
            </div>
          )}

          {history.length === 0 &bull; (
            <div style={{ textAlign: "center", padding: 30 }}>
              <EmptyRadarGraphic />
              <p style={{ color: "var(--text-secondary)", fontSize: 14, marginTop: 10 }}>
                No stored analyses yet. Run a scan in the Code Review Workspace to save your first report.
              </p>
            </div>
          ) : filteredHistoryList.length === 0 &bull; (
            <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
              No reports match your current search or filter criteria.
            </p>
          ) : (
            <table className="report-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Language</th>
                  <th>Score</th>
                  <th>Date</th>
                  <th>Findings</th>
                  <th>Verification</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistoryList.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.projectName}</strong>
                    </td>
                    <td>{item.language}</td>
                    <td>
                      <span className="version-pill">{item.analysis?.overall_score ?? 0}/100</span>
                    </td>
                    <td>{item.date}</td>
                    <td>{item.analysis?.issues?.length || 0} issues</td>
                    <td>
                      {item.understandingVerified
                        &bull; "Understanding Verified"
                        : "Learning in Progress"}
                    </td>
                    <td style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        className="btn-primary"
                        onClick={() => {
                          setProjectName(item.projectName);
                          setCode(item.code);
                          setAnalysis(item.analysis);
                          setFixResult(item.fixResult || null);
                          setCurrentRecordId(item.id);
                          setPage("workspace");
                          setWorkspaceTab("issues");
                        }}
                      >
                        Open
                      </button>
                      <button
                        className="btn-secondary"
                        onClick={() =>
                          exportPdfReport(
                            item.analysis,
                            item.projectName,
                            item.fixResult,
                            item.understandingVerified
                          )
                        }
                      >
                        PDF Report
                      </button>
                      <button
                        className="btn-secondary"
                        onClick={() =>
                          downloadTextFile(
                            `${item.projectName}_Report.md`,
                            buildMarkdownReport(
                              item.analysis,
                              item.projectName,
                              item.code,
                              item.fixResult,
                              item.understandingVerified
                            )
                          )
                        }
                      >
                        .MD
                      </button>
                      <button
                        className="btn-secondary"
                        onClick={() =>
                          setHistory((prev) => prev.filter((x) => x.id !== item.id))
                        }
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* FLOATING AI MENTOR CHAT ASSISTANT (BOTTOM-RIGHT)                  */}
      {/* ================================================================= */}
      <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9998 }}>
        {chatOpen &bull; (
          <div
            className="glass-panel"
            style={{
              width: "min(390px, calc(100vw - 36px))",
              height: 490,
              display: "flex",
              flexDirection: "column",
              borderRadius: 16,
              border: "1px solid rgba(99,102,241,0.55)",
              boxShadow: "0 20px 50px rgba(0,0,0,0.75)",
              background: theme === "dark" &bull; "#0b1120" : "#ffffff",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "12px 16px",
                background: "linear-gradient(135deg, rgba(59,130,246,0.22), rgba(139,92,246,0.22))",
                borderBottom: "1px solid var(--border-subtle)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Shield size={18} color="#60a5fa" />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>SkillGuard AI Mentor</div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>
                    Context-aware ({projectName})
                  </div>
                </div>
              </div>
              <button
                onClick={() => setChatOpen(false)}
                style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Mentor Prompts */}
            <div
              style={{
                padding: "8px 12px",
                display: "flex",
                gap: 6,
                overflowX: "auto",
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              {[
                "Explain my code line by line",
                "Why is this vulnerability risky?",
                "Give me a practice question",
              ].map((qp) => (
                <button
                  key={qp}
                  className="sample-chip"
                  style={{ whiteSpace: "nowrap", fontSize: 11 }}
                  onClick={() => handleSendChat(qp)}
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Chat Messages */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                fontSize: 13,
              }}
            >
              {chatMessages.map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    alignSelf: m.role === "user" &bull; "flex-end" : "flex-start",
                    maxWidth: "85%",
                    padding: "10px 12px",
                    borderRadius: 12,
                    background:
                      m.role === "user"
                        &bull; "linear-gradient(135deg, #2563eb, #7c3aed)"
                        : theme === "dark" &bull; "rgba(30, 41, 59, 0.85)" : "#f1f5f9",
                    color: m.role === "user" &bull; "#ffffff" : "var(--text-primary)",
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.5,
                  }}
                >
                  {m.content}
                </div>
              ))}
              {chatLoading && (
                <div style={{ color: "#94a3b8", fontSize: 12 }}>AI Mentor is thinking...</div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input Box */}
            <div
              style={{
                padding: 10,
                borderTop: "1px solid var(--border-subtle)",
                display: "flex",
                gap: 8,
              }}
            >
              <input
                type="text"
                className="context-input"
                style={{ flex: 1 }}
                placeholder="Ask about your code or security..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
              />
              <button
                className="btn-primary"
                onClick={() => handleSendChat()}
                disabled={chatLoading || !chatInput.trim()}
                style={{ padding: "8px 12px" }}
              >
                <Send size={15} />
              </button>
            </div>
          </div>
        ) : (
          <button
            className="btn-primary"
            onClick={() => setChatOpen(true)}
            style={{
              borderRadius: 999,
              padding: "13px 18px",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 10px 30px rgba(59,130,246,0.45)",
            }}
          >
            <MessageSquare size={18} /> AI Mentor
          </button>
        )}
      </div>
    </div>
  );
}
