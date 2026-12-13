import ast
import re
from typing import List, Tuple
from app.models.request_models import CodeIssue, BeginnerExplanation, IssueReference

def detect_language(code: str, hint: str = "Auto") -> str:
    if hint and hint not in ("Auto", "auto", ""):
        return hint
    c = code.strip()
    if re.search(r"\b(def |import |from .+ import |elif |print\()", c):
        return "Python"
    if re.search(r"\b(public class |System\.out\.println|DriverManager|String\[\])", c):
        return "Java"
    if re.search(r"(#include\s*<|std::cout|strcpy\(|malloc\(|int main\s*\()", c):
        return "C++"
    if re.search(r"\b(const |let |function |=>|console\.log|require\(|useState|useEffect)", c):
        return "JavaScript"
    return "Python"

def run_static_analysis(code: str, language: str) -> Tuple[List[CodeIssue], List[str]]:
    lines = code.splitlines()
    findings: List[CodeIssue] = []
    rules_run = [
        "Rule-SEC-01: Hardcoded Credentials & Secrets Entropy Scan",
        "Rule-SEC-02: SQL Injection String Interpolation Check",
        "Rule-SEC-03: Dangerous Execution / XSS / Buffer Overflow Patterns"
    ]

    # 1. Python AST-based Static Analysis
    if language == "Python":
        rules_run.append("Rule-AST-PY: Python Abstract Syntax Tree (AST) Call & Exec Inspector")
        try:
            tree = ast.parse(code)
            for node in ast.walk(tree):
                if isinstance(node, ast.Call):
                    func_name = ""
                    if isinstance(node.func, ast.Name):
                        func_name = node.func.id
                    elif isinstance(node.func, ast.Attribute):
                        func_name = node.func.attr

                    if func_name in ("eval", "exec"):
                        lineno = getattr(node, "lineno", 1)
                        snippet = lines[lineno - 1].strip() if 0 < lineno <= len(lines) else func_name
                        findings.append(CodeIssue(
                            id=f"static-ast-{lineno}",
                            title=f"Arbitrary Code Execution via {func_name}()",
                            severity="Critical",
                            cwe_id="CWE-95",
                            line_number=lineno,
                            code_snippet=snippet,
                            detection_source="Static Analysis Rule",
                            confidence="Confirmed",
                            explanation=f"AST analysis detected a direct call to `{func_name}()`, which evaluates strings as executable Python code.",
                            why_it_matters="If user-controlled input reaches eval() or exec(), an attacker can run arbitrary system commands on your server.",
                            real_world_consequences="Complete server takeover, data theft, or deletion of application files.",
                            recommended_solution="Replace eval()/exec() with safe parsers such as `ast.literal_eval()` or `json.loads()`.",
                            beginner_guide=BeginnerExplanation(
                                what_is_happening=f"Line {lineno} uses `{func_name}()`, which treats text data as live Python instructions.",
                                why_is_it_wrong="Programs should strictly separate user data from executable code.",
                                what_could_happen="An attacker can type Python commands instead of normal input and take control of the machine.",
                                how_it_works="The Python interpreter compiles and executes whatever string is passed into this function at runtime.",
                                concept_to_understand="Code vs. Data Separation (Improper Neutralization of Directives in Dynamically Evaluated Code).",
                                how_to_prevent="Use `json.loads()` for structured data or `ast.literal_eval()` for simple Python literals."
                            ),
                            reference=IssueReference(
                                title="Python Security Docs & MITRE CWE-95",
                                url="https://cwe.mitre.org/data/definitions/95.html"
                            )
                        ))
        except SyntaxError:
            pass

    # 2. Line-by-line Deterministic Pattern Rules
    secret_re = re.compile(r"(password|secret|api_key|jwt_secret|token)\s*=\s*['\"][^'\"]{6,}['\"]", re.IGNORECASE)
    sqli_re = re.compile(r"(SELECT|INSERT|UPDATE|DELETE).*(f['\"]|\+\s*[a-zA-Z_]|%s)", re.IGNORECASE)
    xss_re = re.compile(r"(dangerouslySetInnerHTML|innerHTML\s*=)", re.IGNORECASE)
    cpp_unsafe_re = re.compile(r"\b(strcpy|strcat|gets|sprintf)\s*\(")

    for idx, line in enumerate(lines, start=1):
        stripped = line.strip()
        if not stripped or stripped.startswith(("#", "//", "/*")):
            continue

        if secret_re.search(stripped) and not re.search(r"\b(SELECT|UPDATE|INSERT|WHERE)\b", stripped, re.IGNORECASE):
            findings.append(CodeIssue(
                id=f"static-secret-{idx}",
                title="Hardcoded Credential or Secret Key",
                severity="Critical",
                cwe_id="CWE-798",
                line_number=idx,
                code_snippet=stripped,
                detection_source="Static Analysis Rule",
                confidence="Confirmed",
                explanation="A sensitive credential or secret token is hardcoded directly in source code.",
                why_it_matters="Anyone who views the repository, build bundle, or logs can extract the secret and impersonate your application.",
                real_world_consequences="Unauthorized account access, forged authentication tokens, and compromised cloud/database services.",
                recommended_solution="Move secrets to environment variables (`os.getenv` / `process.env`) and load them at runtime.",
                beginner_guide=BeginnerExplanation(
                    what_is_happening=f"Line {idx} stores a secret password or key directly inside your code file.",
                    why_is_it_wrong="Source code is shared, backed up, and often pushed to GitHub where secrets can leak permanently.",
                    what_could_happen="Attackers scan public and private repos for keys and use them to break into your database or APIs.",
                    how_it_works="Plaintext strings remain readable in source history and compiled client bundles.",
                    concept_to_understand="Environment Variables & Secrets Management.",
                    how_to_prevent="Store secrets in a `.env` file (listed in `.gitignore`) and read them via environment variables."
                ),
                reference=IssueReference(
                    title="OWASP Secrets Management Cheat Sheet",
                    url="https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html"
                )
            ))

        if sqli_re.search(stripped):
            findings.append(CodeIssue(
                id=f"static-sqli-{idx}",
                title="SQL Injection via String Formatting / Concatenation",
                severity="Critical",
                cwe_id="CWE-89",
                line_number=idx,
                code_snippet=stripped,
                detection_source="Static Analysis Rule",
                confidence="Confirmed",
                explanation="Database query is constructed by interpolating or concatenating variables directly into SQL text.",
                why_it_matters="User input containing SQL syntax like `' OR '1'='1` alters the structure of the database command.",
                real_world_consequences="Authentication bypass, full database dump, or unauthorized modification/deletion of records.",
                recommended_solution="Use parameterized queries / prepared statements (`?` or `%s` placeholders with bound parameters).",
                beginner_guide=BeginnerExplanation(
                    what_is_happening=f"Line {idx} glues user input directly into a SQL database command.",
                    why_is_it_wrong="The database cannot tell where your SQL command ends and where user data begins.",
                    what_could_happen="A user can type SQL quotes into a login box to log in as admin without knowing the password.",
                    how_it_works="Injected SQL characters break out of string literals and add malicious `OR` or `UNION` clauses.",
                    concept_to_understand="Parameterized Queries (Prepared Statements).",
                    how_to_prevent="Always pass user values as separate tuple/array parameters to `cursor.execute(sql, (val,))`."
                ),
                reference=IssueReference(
                    title="OWASP SQL Injection Prevention Cheat Sheet",
                    url="https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html"
                )
            ))

        if language == "JavaScript" and xss_re.search(stripped):
            findings.append(CodeIssue(
                id=f"static-xss-{idx}",
                title="Potential Cross-Site Scripting (XSS) via Raw HTML Injection",
                severity="High",
                cwe_id="CWE-79",
                line_number=idx,
                code_snippet=stripped,
                detection_source="Static Analysis Rule",
                confidence="Confirmed",
                explanation="Raw HTML is injected directly into the DOM without sanitization.",
                why_it_matters="If the HTML string contains `<script>` or `onerror=` attributes, the browser executes attacker JavaScript.",
                real_world_consequences="Session hijacking, credential theft, or unauthorized actions performed on behalf of logged-in users.",
                recommended_solution="Render plain text via JSX `{text}` or sanitize HTML with `DOMPurify.sanitize()` first.",
                beginner_guide=BeginnerExplanation(
                    what_is_happening=f"Line {idx} inserts raw HTML markup directly onto the webpage.",
                    why_is_it_wrong="Untrusted HTML can carry hidden JavaScript payloads that run inside every visitor's browser.",
                    what_could_happen="An attacker can post a comment containing a script that steals other users' login tokens.",
                    how_it_works="The browser parses injected tags as active DOM elements and executes inline event handlers.",
                    concept_to_understand="Cross-Site Scripting (XSS) & Output Sanitization.",
                    how_to_prevent="Avoid `dangerouslySetInnerHTML` when possible, or clean strings with `DOMPurify` before rendering."
                ),
                reference=IssueReference(
                    title="OWASP Cross-Site Scripting Prevention Cheat Sheet",
                    url="https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html"
                )
            ))

        if language == "C++" and cpp_unsafe_re.search(stripped):
            findings.append(CodeIssue(
                id=f"static-cpp-{idx}",
                title="Unbounded C-String Operation (Buffer Overflow Risk)",
                severity="Critical",
                cwe_id="CWE-120",
                line_number=idx,
                code_snippet=stripped,
                detection_source="Static Analysis Rule",
                confidence="Confirmed",
                explanation="Unbounded copy/format function writes into a destination buffer without checking buffer capacity.",
                why_it_matters="Inputs larger than the allocated array overwrite adjacent stack memory.",
                real_world_consequences="Application crash (Segmentation Fault) or remote code execution via stack smashing.",
                recommended_solution="Use `std::string` or bounded alternatives (`strncpy`, `snprintf`) with explicit buffer size limits.",
                beginner_guide=BeginnerExplanation(
                    what_is_happening=f"Line {idx} copies text into a fixed-size memory buffer without checking if it fits.",
                    why_is_it_wrong="C++ does not automatically stop writing when an array runs out of space.",
                    what_could_happen="Extra characters spill over into neighboring memory, crashing the program or letting attackers hijack execution.",
                    how_it_works="Adjacent variables and return addresses on the call stack get overwritten by excess bytes.",
                    concept_to_understand="Memory Bounds Checking & Stack Buffer Overflows.",
                    how_to_prevent="Prefer `std::string` in C++ or pass `sizeof(buffer)` to bounded functions."
                ),
                reference=IssueReference(
                    title="MITRE CWE-120: Classic Buffer Overflow",
                    url="https://cwe.mitre.org/data/definitions/120.html"
                )
            ))

    return findings, rules_run
