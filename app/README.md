# FinalQuorum

## What it is

FinalQuorum is a TideCloak-powered custody gate for human remains. It lets an operator create a disposition rule, capture required approvals, submit a cremation / anatomy-lab / transport release request, and view whether the exact action is permitted or denied.

The product idea: no funeral home, university lab, courier, broker, or family member should hold a master override. Authority is split across the decedent's instructions, family quorum, county permit, facility boundary, and expiry window.

## How to run

```bash
npm install
npm run dev
```

Open `http://localhost:3000` and continue with Tide. TideCloak is expected to be available at the adapter endpoint already configured in `tidecloak.json`.

## Pages & features

- `/` — branded login cover with Tide CTA.
- `/home` — command dashboard with current rule, approvals, latest release decision, and links to every feature.
- `/01-rule` — creates a disposition rule and seals the private instructions with Tide `doEncrypt`, then decrypts the ciphertext back for visible confirmation.
- `/02-approvals` — captures multiple approving parties in one form and seals the approval packet with Tide encryption.
- `/03-release` — verifies the Tide token through `/api/protected`, encrypts the release packet, and shows pass/fail conditions plus final `RELEASE PERMITTED` or `RELEASE DENIED`.
- `/04-audit` — creates an auditor-facing packet explaining why no single operator could override the rule.

## What's mocked vs real

Real:

- TideCloak provider and login are used throughout the app.
- Client forms call real Tide `doEncrypt` and `doDecrypt` with the `message` tag.
- `/03-release` calls a real server route that uses `verifyTideCloakToken`.
- DPoP defaults are not disabled.

Mocked for MVP/demo:

- Persistence is browser `localStorage` rather than a production database.
- The family/county/facility approval signatures are typed evidence records rather than separate multi-user signing sessions.
- The production Forseti contract that would enforce the release rule inside a token is described and modeled in UI logic, not deployed as a live contract.
