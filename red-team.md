# Red-Team Report: FinalQuorum

## **What it is**

FinalQuorum is a TideCloak-enabled Next.js application for conditional custody/release decisions around human-remains disposition. It uses TideCloak for login, server-side token verification on a protected API, a Tide DPoP helper page, and Tide client-side `doEncrypt` / `doDecrypt` for demo “sealed” rule, approval, release, and audit packets.

Attacker model used for this audit: **privileged insider with root on the server and/or database**. Where relevant, I also note browser/local-device and token-replay exposure because this app stores most demo state client-side.

## **Posture verdict**

**Mixed / demo-grade posture.** The app correctly demonstrates TideCloak login, embeds a local JWK in `tidecloak.json`, uses Tide’s server verifier in `/api/protected`, and serves a CSP-pinned DPoP helper page. However, the core business authorization decision — whether a release is allowed — is implemented in client-side React/localStorage rather than a server-side Forseti/policy gate. The protected API accepts a bearer token only and does not bind the API request to a DPoP proof. E2EE is used, but plaintext is immediately decrypted and saved to localStorage, which limits breach reduction to server/DB compromise scenarios and does not protect against browser compromise.

Residual risk remains in Tide/platform components and inherited residuals **T-12/T-15/T-18/T-19/T-20**; Tide reduces some insider and token risks, but the app must still enforce server-side authorization, DPoP-bound resource access, production CSP/SRI, HTTPS, dependency pinning, and safe secret handling.

## **Findings**

### **F-01 / T-10 — Release authorization is client-side, not Forseti/policy-gated**

- **Traditional outcome + severity:** **Critical.** A user with browser control, XSS, malicious extension, or localStorage access can alter the rule, approvals, release request, or stored decision because the release gate runs entirely in client-side React and persists results in localStorage.
- **Tide neutralization:** **Not neutralized by Tide as implemented.** Tide protects authentication and can protect encrypted data or policy-governed actions, but this app does not make the release decision on the server or through a Forseti/policy-enforced backend path.
- **Mechanism:** The app reads the rule and approvals from localStorage, performs string comparisons in the browser, and writes the release decision back to localStorage. No server-side release policy endpoint or Forseti gate is present.
- **Evidence:**
  - `app/03-release/page.tsx:15` gets `authenticated`, `token`, `doEncrypt`, and `doDecrypt` in a client component.
  - `app/03-release/page.tsx:27-40` builds the release request from browser form data.
  - `app/03-release/page.tsx:43-49` calls `/api/protected` only as a token check, not as the release-decision engine.
  - `app/03-release/page.tsx:50-63` decrypts the packet and performs release checks in client code.
  - `app/03-release/page.tsx:64-67` saves the final decision with `saveJson('release', result)`.
  - `app/shared.tsx:104-106` implements `saveJson` using `localStorage.setItem(...)`.
- **Residual:** Even with valid Tide login, a privileged browser-side attacker can tamper with decision inputs/outputs. The app should move the release gate to a server-side endpoint that verifies Tide JWT + DPoP proof and invokes policy/Forseti logic before committing any release decision.

---

### **F-02 / T-05 — `/api/protected` accepts bearer tokens without visible DPoP proof binding**

- **Traditional outcome + severity:** **High.** If an access token is stolen through logs, browser compromise, extension compromise, or other leakage, it can be replayed to `/api/protected` until expiry unless the resource server verifies a DPoP proof bound to the request.
- **Tide neutralization:** **Partially neutralized.** The app includes a Tide DPoP helper page and DPoP challenge signing flow, which helps Tide/browser session binding. However, the protected API route only receives a bearer token and does not verify an HTTP DPoP proof header or request binding.
- **Mechanism:** The API extracts `Authorization: Bearer ...` and passes only the token and role list into `verifyTideCloakToken`. No `DPoP` header, method, URL, nonce, or JWK thumbprint validation is visible in the app route.
- **Evidence:**
  - `app/api/protected/route.ts:8-16` reads only the `authorization` bearer token.
  - `app/api/protected/route.ts:19` calls `verifyTideCloakToken(tcConfig, token, [ALLOWED_ROLE])` with no request-bound DPoP proof input.
  - `public/tide_dpop_auth.html:150-151` accesses the DPoP key from browser storage.
  - `public/tide_dpop_auth.html:184-199` receives a challenge from the opener/parent.
  - `public/tide_dpop_auth.html:202-217` signs the challenge and posts the public JWK/signature back.
  - `app/tide_dpop/[...path]/route.ts:25-33` serves the DPoP auth helper with CSP and `Allow-CSP-From`.
- **Residual:** Tide’s browser DPoP flow reduces session replay risk, but this API endpoint remains bearer-token replayable unless the resource server also validates DPoP proof binding for API calls.

---

### **F-03 / T-09 — Server-side JWT verification exists, but authorization uses generic `offline_access`**

- **Traditional outcome + severity:** **High / Medium depending on production use.** The app performs server-side JWT verification, which is good, but it authorizes using `offline_access`, a broad role the comments say is granted to every authenticated user. That means the protected API is effectively “any logged-in user,” not an application-specific custody role.
- **Tide neutralization:** **Partially neutralized.** TideCloak JWT verification and embedded JWK reduce forged-token risk. Tide does not choose the app’s authorization semantics; the app must enforce meaningful roles/policies.
- **Mechanism:** The API and middleware both use `offline_access`. The middleware comment explicitly says it is granted to every authenticated user and should be swapped for a real role.
- **Evidence:**
  - `app/api/protected/route.ts:5` sets `ALLOWED_ROLE = 'offline_access'`.
  - `app/api/protected/route.ts:19` verifies the token with `[ALLOWED_ROLE]`.
  - `middleware.ts:9-12` protects `/protected` using `["offline_access"]` and comments that it is granted to every authenticated user.
  - `tidecloak.json:1` contains an embedded `jwk.keys[...]` entry, supporting local key material in config rather than a purely remote JWKS dependency.
- **Residual:** The app appears to delegate issuer/audience/time validation to `@tidecloak/nextjs/server`; the supplied app source does not show internal `createLocalJWKSet`, `iss`, `azp`, `exp`, or `iat` checks. Negative tests should verify expired, wrong-issuer, wrong-azp, and future-iat tokens are rejected. Use an app-specific role such as `appUser` or a policy-gated entitlement instead of `offline_access`.

---

### **F-04 / T-10/T-03 — Middleware protects only `/protected`, while real app pages rely on client checks**

- **Traditional outcome + severity:** **Medium.** The business pages `/home`, `/01-rule`, `/02-approvals`, `/03-release`, and `/04-audit` are not covered by Next middleware. They use client-side `authenticated` checks before performing actions. This is acceptable for a static/demo UI with no server-side secrets, but not sufficient for production pages that read or mutate protected server data.
- **Tide neutralization:** **Not fully applicable.** Tide can authenticate the user, but route protection and server-side authorization coverage are app responsibilities.
- **Mechanism:** Middleware matcher applies only to `/protected` and subpaths. The real pages are client components and conditionally call `login()` when unauthenticated.
- **Evidence:**
  - `middleware.ts:35-37` sets matcher to `["/protected", "/protected/:path*"]`.
  - `app/home/page.tsx:29-31` renders a sign-in prompt if `!authenticated`.
  - `app/01-rule/page.tsx:23-24` calls `login()` on submit if unauthenticated.
  - `app/02-approvals/page.tsx:24-25` does the same.
  - `app/03-release/page.tsx:25-26` does the same.
  - `app/04-audit/page.tsx:25-26` does the same.
- **Residual:** If future versions add server-backed records, these routes need server-side protection and authorization, not only client rendering checks.

---

### **F-05 / T-01/T-02 — E2EE is demonstrated, but plaintext is saved to localStorage**

- **Traditional outcome + severity:** **Medium.** A server/DB insider does not receive a traditional database in this demo, but a browser/local-device attacker can read rule, approval, release, and audit plaintext from localStorage. The E2EE benefit is reduced because data is decrypted immediately and stored in cleartext.
- **Tide neutralization:** **Partially neutralized.** Tide `doEncrypt`/`doDecrypt` can protect ciphertext stored on a server from a DB/root insider. This app must avoid also storing plaintext copies in app-controlled storage.
- **Mechanism:** Each workflow encrypts data, decrypts it immediately, then stores the restored plaintext in localStorage. Some ciphertext is also stored, but the plaintext copy dominates the local compromise blast radius.
- **Evidence:**
  - `app/01-rule/page.tsx:31-36` encrypts, decrypts, then saves plaintext `rule`; ciphertext is saved separately as `ruleCipher`.
  - `app/02-approvals/page.tsx:35-40` encrypts/decrypts approvals and saves plaintext `approvals`.
  - `app/03-release/page.tsx:50-67` encrypts/decrypts the release packet and saves plaintext release decision.
  - `app/04-audit/page.tsx:37-43` encrypts/decrypts audit packet and saves plaintext audit result.
  - `app/shared.tsx:104-106` writes saved objects to localStorage.
- **Residual:** Server/DB breach blast radius can be low if production stores only ciphertext blobs. Browser compromise, XSS, malicious extensions, and endpoint compromise still expose plaintext after decrypt. Production should store only ciphertext server-side and minimize local plaintext lifetime.

---

### **F-06 / E2EE policy mode — App uses self-encryption roles, not policy-governed decryption**

- **Traditional outcome + severity:** **Medium.** The app demonstrates user self-encryption/decryption, but it does not show policy-governed access where decryption depends on a release rule, quorum, or Forseti policy.
- **Tide neutralization:** **Partial.** Tide E2EE protects encrypted data from server/DB insiders if only ciphertext is stored. Tide policy-governed decryption is not evidenced in this app.
- **Mechanism:** The realm grants `_tide_message.selfencrypt` and `_tide_message.selfdecrypt` by default, and the app uses a static tag `message` for all encryption calls.
- **Evidence:**
  - `init/realm.json:15-20` defines `_tide_message.selfencrypt` and `_tide_message.selfdecrypt`.
  - `init/realm.json:23-31` includes both self-encrypt and self-decrypt roles in default roles.
  - `app/01-rule/page.tsx:8` sets `TAG = 'message'`.
  - `app/02-approvals/page.tsx:8` sets `TAG = 'message'`.
  - `app/03-release/page.tsx:8` sets `TAG = 'message'`.
  - `app/04-audit/page.tsx:8` sets `TAG = 'message'`.
- **Residual:** Any authenticated user with default self-decrypt authority may decrypt their own sealed material. That is not the same as enforcing a multi-party or policy-governed release rule.

---

### **F-07 / T-14 — DPoP helper has CSP hashes, but the main app lacks global CSP/SRI**

- **Traditional outcome + severity:** **Medium.** The DPoP helper is CSP-pinned, which is good. The broader Next app does not define global CSP headers, SRI for client bundles, or other script hardening. A production XSS would be especially damaging because the app stores plaintext state in localStorage and uses client-side authorization logic.
- **Tide neutralization:** **Partial.** Tide does not automatically protect arbitrary app JavaScript bundles from tampering or XSS. The app must configure CSP/SRI and safe rendering.
- **Mechanism:** `next.config.js` has no `headers()` CSP configuration. Only the DPoP route returns a CSP header.
- **Evidence:**
  - `app/tide_dpop/[...path]/route.ts:20-23` defines a CSP with script/style hashes for the DPoP helper.
  - `app/tide_dpop/[...path]/route.ts:29-33` returns `Content-Security-Policy` and `Allow-CSP-From`.
  - `next.config.js:1-7` contains only Turbopack root configuration and no security headers.
  - `public/silent-check-sso.html:1` contains an inline script with no route-specific CSP in the supplied files.
- **Residual:** A server/root insider can still alter shipped bundles unless deployment-level integrity, immutable builds, CSP, SRI, and CI/CD controls are in place.

---

### **F-08 / T-01/T-02/T-06 — Development HTTP and default admin credentials are present in init/config**

- **Traditional outcome + severity:** **Medium if deployed as-is; Low if strictly local demo.** The app and init script default to HTTP localhost and default Keycloak/TideCloak admin credentials. If these defaults leak into non-local deployment, an insider or network attacker can bootstrap/administer the realm.
- **Tide neutralization:** **Not a Tide protection issue.** Tide cannot compensate for weak bootstrap credentials or non-TLS production deployment.
- **Mechanism:** `tcinit.sh` defaults `KC_USER=admin`, `KC_PASSWORD=password`, and local HTTP URLs. `tidecloak.json` also points to `http://localhost:8080/`.
- **Evidence:**
  - `init/tcinit.sh:32-40` sets default local URLs and `KC_USER="${KC_USER:-admin}"`, `KC_PASSWORD="${KC_PASSWORD:-password}"`.
  - `tidecloak.json:1` uses `"auth-server-url":"http://localhost:8080/"` and `"ssl-required":"external"`.
  - `init/realm.json:51-57` configures redirect URIs and web origins for `http://localhost:3000`.
- **Residual:** For production, require HTTPS-only issuer/origin, rotate bootstrap credentials, remove defaults, and ensure setup scripts cannot be run with default admin credentials.

---

### **F-09 / T-04 — Dependencies are not pinned to exact versions**

- **Traditional outcome + severity:** **Medium.** Semver ranges allow dependency changes at install time. A compromised package version or unexpected breaking change could affect authentication, token validation, client bundle behavior, or build output.
- **Tide neutralization:** **Not neutralized by Tide.** Supply-chain integrity is an app/build responsibility.
- **Mechanism:** `next`, `react`, `react-dom`, and `@tidecloak/nextjs` are declared with broad ranges.
- **Evidence:**
  - `package.json:12-15` uses `"next": "16.x"`, `"react": "19.x"`, `"react-dom": "19.x"`, and `"@tidecloak/nextjs": "^0.13.32"`.
- **Residual:** Use a committed lockfile, exact versions or tightly managed ranges, provenance verification, vulnerability scanning, and reproducible builds.

---

### **F-10 / Setup/admin routes — No unauthenticated app setup/admin route found, but init script is powerful**

- **Traditional outcome + severity:** **Low / Informational.** No unauthenticated Next.js setup/admin route is present in the supplied app. The only setup/admin automation is the local `init/tcinit.sh` script, which uses admin credentials to create/configure a realm and admin user.
- **Tide neutralization:** **Partially applicable.** Tide realm setup and IGA can reduce rogue-admin changes after initialization, but bootstrapping remains highly privileged.
- **Mechanism:** No `app/api/setup`, `app/admin`, or similar unauthenticated route appears in the supplied file set. The script performs admin operations directly against TideCloak/Keycloak admin endpoints.
- **Evidence:**
  - `init/tcinit.sh:32-40` sets bootstrap admin connection defaults.
  - `init/tcinit.sh:75-81` obtains an admin token using username/password grant.
  - `init/tcinit.sh:143-148` toggles IGA for the realm.
  - `init/tcinit.sh:186-213` creates an admin user and assigns the admin role.
- **Residual:** Ensure init tooling is not deployed as a web-accessible route or runnable by untrusted CI/users. Rotate or disable bootstrap credentials after setup.

## **App-responsibility checklist**

| Control | Status | Evidence / rationale |
|---|---:|---|
| **T-09 server-side JWT verification with embedded JWKS** | **PASS, with residual** | `/api/protected` uses server-side `verifyTideCloakToken(tcConfig, token, [ALLOWED_ROLE])` at `app/api/protected/route.ts:19`; middleware uses `createTideCloakMiddleware` at `middleware.ts:7-13`; `tidecloak.json:1` embeds a `jwk.keys[...]` public key. The app source does not expose the SDK internals, so `createLocalJWKSet` vs `createRemoteJWKSet` and explicit `iss`/`azp`/`exp`/`iat` checks should be confirmed with SDK review or negative tests. |
| **T-09 avoid client-only role checks** | **PARTIAL / effectively FAIL for business pages** | The API verifies server-side, but main app pages are outside middleware coverage: `middleware.ts:35-37` only matches `/protected`. Pages use client `authenticated` checks before actions, e.g. `app/03-release/page.tsx:25-26`. |
| **T-05 DPoP** | **FAIL / partial implementation** | DPoP helper exists and signs challenges: `public/tide_dpop_auth.html:202-217`; DPoP route serves CSP-pinned helper: `app/tide_dpop/[...path]/route.ts:25-33`. But `/api/protected` accepts only bearer token input and no visible DPoP proof: `app/api/protected/route.ts:8-19`. |
| **T-10 Forseti / policy gating** | **FAIL** | Release policy is client-side string checks in `app/03-release/page.tsx:50-67`; no server policy endpoint or Forseti call is evidenced. |
| **T-01/T-02 secrets at rest** | **PASS for no obvious server secret; FAIL for bootstrap defaults/local plaintext** | `tidecloak.json:1` appears to contain public-client config and embedded public JWK, not a client secret. However `init/tcinit.sh:32-40` contains default admin/password values, and app data is saved as plaintext to localStorage via `app/shared.tsx:104-106`. |
| **E2EE — `doEncrypt` / `doDecrypt` usage** | **PASS for demonstration, with residual** | `doEncrypt`/`doDecrypt` are used in rule, approvals, release, and audit flows: `app/01-rule/page.tsx:31-33`, `app/02-approvals/page.tsx:35-37`, `app/03-release/page.tsx:50-51`, `app/04-audit/page.tsx:37-38`. Residual: plaintext is saved locally immediately after decrypt. |
| **E2EE — self vs policy-governed** | **FAIL for policy-governed access** | Realm grants `_tide_message.selfencrypt`/`selfdecrypt` by default at `init/realm.json:15-31`; app uses static tag `message` at `app/01-rule/page.tsx:8`, `app/02-approvals/page.tsx:8`, `app/03-release/page.tsx:8`, `app/04-audit/page.tsx:8`. No policy-governed encryption/decryption evidence. |
| **T-14 client-bundle SRI/CSP** | **FAIL / partial** | DPoP helper has CSP hashes: `app/tide_dpop/[...path]/route.ts:20-33`. Main Next app lacks global CSP/SRI in `next.config.js:1-7`; `public/silent-check-sso.html:1` has inline script without evidenced CSP. |
| **Unauthenticated setup/admin routes** | **PASS / N-A for app routes** | No unauthenticated setup/admin Next route is present in supplied files. Powerful setup exists as `init/tcinit.sh`, not an app route. |

## **Breach blast-radius**

### If a **server/DB insider** gets root

**Exposed:**

- Application source and client bundle.
- `tidecloak.json` public-client configuration and embedded public JWK: `tidecloak.json:1`.
- Any server logs, including token-verification errors from `app/api/protected/route.ts:32` and middleware logs at `middleware.ts:15-18`, `middleware.ts:29`.
- Init tooling and default bootstrap values in `init/tcinit.sh:32-40`.
- If production stores plaintext objects like the demo localStorage objects server-side, those records would be exposed.

**Protected / reduced by Tide if implemented correctly:**

- Access-token forgery is reduced by server-side verification using embedded JWK config: `app/api/protected/route.ts:19`, `tidecloak.json:1`.
- Encrypted blobs produced by `doEncrypt` would remain confidential from a DB-only insider **if only ciphertext is stored** and decrypt authority remains Tide-controlled.
- Tide DPoP/browser key flow reduces some stolen-session replay risk for the Tide auth flow.

**Not protected by Tide as implemented:**

- Client-side release authorization can be altered in the browser.
- `/api/protected` bearer token replay is not visibly DPoP-bound.
- Plaintext localStorage data is not protected from browser/device compromise.
- Bootstrap admin defaults and HTTP-local development settings must be fixed by deployment practice.

### If a **browser/local-device attacker** compromises the operator

**Exposed:**

- Plaintext `rule`, `approvals`, `release`, and `audit` values in localStorage via `saveJson`: `app/shared.tsx:104-106`.
- Tide-decrypted plaintext after `doDecrypt` in all workflows.
- Potential bearer token usable against `/api/protected` until expiry if no DPoP proof is required.

**Protected / reduced:**

- DPoP private-key challenge flow makes simple token/session theft harder in the Tide authentication flow.
- E2EE still protects data before authorized decrypt, but this app immediately materializes plaintext in browser state/storage.

## **Residual risk**

- **Tide vs app boundary:** Tide can provide authentication, JWT verification support, DPoP flows, IGA roles, and E2EE primitives. The app must still implement server-side authorization, resource-server DPoP verification, policy/Forseti gating, safe storage, CSP/SRI, dependency integrity, and production secret handling.
- **Inherited platform residuals:** T-12/T-15/T-18/T-19/T-20 remain platform-level residual risks. They are not eliminated by app code and should be covered by Tide platform assurance, monitoring, incident response, dependency/crypto review, and operational controls.
- **No “absolute” guarantee:** The design reduces certain insider and DB-breach risks when ciphertext-only storage and server-side policy gates are used. This implementation is a useful demo, but production security depends on closing the client-side policy, DPoP API, CSP/SRI, and plaintext-storage gaps.
