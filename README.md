# 🛡️ SkillGuard AI

## **Live Demo:** [https://skillguard-ai-ygnr.onrender.com](https://skillguard-ai-ygnr.onrender.com)



SkillGuard AI is an intelligent developer guardrail designed to prevent vulnerabilities, supply chain attacks (AI package hallucinations), and comprehension blind spots when working with generative AI coding tools (GitHub Copilot, Cursor, ChatGPT, Claude).

---

## 🌟 The 4 Core Pillars

```
+-------------------------------------------------------------------------+
|                              SkillGuard AI                              |
+-------------------+-------------------+-----------------+---------------+
|   1. REVIEW       |   2. EXPLAIN      |   3. FIX        |   4. VERIFY   |
| Multi-vector CWE  | Plain-English     | 1-Click AI      | Active human  |
| & OWASP audit     | root causes &     | Autofix with    | comprehension |
| with health gauge | CS concepts       | Side-by-Side    | quiz & cert.  |
+-------------------+-------------------+-----------------+---------------+
```

1. **Review (Multi-Vector Audit)**:
   - Evaluates Security (OWASP/CWE), Runtime Reliability, Code Quality, and AI Hallucination / Supply Chain risks.
   - Circular Health Score Gauge (0–100) with category breakdowns.
   - Line-by-line issue tagging with severity indicators (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`).
   - Identifies *Skills Demonstrated* vs. *Skills to Improve*.

2. **Explain (Deep Technical Root Causes)**:
   - Explains why unvetted AI snippets are hazardous (e.g., dynamic SQL query concatenation, unclosed connections, zombie event listeners).
   - Maps each flaw to core Computer Science engineering concepts.
   - Direct links to official documentation (OWASP Cheat Sheets, CWE definitions, MDN).

3. **Fix (AI Autofix & Differential Audit)**:
   - Generates production-ready, hardened refactored patches with 1 click.
   - Visual **Side-by-Side Differential Viewer** comparing original vulnerable code against secured code.
   - **Apply Fix** button to replace editor contents immediately, plus one-click copy.
   - Itemized summary of refactoring changes and security vulnerabilities neutralized.

4. **Verify (Active Developer Understanding Challenge)**:
   - Tests whether the developer actually understands the AI code before merging it into production.
   - Dynamic probing questions generated for each identified vulnerability.
   - Evaluates developer explanations with partial-credit scoring (0–100), rubric breakdown, and engineering takeaways.
   - Awards **SkillGuard Verified** certification badge upon successful comprehension.

---

## 🚀 Pre-Loaded Showcase Presets

Test any common AI failure mode with one click:
- **Python**: SQL Injection (CWE-89) & Hallucinated Package (`fastapi_crypto_shield`)
- **React / JS**: Zombie Event Listener Memory Leak & Stored XSS via `dangerouslySetInnerHTML`
- **TypeScript / Node.js**: Hardcoded Production JWT Secret (CWE-798) & Unhandled Async Rejection
- **Java**: Unclosed JDBC Statement & Connection Leak (CWE-775) + SQL Concatenation
- **C++**: Buffer Overflow (`strcpy` into fixed buffer) & Dangling Pointer Dereference

---

## 🛠️ Architecture & Tech Stack

- **Backend**:
  - **FastAPI** (Python 3.11+) with asynchronous routing and CORS.
  - **Google GenAI SDK** powered by `gemini-3.6-flash`.
  - **Autonomous Resilient Fallback Engine** providing zero-crash offline execution during demonstrations.
  - **Pydantic v2** validation schemas for clean typing and documentation.
- **Frontend**:
  - **React 19** + **Vite**.
  - **Vanilla CSS Design System**: Cyber dark palette, glassmorphism, glowing accents, custom scrollbars.
  - **Typography**: Google Fonts (*Outfit*, *Inter*, *JetBrains Mono*).
  - Print-friendly and Markdown-exportable audit reports.

---

## ⚡ Quick Start

### 1. Backend Setup

```bash
# Navigate to project root
cd SkillGuard-AI

# Activate virtual environment
.\.venv\Scripts\Activate.ps1   # Windows PowerShell
# or: source .venv/bin/activate # Unix/macOS

# Install dependencies (already installed in repo)
pip install -r requirements.txt

# Start FastAPI server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Backend runs at: [http://127.0.0.1:8000](http://127.0.0.1:8000)  
Interactive OpenAPI Docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 2. Frontend Setup

```bash
# In a new terminal, navigate to frontend directory
cd SkillGuard-AI/frontend

# Run development server
npm run dev
```
Frontend runs at: [http://localhost:5173](http://localhost:5173)

---

## 📡 API Reference

- `GET /health` / `GET /api/status`: Check engine status and Gemini availability.
- `GET /api/presets`: Retrieve pre-configured vulnerable AI code scenarios.
- `POST /api/analyze`: Multi-vector code audit returning overall score, category breakdown, skills, and issues.
- `POST /api/fix`: Generate hardened code patch with diff summary and explanation.
- `POST /api/verify`: Grade developer's answer to the comprehension question with feedback and score.

---

## 🏆 Presentation & Review Guide

1. **Select a Preset**: Choose *Python: SQL Injection & AI Package Hallucination* from the top dropdown.
2. **Review Mode**: Switch to *Strict OWASP* or *Balanced*.
3. **Click "Analyze & Guard Code"**: Observe the circular score gauge drop to ~40/100 and the **AI Hallucination Alert Banner** appear.
4. **Inspect Issues**: Explore the severity badges, line number tags, and official OWASP docs links.
5. **Autofix & Diff**: Switch to Tab 2 to view the side-by-side original vs. secured code diff and click **Apply Fix to Editor**.
6. **Verify Comprehension**: Switch to Tab 3, answer the challenge question, and submit for grading to receive the **SkillGuard Comprehension Verified** seal!
7. **Export Report**: Switch to Tab 4 to copy the Markdown audit or print as a clean PDF certificate.
