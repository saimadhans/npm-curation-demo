# JFrog Curation Demo — npm

A deliberately vulnerable npm app used to demonstrate **JFrog Curation** blocking
packages by **CVSS score**. When the pipeline resolves dependencies through the
Curation-enabled remote `sai-sai-npm-remote`, Curation rejects the blocked
packages with **HTTP 403** and the build **fails by design**.

> **About the repo name:** you referred to it as `sai-npm-remote`. On
> `solenglatest` the actual curated npm remote is **`sai-sai-npm-remote`**
> (it lives in the `sai` project, hence the doubled prefix). Its virtual is
> `sai-sai-npm-virtual`. This demo points npm at the remote directly so the
> Curation gate is exercised on resolution.

## How Curation works here

Curation sits **in front of** the remote repository. Every time a client asks
for `package@version`, Curation evaluates it against your policy *before*
serving the file:

```
npm install ──▶ sai-sai-npm-remote (Curation) ──▶ registry.npmjs.org
                      │
            policy: block CVSS ≥ HIGH
                      │
              ▼ blocked = HTTP 403  ▶  npm install fails  ▶  pipeline fails
```

Because the block happens at resolution time, vulnerable packages never reach
the build, the cache, or a developer's machine.

## The vulnerable packages

These versions are pinned so the demo is deterministic. Each carries a
well-known High/Critical advisory that a "block ≥ High CVSS" policy will catch:

| Package    | Version  | Example CVE       | Issue                | CVSS         |
|------------|----------|-------------------|----------------------|--------------|
| lodash     | 4.17.4   | CVE-2019-10744    | Prototype Pollution  | 9.1 Critical |
| handlebars | 4.0.11   | CVE-2019-19919    | Prototype Pollution  | 9.8 Critical |
| minimist   | 1.2.0    | CVE-2021-44906    | Prototype Pollution  | 9.8 Critical |
| axios      | 0.21.1   | CVE-2021-3749     | ReDoS                | 7.5 High     |
| moment     | 2.29.1   | CVE-2022-31129    | ReDoS                | 7.5 High     |
| jquery     | 3.3.1    | CVE-2019-11358    | Prototype Pollution  | 6.1 Medium   |

`jquery@3.3.1` is intentionally Medium — with a "block ≥ High" policy it should
be **allowed**, which is a nice contrast point during the demo (show that
Curation blocks selectively, not everything).

## Step 1 — Create the Curation policy (one-time, in the JFrog Platform)

1. **Administration → Curation → Policies → New Policy**
2. **Condition:** `CVE with CVSS score` → operator `greater than or equals` →
   value `7.0` (High). *(Or pick the "Block packages with high/critical CVSS"
   built-in condition template.)*
3. **Scope:** apply to the repository **`sai-sai-npm-remote`** (or a label that
   includes it).
4. **Action:** `Block`. (Use `Dry Run` first if you want to preview without
   failing builds.)
5. Save and enable. Curation is enforced on the remote within a minute or two.

> Tip: keep a `Dry Run` version of the same policy so you can flip between
> "warn" and "block" live during the demo.

## Step 2 — Run the demo

### Option A — GitHub Actions (recommended for the demo)

The workflow is at
[.github/workflows/curation-demo.yml](.github/workflows/curation-demo.yml).

Configure once in the GitHub repo:
- **Variable** `JF_URL` = `https://solenglatest.jfrog.io`
- **Secret** `JF_ACCESS_TOKEN` = a JFrog access token (or wire up an OIDC
  integration instead).

Push, or trigger **Run workflow**. The `curation-audit` step reports every
blocked package, and the `jf npm install` step then fails with a 403 — the
red ❌ in Actions is the demo payoff.

### Option B — Local run

```bash
# from the repo root

# Point JFrog CLI at the curated remote
jf c add --url=https://solenglatest.jfrog.io --interactive   # if not already configured
jf npm-config --repo-resolve=sai-sai-npm-remote

# (a) Show exactly what Curation will block:
jf curation-audit

# (b) Attempt the install — this is expected to FAIL:
jf npm install
```

Prefer plain npm? Use the bundled [.npmrc](.npmrc):

```bash
export NPM_AUTH_TOKEN="<your npm/identity token for solenglatest>"
npm install     # fails: 403 Forbidden on the blocked packages
```

## Expected result

```
npm error code E403
npm error 403 403 Forbidden - GET https://solenglatest.jfrog.io/artifactory/api/npm/sai-sai-npm-remote/lodash
npm error 403 Package download was blocked by curation policy
```

`jf curation-audit` prints a summary like:

```
Found X packages, Y blocked.
lodash 4.17.4      Blocked   CVE-2019-10744 (CVSS 9.1)
handlebars 4.0.11  Blocked   CVE-2019-19919 (CVSS 9.8)
minimist 1.2.0     Blocked   CVE-2021-44906 (CVSS 9.8)
axios 0.21.1       Blocked   CVE-2021-3749 (CVSS 7.5)
moment 2.29.1      Blocked   CVE-2022-31129 (CVSS 7.5)
jquery 3.3.1       Approved
```

## Resetting / "fixing" the demo

To show the remediation half of the story, either:
- set the Curation policy to **Dry Run** (builds pass, violations still
  reported), or
- bump the blocked packages to fixed versions (e.g. `lodash@4.17.21`,
  `handlebars@4.7.8`, `minimist@1.2.6`, `axios@1.7.7`, `moment@2.29.4`) and
  re-run — the install now succeeds.
