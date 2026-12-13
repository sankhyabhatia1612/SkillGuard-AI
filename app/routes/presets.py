from typing import List
from fastapi import APIRouter
from app.models.request_models import PresetSnippet

router = APIRouter(tags=["Presets"])

PRESET_SNIPPETS: List[PresetSnippet] = [
    PresetSnippet(
        id="python-sql-hallucination",
        title="Python: SQL Injection & AI Package Hallucination",
        language="Python",
        category="Security & Supply Chain",
        description="A common AI-generated FastAPI snippet with raw f-string SQL interpolation and an invented package 'fastapi_crypto_shield'.",
        context="Production User Authentication Microservice",
        code="""from fastapi import FastAPI, HTTPException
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
"""
    ),
    PresetSnippet(
        id="react-xss-memoryleak",
        title="React: Memory Leak & Stored XSS",
        language="JavaScript",
        category="Frontend Security & Performance",
        description="An AI-generated React component that omits window event listener cleanup and uses dangerouslySetInnerHTML.",
        context="E-Commerce Customer Review Widget",
        code="""import React, { useState, useEffect } from "react";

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
"""
    ),
    PresetSnippet(
        id="ts-jwt-secret",
        title="TypeScript: Hardcoded JWT Secret & Async Bug",
        language="JavaScript",
        category="Authentication & Error Handling",
        description="Express token issuer with hardcoded HMAC secret and unhandled async promise rejection.",
        context="Fintech Payment Gateway Backend",
        code="""import express, { Request, Response } from "express";
import jwt from "jsonwebtoken";

const app = express();
app.use(express.json());

// CRITICAL: Hardcoded secret key committed to version control
const JWT_SECRET = "super_secret_production_key_999";

app.post("/api/token", async (req: Request, res: Response) => {
  const { accountId, role } = req.body;
  
  // BUG: Unhandled async database call can crash node process on rejection
  const verified = await checkAccountStatus(accountId);
  
  if (verified) {
    const token = jwt.sign({ accountId, role }, JWT_SECRET, { expiresIn: "30d" });
    res.json({ token });
  }
});
"""
    ),
    PresetSnippet(
        id="java-resource-leak",
        title="Java: Unclosed JDBC Connection & SQL Injection",
        language="Java",
        category="Reliability & Resource Management",
        description="Classic enterprise anti-pattern: unclosed Connection and Statement leading to connection pool exhaustion.",
        context="Enterprise Banking Core",
        code="""import java.sql.Connection;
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
"""
    ),
    PresetSnippet(
        id="cpp-buffer-overflow",
        title="C++: Buffer Overflow & Dangling Pointer",
        language="C++",
        category="Memory Safety",
        description="Dangerous legacy C-string copying into a fixed-size stack buffer without bounds checking.",
        context="Embedded IoT Sensor Daemon",
        code="""#include <iostream>
#include <cstring>

void processDeviceCommand(const char* rawPacket) {
    char localBuffer[32];
    
    // CRITICAL: Unchecked strcpy causes stack buffer overflow if rawPacket > 32 bytes
    strcpy(localBuffer, rawPacket);
    
    int* tempStatus = new int(100);
    delete tempStatus;
    
    // BUG: Dereferencing dangling pointer leads to undefined behavior / exploitation
    std::cout << "Sensor status code: " << *tempStatus << std::endl;
}
"""
    )
]

@router.get("/presets", response_model=List[PresetSnippet])
@router.get("/api/presets", response_model=List[PresetSnippet])
def get_presets():
    """Returns pre-loaded code snippets demonstrating common AI code pitfalls."""
    return PRESET_SNIPPETS
