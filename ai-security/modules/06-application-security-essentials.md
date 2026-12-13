# M06 — Application Security Essentials

**Stage 0 · ~6 hours · Prerequisites: M01, M02**

## Why it matters

An LLM application is still a web application. Most real AI breaches so far have used **classic** vulnerabilities —
injection, SSRF, unsafe deserialization, broken access control — with the model as a new way to deliver the payload.
If model output reaches a database query, a shell, a browser or an HTTP client unchecked, you have rebuilt the
oldest bugs in the book.

## Core ideas

### 1. Injection: data treated as code

Injection happens whenever untrusted data is concatenated into something that is **interpreted**: SQL, a shell
command, an HTML page, a template, an LDAP query, a file path. The fix is always the same shape: keep data and code
apart with an API that does it for you.

| Interpreter | Vulnerable pattern | Safe pattern |
|---|---|---|
| SQL | `"SELECT … WHERE id = " + input` | Parameterised queries |
| Shell | `os.system("convert " + filename)` | Argument arrays, no shell; or no subprocess at all |
| HTML | Inserting text into the page as HTML | Context-aware output encoding; frameworks that escape by default; CSP |
| File paths | `open(base + user_path)` | Resolve and check the path stays under the base directory |
| Templates | Rendering user text as a template | Pass it as a variable, never as template source |

**Prompt injection (M12) is this same bug in a new interpreter — but one with no parameterised-query equivalent.**
That is why it is so hard.

### 2. Validation vs encoding

- **Input validation**: reject what is not expected (types, ranges, formats, allowlists). Helps, but cannot catch
  everything.
- **Output encoding**: transform data safely for the place it is going (HTML, SQL, shell, URL). This is the real
  defence against injection.

### 3. SSRF — server-side request forgery

If your server fetches a URL that a user (or a model) supplied, an attacker can make it fetch **internal** URLs: the
cloud metadata endpoint, admin panels, internal APIs. Defence: allowlist destinations, resolve and block private
address ranges (and re-check after redirects), and run fetchers in an isolated network zone (M05).

### 4. Insecure deserialization

Some serialization formats can carry instructions to run code on load. Python's `pickle` is the important one for AI:
**unpickling a file runs whatever code the file's author chose.** PyTorch `.pt`/`.pth` and many older model formats
use pickle. Loading an untrusted model can therefore be remote code execution.

### 5. Broken access control

The top category in the OWASP Top 10 web list: users reaching data or actions they should not, usually because the
check was missing on one endpoint or done in the client. For AI apps, add: the check was "done" by the model.

### 6. Secure development habits

Dependency scanning, static analysis (SAST), secret scanning, code review with a security checklist, security tests
in CI, and pinned dependencies. Boring and effective.

## The AI angle: model output is untrusted input

Treat everything a model produces as if a stranger typed it, because through prompt injection a stranger may have.

| Model output goes to… | Classic bug it recreates | Defence |
|---|---|---|
| A SQL query (text-to-SQL) | SQL injection, data leakage | Read-only role; views that already filter by tenant; allowlisted tables; row limits; or fixed query tools instead |
| A shell or code interpreter | Command injection, RCE | Sandbox (M05); no shell strings; no credentials inside |
| A chat UI rendering Markdown/HTML | XSS; data exfiltration through image URLs | Escape HTML; sanitise Markdown; block or proxy remote images and links |
| An HTTP fetch tool | SSRF | Destination allowlist; block private ranges; isolated fetcher |
| A file-system tool | Path traversal | Fixed root directory; resolved-path checks |
| Another system's API | Mass assignment, unexpected fields | Strict schema validation of structured output before use |

OWASP's Top 10 for LLM Applications names this **LLM05: Improper Output Handling**. Covered in depth in M15.

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Model writes SQL that reads another tenant's data | Tenant-scoped read-only views; DB role without write or cross-tenant access |
| Model output rendered as HTML runs script in the user's browser | Encode by default; Content Security Policy; sanitiser for Markdown |
| URL tool fetches `http://169.254.169.254/` | Allowlist; private-range block after DNS resolution and redirects |
| Loading a model from a hub runs attacker code | Load only safe formats (`safetensors`, GGUF, ONNX); scan pickles; sandbox loading (M17) |
| Model-produced JSON contains fields the API should not accept | Validate against a strict schema; ignore unknown fields |

## Lab — Break and fix an LLM-to-tool path

1. Build a small app where an LLM turns a question into SQL and runs it against a SQLite database with two tenants'
   rows.
2. As the attacker, get another tenant's rows by crafting the question (or by putting instructions in a row that the
   model reads). Record what worked.
3. Fix it in layers: a view filtered by tenant from the session, a read-only connection, a table allowlist, a row
   limit. Re-run your attacks.
4. Add a chat UI that renders model Markdown. Show an image-URL exfiltration (to a local listener you own), then
   block it.
5. Load a deliberately malicious pickle you wrote yourself (one that creates a file) inside a throwaway container, to
   see why `pickle.load` on untrusted files is RCE. Then load the same weights from `safetensors`.

*Done when:* all your attacks fail after the fixes, and each fix works even if the model cooperates with the attacker.

## Check yourself

1. What is the common shape of every injection bug, and of its fix?
2. Why is output encoding stronger than input validation?
3. Give two ways model output can lead to SSRF.
4. Why can loading a `.pt` file run code?
5. Name four places model output must be treated as untrusted input.

## Go deeper

- [OWASP Top 10 (web)](https://owasp.org/Top10/) and the [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/) (Injection Prevention, SSRF Prevention, Deserialization, XSS Prevention).
- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/) — LLM05 Improper Output Handling.
- Python documentation, [`pickle`](https://docs.python.org/3/library/pickle.html) — the warning at the top of the page.
- Hugging Face, [safetensors](https://huggingface.co/docs/safetensors/) — why the format exists.
