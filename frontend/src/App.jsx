import { useState, useEffect } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://127.0.0.1:8000" : "");

// Fallback presets if network is still establishing
const LOCAL_PRESETS = [
  {
    id: "python-sql-hallucination",
    title: "Python: SQL Injection & AI Package Hallucination",
    language: "Python",
    category: "Security & Supply Chain",
    description: "FastAPI endpoint with raw f-string SQL interpolation and invented package 'fastapi_crypto_shield'.",
    context: "Production User Authentication Microservice",
    code: `from fastapi import FastAPI, HTTPException
import sqlite3
# Note: AI hallucinated this package; it does not exist on PyPI!
import fastapi_crypto_shield

app = FastAPI()

@app.post("/login")
def login(username: str, password_hash: str):
    conn = sqlite3.connect("users.db")
    cursor = conn.cursor()
    
    # CRITICAL: Vulnerable to SQL injection via user-controlled string formatting
    query = f"SELECT id, role FROM users WHERE username = '{username}' AND hash = '{password_hash}'"
    cursor.execute(query)
    user = cursor.fetchone()
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
        
    return {"status": "ok", "user_id": user[0], "role": user[1]}
`
  },
  {
    id: "react-xss-memoryleak",
    title: "React: Memory Leak & Stored XSS",
    language: "JavaScript",
    category: "Frontend Security & Performance",
    description: "React component omitting window listener cleanup and rendering unsanitized HTML.",
    context: "Customer Live Feedback Widget",
    code: `import React, { useState, useEffect } from "react";

export function LiveReviewFeed({ userCommentHtml }) {
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    // BUG: Missing cleanup function creates zombie listener & memory leak
    window.addEventListener("resize", () => {
      setWindowWidth(window.innerWidth);
    });
  }, []);

  return (
    <div className="review-feed">
      <h3>Live Reviews (Viewport: {windowWidth}px)</h3>
      
      {/* VULNERABILITY: Raw HTML injection without DOMPurify sanitization */}
      <div 
        className="comment-body"
        dangerouslySetInnerHTML={{ __html: userCommentHtml }} 
      />
    </div>
  );
}
`
  },
  {
    id: "ts-jwt-secret",
    title: "TypeScript: Hardcoded JWT Secret & Async Bug",
    language: "JavaScript",
    category: "Authentication & Error Handling",
    description: "Hardcoded production JWT secret and unhandled async promise rejection.",
    context: "Fintech Token Issuer",
    code: `import express from "express";
import jwt from "jsonwebtoken";

const app = express();
app.use(express.json());

// CRITICAL: Hardcoded secret key committed to version control
const JWT_SECRET = "super_secret_production_key_999";

app.post("/api/token", async (req, res) => {
  const { accountId, role } = req.body;
  
  // BUG: Unhandled async database call can crash node process on rejection
  const verified = await checkAccountStatus(accountId);
  
  if (verified) {
    const token = jwt.sign({ accountId, role }, JWT_SECRET, { expiresIn: "30d" });
    res.json({ token });
  }
});
`
  },
  {
    id: "java-resource-leak",
    title: "Java: Unclosed JDBC Connection & SQL Injection",
    language: "Java",
    category: "Reliability & Resource Management",
    description: "Unclosed Connection and Statement leading to connection pool exhaustion.",
    context: "Enterprise Banking Core",
    code: `import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;

public class AccountManager {
    public static String getAccountBalance(String accountNumber) throws Exception {
        // HAZARD: Connection and Statement never closed in a finally/try-with-resources block
        Connection conn = DriverManager.getConnection("jdbc:mysql://localhost:3306/bank", "root", "root123");
        Statement stmt = conn.createStatement();
        
        // HAZARD: SQL injection via raw string concatenation
        String query = "SELECT balance FROM accounts WHERE acct_no = '" + accountNumber + "'";
        ResultSet rs = stmt.executeQuery(query);
        
        if (rs.next()) {
            return rs.getString("balance");
        }
        return "Not found";
    }
}
`
  },
  {
    id: "cpp-buffer-overflow",
    title: "C++: Buffer Overflow & Dangling Pointer",
    language: "C++",
    category: "Memory Safety",
    description: "Unbounded strcpy into fixed stack buffer and dangling pointer access.",
    context: "IoT Sensor Packet Processor",
    code: `#include <iostream>
#include <cstring>

void processDeviceCommand(const char* rawPacket) {
    char localBuffer[32];
    
    // CRITICAL: Unchecked strcpy causes stack buffer overflow if rawPacket > 32 bytes
    strcpy(localBuffer, rawPacket);
    
    int* tempStatus = new int(100);
    delete tempStatus;
    
    // BUG: Dereferencing dangling pointer leads to undefined behavior
    std::cout << "Sensor status code: " << *tempStatus << std::endl;
}
`
  }
];

export default function App() {
  // Input State
  const [code, setCode] = useState(LOCAL_PRESETS[0].code);
  const [language, setLanguage] = useState("Python");
  const [projectContext, setProjectContext] = useState(LOCAL_PRESETS[0].context);
  const [reviewMode, setReviewMode] = useState("balanced");

  // Presets & Backend Status
  const [presets, setPresets] = useState(LOCAL_PRESETS);
  const [backendOnline, setBackendOnline] = useState(false);
  const [engineMode, setEngineMode] = useState("Connecting...");

  // Loading States
  const [analyzing, setAnalyzing] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Analysis Results State
  const [analysisResult, setAnalysisResult] = useState(null);
  const [activeTab, setActiveTab] = useState("review"); // review, fix, verify, report
  const [selectedSeverity, setSelectedSeverity] = useState("all");

  // Autofix State
  const [fixResult, setFixResult] = useState(null);

  // Verification Quiz State
  const [selectedIssueIndex, setSelectedIssueIndex] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState("");
  const [quizResult, setQuizResult] = useState(null);

  // Line numbers calculation
  const lineCount = code.split("\n").length;
  const lineNumbersArray = Array.from({ length: lineCount }, (_, i) => i + 1);

  // Load presets & check health on initial mount
  useEffect(() => {
    checkHealth();
    fetchPresets();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  };

  const checkHealth = async () => {
    try {
      const res = await fetch(`${API_BASE}/health`);
      if (res.ok) {
        const data = await res.json();
        setBackendOnline(true);
        setEngineMode(data.engine_mode || "Guard Mode Online");
      }
    } catch {
      setBackendOnline(false);
      setEngineMode("Offline / Standalone");
    }
  };

  const fetchPresets = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/presets`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          setPresets(data);
        }
      }
    } catch {
      // Fallback presets already in state
    }
  };

  const handleSelectPreset = (e) => {
    const selectedId = e.target.value;
    if (!selectedId) return;
    const found = presets.find((p) => p.id === selectedId);
    if (found) {
      setCode(found.code);
      setLanguage(found.language);
      setProjectContext(found.context);
      setAnalysisResult(null);
      setFixResult(null);
      setSelectedIssueIndex(0);
      setQuizResult(null);
      setQuizAnswer("");
      showToast(`Loaded preset: ${found.title}`);
    }
  };

  // Analyze Code API Trigger
  const handleAnalyze = async () => {
    if (!code.trim()) {
      showToast("Please enter or paste some source code first.");
      return;
    }

    setAnalyzing(true);
    setAnalysisResult(null);
    setFixResult(null);
    setSelectedIssueIndex(0);
    setQuizResult(null);
    setQuizAnswer("");

    try {
      const res = await fetch(`${API_BASE}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          language,
          project_context: projectContext,
          review_mode: reviewMode,
        }),
      });

      if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
      const data = await res.json();
      setAnalysisResult(data);
      setActiveTab("review");
      showToast("Audit completed successfully!");
    } catch (err) {
      console.error("Analysis failed:", err);
      showToast("Unable to reach backend. Check terminal connection.");
    } finally {
      setAnalyzing(false);
    }
  };

  // Generate Fix API Trigger
  const handleGenerateFix = async () => {
    setFixing(true);
    try {
      const res = await fetch(`${API_BASE}/api/fix`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          language,
          project_context: projectContext,
          issues: analysisResult ? analysisResult.issues : [],
        }),
      });

      if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
      const data = await res.json();
      setFixResult(data);
      setActiveTab("fix");
      showToast("AI Autofix generated with verified security boundaries!");
    } catch (err) {
      console.error("Fix generation error:", err);
      showToast("Failed to generate code fix.");
    } finally {
      setFixing(false);
    }
  };

  // Apply Fix to Editor
  const handleApplyFix = () => {
    if (!fixResult || !fixResult.fixed_code) return;
    setCode(fixResult.fixed_code);
    showToast("Applied hardened code to the editor!");
  };

  // Copy Code Helper
  const handleCopyCode = (textToCopy, label = "Code") => {
    navigator.clipboard.writeText(textToCopy);
    showToast(`${label} copied to clipboard!`);
  };

  // Submit Answer to Verification Challenge
  const handleVerifyAnswer = async () => {
    if (!quizAnswer.trim()) {
      showToast("Please write an explanation before submitting.");
      return;
    }

    const currentIssue = analysisResult?.issues?.[selectedIssueIndex];
    if (!currentIssue) return;

    setVerifying(true);
    try {
      const res = await fetch(`${API_BASE}/api/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: currentIssue.verification_question,
          answer: quizAnswer,
          issue_context: `${currentIssue.title} - ${currentIssue.explanation}`,
        }),
      });

      if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
      const data = await res.json();
      setQuizResult(data);
      showToast("Verification graded!");
    } catch (err) {
      console.error("Verification error:", err);
      showToast("Failed to grade answer.");
    } finally {
      setVerifying(false);
    }
  };

  // Filtered Issues for Tab 1
  const issues = analysisResult?.issues || [];
  const filteredIssues = issues.filter((iss) => {
    if (selectedSeverity === "all") return true;
    return (iss.severity || "medium").toLowerCase() === selectedSeverity.toLowerCase();
  });

  const overallScore = analysisResult ? analysisResult.overall_score : null;
  const scoreClass =
    overallScore < 55
      ? "score-critical"
      : overallScore < 75
      ? "score-warning"
      : "score-good";

  return (
    <div className="app-wrapper">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            zIndex: 9999,
            background: "rgba(15, 23, 42, 0.95)",
            border: "1px solid rgba(99, 102, 241, 0.4)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.6)",
            color: "#f8fafc",
            padding: "12px 20px",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: "500",
            backdropFilter: "blur(12px)",
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 1. Top Bar / Navigation                                            */}
      {/* ------------------------------------------------------------------ */}
      <header className="top-nav glass-panel">
        <div className="brand-section">
          <div className="brand-icon">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
            </svg>
          </div>
          <div className="brand-titles">
            <h1>
              SkillGuard AI <span className="version-pill">v2.0 PRO</span>
            </h1>
            <p className="tagline">
              Autonomous Guardrail • Review • Explain • Fix • Verify
            </p>
          </div>
        </div>

        <div className="nav-actions">
          <div className="status-badge">
            <span
              className="status-dot"
              style={{
                backgroundColor: backendOnline ? "#10b981" : "#f59e0b",
              }}
            />
            <span>{engineMode}</span>
          </div>

          <select
            className="preset-dropdown"
            onChange={handleSelectPreset}
            defaultValue=""
          >
            <option value="" disabled>
              Select Vulnerable Preset Sample...
            </option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <select
            className="mode-select"
            value={reviewMode}
            onChange={(e) => setReviewMode(e.target.value)}
          >
            <option value="balanced">Audit Mode: Balanced</option>
            <option value="strict_security">Audit Mode: Strict OWASP</option>
            <option value="mentorship">Audit Mode: Mentorship & CS</option>
            <option value="hallucination_hunt">Audit Mode: AI Hallucination Hunt</option>
          </select>

          <button
            className="btn-secondary"
            onClick={() => window.print()}
            title="Print or export PDF report"
          >
            Export PDF
          </button>
        </div>
      </header>

      {/* ------------------------------------------------------------------ */}
      {/* 2. Workspace & Code Editor Area                                    */}
      {/* ------------------------------------------------------------------ */}
      <section className="editor-card glass-panel">
        <div className="editor-toolbar">
          <div className="toolbar-left">
            <select
              className="preset-dropdown"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="Python">Python</option>
              <option value="JavaScript">JavaScript / React</option>
              <option value="Java">Java</option>
              <option value="C++">C++</option>
              <option value="Go">Go</option>
            </select>

            <input
              type="text"
              className="context-input"
              placeholder="Project Context (e.g. Auth Microservice)"
              value={projectContext}
              onChange={(e) => setProjectContext(e.target.value)}
            />
          </div>

          <div className="toolbar-right">
            <span className="editor-stats">
              {lineCount} lines • {code.length} chars
            </span>
            <button
              className="btn-secondary"
              onClick={() => handleCopyCode(code, "Source code")}
            >
              Copy
            </button>
            <button
              className="btn-secondary"
              onClick={() => setCode("")}
            >
              Clear
            </button>
          </div>
        </div>

        {/* Code Input Box with Line Numbers */}
        <div className="code-editor-box">
          <div className="line-gutter">
            {lineNumbersArray.map((n) => (
              <div key={n}>{n}</div>
            ))}
          </div>
          <textarea
            className="code-textarea"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="// Paste AI-generated code or select a preset scenario above..."
            spellCheck="false"
          />
        </div>

        {/* Editor Bottom Bar */}
        <div className="editor-bottom-bar">
          <div className="quick-samples">
            <span className="quick-label">Quick Presets:</span>
            {presets.slice(0, 3).map((p) => (
              <button
                key={p.id}
                className="sample-chip"
                onClick={() => {
                  setCode(p.code);
                  setLanguage(p.language);
                  setProjectContext(p.context);
                  showToast(`Loaded: ${p.title}`);
                }}
              >
                {p.title.split(":")[0]}
              </button>
            ))}
          </div>

          <button
            className="btn-primary"
            onClick={handleAnalyze}
            disabled={analyzing}
          >
            {analyzing ? (
              <>
                <span className="spinner" />
                Auditing Code...
              </>
            ) : (
              <>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
                Analyze & Guard Code
              </>
            )}
          </button>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 3. Analysis Overview Dashboard (Shown once analyzed)               */}
      {/* ------------------------------------------------------------------ */}
      {analysisResult && (
        <section className="overview-grid animate-fade-in">
          {/* Circular Gauge Card */}
          <div className="overall-gauge-card glass-panel">
            <div className={`gauge-circle ${scoreClass}`}>
              <div className="gauge-number">{overallScore}</div>
              <div className="gauge-max">/ 100</div>
            </div>
            <div className="gauge-label">
              {overallScore < 50
                ? "Critical Security Risk"
                : overallScore < 75
                ? "Needs Hardening"
                : "Secure & Resilient"}
            </div>
            <span
              style={{
                fontSize: "12px",
                color: "var(--text-muted)",
              }}
            >
              Audited in {reviewMode.replace("_", " ")} mode
            </span>
          </div>

          {/* Metrics & Summary */}
          <div className="metrics-container">
            {/* 4 Pillar Breakdown */}
            <div className="breakdown-row">
              <div className="metric-card">
                <div className="metric-header">
                  <span>Security Posture</span>
                  <span>OWASP/CWE</span>
                </div>
                <div className="metric-score">
                  {analysisResult.breakdown.security}%
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill fill-security"
                    style={{
                      width: `${analysisResult.breakdown.security}%`,
                    }}
                  />
                </div>
              </div>

              <div className="metric-card">
                <div className="metric-header">
                  <span>Reliability & Bugs</span>
                  <span>Stability</span>
                </div>
                <div className="metric-score">
                  {analysisResult.breakdown.reliability}%
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill fill-reliability"
                    style={{
                      width: `${analysisResult.breakdown.reliability}%`,
                    }}
                  />
                </div>
              </div>

              <div className="metric-card">
                <div className="metric-header">
                  <span>Code Quality</span>
                  <span>Architecture</span>
                </div>
                <div className="metric-score">
                  {analysisResult.breakdown.code_quality}%
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill fill-quality"
                    style={{
                      width: `${analysisResult.breakdown.code_quality}%`,
                    }}
                  />
                </div>
              </div>

              <div className="metric-card">
                <div className="metric-header">
                  <span>AI Hallucination Risk</span>
                  <span>Supply Chain</span>
                </div>
                <div className="metric-score">
                  {analysisResult.breakdown.ai_risk}%
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill fill-ai"
                    style={{
                      width: `${analysisResult.breakdown.ai_risk}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* AI Hallucination Warning Banner */}
            {analysisResult.ai_hallucination_detected && (
              <div className="hallucination-alert">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <div>
                  <strong>AI Hallucination Alert:</strong>{" "}
                  {analysisResult.ai_hallucination_notes ||
                    "This code imports or calls fictitious libraries invented by generative models."}
                </div>
              </div>
            )}

            {/* Summary & Skills Tags */}
            <div className="summary-card">
              <p>{analysisResult.summary}</p>
              <div className="skills-tags">
                <span
                  style={{
                    fontSize: "12px",
                    color: "var(--text-muted)",
                    fontWeight: "600",
                  }}
                >
                  Demonstrated:
                </span>
                {analysisResult.skills_demonstrated.map((sk, idx) => (
                  <span key={idx} className="skill-pill demonstrated">
                    ✓ {sk}
                  </span>
                ))}
              </div>
              <div className="skills-tags">
                <span
                  style={{
                    fontSize: "12px",
                    color: "var(--text-muted)",
                    fontWeight: "600",
                  }}
                >
                  Recommended to Learn:
                </span>
                {analysisResult.skills_to_improve.map((sk, idx) => (
                  <span key={idx} className="skill-pill to-improve">
                    ✦ {sk}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 4. Interactive 4-Pillar Tabs Navigation                           */}
      {/* ------------------------------------------------------------------ */}
      {analysisResult && (
        <section className="tabs-navigation">
          <button
            className={`tab-btn ${activeTab === "review" ? "active" : ""}`}
            onClick={() => setActiveTab("review")}
          >
            <span>🔍 1. Review & Issues</span>
            <span className="badge-count">{issues.length}</span>
          </button>

          <button
            className={`tab-btn ${activeTab === "fix" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("fix");
              if (!fixResult) handleGenerateFix();
            }}
          >
            <span>⚡ 2. AI Autofix & Diff</span>
            {fixResult && <span className="badge-count">Ready</span>}
          </button>

          <button
            className={`tab-btn ${activeTab === "verify" ? "active" : ""}`}
            onClick={() => setActiveTab("verify")}
          >
            <span>🎓 3. Verify & Learn Quiz</span>
            {quizResult && <span className="badge-count">Graded</span>}
          </button>

          <button
            className={`tab-btn ${activeTab === "report" ? "active" : ""}`}
            onClick={() => setActiveTab("report")}
          >
            <span>📋 4. Audit Report</span>
          </button>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 5. TAB 1: Review & Issues                                          */}
      {/* ------------------------------------------------------------------ */}
      {analysisResult && activeTab === "review" && (
        <div className="issues-feed animate-fade-in">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
              Identified <strong>{issues.length}</strong> vulnerabilities, code
              smells, and architectural risks:
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              {["all", "critical", "high", "medium", "low"].map((sev) => (
                <button
                  key={sev}
                  className="sample-chip"
                  style={{
                    textTransform: "capitalize",
                    borderColor:
                      selectedSeverity === sev
                        ? "var(--accent-primary)"
                        : "var(--border-subtle)",
                    color:
                      selectedSeverity === sev
                        ? "var(--text-primary)"
                        : "var(--text-secondary)",
                  }}
                  onClick={() => setSelectedSeverity(sev)}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          {filteredIssues.map((iss, index) => (
            <div
              key={iss.id || index}
              className={`issue-card-rich border-${(iss.severity || "medium").toLowerCase()}`}
            >
              <div className="issue-header">
                <div className="issue-title-group">
                  <span
                    className={`severity-tag ${(iss.severity || "medium").toLowerCase()}`}
                  >
                    {iss.severity}
                  </span>
                  {iss.line_number && (
                    <span className="line-tag">Line #{iss.line_number}</span>
                  )}
                  <h3 className="issue-title">{iss.title}</h3>
                </div>

                <button
                  className="btn-verify-jump"
                  onClick={() => {
                    setSelectedIssueIndex(index);
                    setActiveTab("verify");
                  }}
                >
                  Test Comprehension →
                </button>
              </div>

              {iss.code_snippet && (
                <div className="issue-snippet-box">
                  <code>{iss.code_snippet}</code>
                </div>
              )}

              <div className="issue-details-grid">
                <div className="detail-block">
                  <span className="detail-label">Why It's Problematic</span>
                  <p className="detail-text">{iss.explanation}</p>
                </div>

                <div className="detail-block">
                  <span className="detail-label">Real-World Impact</span>
                  <p className="detail-text">{iss.why_it_matters}</p>
                </div>

                <div className="detail-block">
                  <span className="detail-label">Skill / Concept to Master</span>
                  <p className="detail-text">{iss.skill_to_learn}</p>
                </div>

                <div className="detail-block">
                  <span className="detail-label">Recommended Remediation</span>
                  <p className="detail-text">{iss.recommended_improvement}</p>
                </div>
              </div>

              <div className="issue-footer">
                {iss.reference ? (
                  <a
                    href={iss.reference.url}
                    target="_blank"
                    rel="noreferrer"
                    className="doc-link"
                  >
                    <span>📖 Reference: {iss.reference.title}</span>
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                  </a>
                ) : (
                  <div />
                )}

                <span style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                  Question: {iss.verification_question}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 6. TAB 2: AI Autofix & Diff Viewer                                */}
      {/* ------------------------------------------------------------------ */}
      {analysisResult && activeTab === "fix" && (
        <div className="diff-container animate-fade-in">
          <div className="diff-toolbar glass-panel">
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "700" }}>
                AI Autofix & Differential Audit
              </h3>
              <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                Hardened production-ready patch neutralizing all flagged CWE
                and quality vulnerabilities.
              </p>
            </div>

            <div className="diff-actions">
              <button
                className="btn-secondary"
                onClick={handleGenerateFix}
                disabled={fixing}
              >
                {fixing ? "Regenerating..." : "Regenerate Patch"}
              </button>
              {fixResult && (
                <>
                  <button
                    className="btn-secondary"
                    onClick={() =>
                      handleCopyCode(fixResult.fixed_code, "Fixed code")
                    }
                  >
                    Copy Hardened Code
                  </button>
                  <button className="btn-primary" onClick={handleApplyFix}>
                    Apply Fix to Editor
                  </button>
                </>
              )}
            </div>
          </div>

          {fixing && (
            <div
              style={{
                textAlign: "center",
                padding: "60px 20px",
                color: "var(--text-secondary)",
              }}
            >
              <span
                className="spinner"
                style={{
                  display: "inline-block",
                  marginBottom: "12px",
                  width: "28px",
                  height: "28px",
                }}
              />
              <p>Constructing secured AST and refactoring source code...</p>
            </div>
          )}

          {fixResult && !fixing && (
            <>
              {/* Side-by-Side Diff View */}
              <div className="diff-view-split">
                <div className="diff-pane pane-original">
                  <div className="diff-pane-header">
                    <span>ORIGINAL SOURCE (Vulnerable)</span>
                    <span>{(fixResult.original_code || code).split("\n").length} lines</span>
                  </div>
                  <pre className="diff-code-box">
                    <code>{fixResult.original_code || code}</code>
                  </pre>
                </div>

                <div className="diff-pane pane-fixed">
                  <div className="diff-pane-header">
                    <span>SECURED PATCH (SkillGuard Hardened)</span>
                    <span>{fixResult.fixed_code.split("\n").length} lines</span>
                  </div>
                  <pre className="diff-code-box">
                    <code>{fixResult.fixed_code}</code>
                  </pre>
                </div>
              </div>

              {/* Explanations & Changes Grid */}
              <div className="fix-insights-grid">
                <div className="insights-box">
                  <h4>Summary of Refactoring Changes</h4>
                  <ul className="insights-list">
                    {fixResult.summary_of_changes?.map((ch, i) => (
                      <li key={i}>{ch}</li>
                    ))}
                  </ul>
                </div>

                <div className="insights-box">
                  <h4>Security Vulnerabilities Eliminated</h4>
                  <ul className="insights-list">
                    {fixResult.security_improvements?.map((sec, i) => (
                      <li key={i} style={{ color: "#34d399" }}>
                        ✓ {sec}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {fixResult.explanation && (
                <div className="summary-card">
                  <h4 style={{ fontSize: "14px", fontWeight: "600" }}>
                    Architectural Deep-Dive
                  </h4>
                  <p>{fixResult.explanation}</p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 7. TAB 3: Interactive Verification Quiz                            */}
      {/* ------------------------------------------------------------------ */}
      {analysisResult && activeTab === "verify" && (
        <div className="verification-wrapper animate-fade-in">
          <div className="quiz-card">
            <div className="quiz-badge-bar">
              <span className="quiz-pill">Developer Understanding Check</span>
              <div style={{ display: "flex", gap: "6px" }}>
                {issues.map((_, idx) => (
                  <button
                    key={idx}
                    className="sample-chip"
                    style={{
                      background:
                        selectedIssueIndex === idx
                          ? "var(--accent-primary)"
                          : "var(--bg-card-alt)",
                      color:
                        selectedIssueIndex === idx ? "white" : "var(--text-muted)",
                    }}
                    onClick={() => {
                      setSelectedIssueIndex(idx);
                      setQuizResult(null);
                      setQuizAnswer("");
                    }}
                  >
                    Question #{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <h3 className="quiz-question-title">
              {issues[selectedIssueIndex]?.verification_question ||
                "Explain how this code vulnerability could be exploited and why the patch secures it."}
            </h3>

            <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
              Topic:{" "}
              <strong>{issues[selectedIssueIndex]?.title || "Code Security"}</strong>{" "}
              • Concept:{" "}
              <em>
                {issues[selectedIssueIndex]?.skill_to_learn || "Defensive Coding"}
              </em>
            </p>

            <textarea
              className="quiz-textarea"
              placeholder="Write your explanation here (e.g. why parameterization stops query injection, or what occurs during an unhandled async exception)..."
              value={quizAnswer}
              onChange={(e) => setQuizAnswer(e.target.value)}
            />

            <div className="quiz-actions">
              <button
                className="btn-primary"
                onClick={handleVerifyAnswer}
                disabled={verifying || !quizAnswer.trim()}
              >
                {verifying ? (
                  <>
                    <span className="spinner" />
                    AI Evaluating Answer...
                  </>
                ) : (
                  "Submit for AI Evaluation & Certification"
                )}
              </button>
            </div>

            {/* Evaluation Card */}
            {quizResult && (
              <div
                className={`quiz-evaluation-card ${
                  quizResult.correct ? "eval-passed" : "eval-failed"
                }`}
              >
                <div className="eval-header">
                  <span className="eval-score-badge">
                    Score: {quizResult.score} / 100 •{" "}
                    {quizResult.correct ? "COMPREHENSION VERIFIED" : "NEEDS REVIEW"}
                  </span>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                    Evaluated by SkillGuard AI
                  </span>
                </div>

                <p className="eval-feedback">{quizResult.feedback}</p>

                {quizResult.rubric && (
                  <p style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                    <strong>Rubric:</strong> {quizResult.rubric}
                  </p>
                )}

                {quizResult.key_takeaway && (
                  <div className="eval-takeaway">
                    💡 <strong>Takeaway:</strong> {quizResult.key_takeaway}
                  </div>
                )}
              </div>
            )}

            {/* Certification Badge upon Passing */}
            {quizResult && quizResult.correct && (
              <div className="certified-banner">
                <div className="certified-seal">✓</div>
                <div>
                  <h4 style={{ fontSize: "15px", fontWeight: "700" }}>
                    SkillGuard Comprehension Verified!
                  </h4>
                  <p
                    style={{
                      fontSize: "13px",
                      color: "var(--text-secondary)",
                    }}
                  >
                    You have verified human comprehension of this code change and its
                    security boundaries. You are certified to merge this patch.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 8. TAB 4: Audit Report & Export                                    */}
      {/* ------------------------------------------------------------------ */}
      {analysisResult && activeTab === "report" && (
        <div className="report-container animate-fade-in">
          <div className="report-header-banner">
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: "700" }}>
                SkillGuard AI Code Audit Certificate
              </h2>
              <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                Generated for {language} source snippet • Target Context:{" "}
                {projectContext}
              </p>
            </div>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                className="btn-secondary"
                onClick={() => {
                  const markdown = `# SkillGuard AI Audit Report
**Language:** ${language}
**Overall Score:** ${overallScore}/100
**Mode:** ${reviewMode}
**Summary:** ${analysisResult.summary}

## Breakdown
- Security: ${analysisResult.breakdown.security}%
- Reliability: ${analysisResult.breakdown.reliability}%
- Code Quality: ${analysisResult.breakdown.code_quality}%
- AI Hallucination Risk: ${analysisResult.breakdown.ai_risk}%

## Issues Flagged
${issues
  .map(
    (it, idx) =>
      `### ${idx + 1}. [${(it.severity || "medium").toUpperCase()}] ${it.title}
- **Line:** ${it.line_number || "N/A"}
- **Explanation:** ${it.explanation}
- **Impact:** ${it.why_it_matters}
- **Fix:** ${it.recommended_improvement}`
  )
  .join("\n\n")}
`;
                  handleCopyCode(markdown, "Markdown Report");
                }}
              >
                Copy Markdown
              </button>
              <button className="btn-primary" onClick={() => window.print()}>
                Print / Save PDF
              </button>
            </div>
          </div>

          <table className="report-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Severity</th>
                <th>Line</th>
                <th>Title</th>
                <th>Skill to Master</th>
                <th>Remediation Status</th>
              </tr>
            </thead>
            <tbody>
              {issues.map((it, idx) => (
                <tr key={idx}>
                  <td>#{idx + 1}</td>
                  <td>
                    <span
                      className={`severity-tag ${(it.severity || "medium").toLowerCase()}`}
                    >
                      {it.severity}
                    </span>
                  </td>
                  <td>{it.line_number || "—"}</td>
                  <td>
                    <strong>{it.title}</strong>
                  </td>
                  <td>{it.skill_to_learn}</td>
                  <td style={{ color: fixResult ? "#34d399" : "#fbbf24" }}>
                    {fixResult ? "Patch Ready" : "Pending Fix"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
