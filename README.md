# FinalQuorum

> a TideCloak-powered release gate for human remains

## Why use it

A body should never be cremated, dissected, transferred, or sold because one living person had the right password.

The Harvard morgue scandal, Sunset Mesa, and funeral-home cremation mixups all expose the same terrible control failure: human remains move through paper files, institutional custody, and back-office authority. Families are asked to trust that a funeral director, lab manager, courier, registrar, or relative will do the right thing. When that person is careless or corrupt, the dead have no control system left.

We built FinalQuorum: a TideCloak-powered release gate for human remains. A donor or family creates a disposition rule, names the exact action, exact facility, required parties, county permit, medical-school boundary, and expiry window. Then any cremation, transport, or anatomy-lab transfer request is checked against that rule. The screen says what conditions were collected, what is missing, when the authority dies, and the only two outcomes that matter: release permitted or release denied.

The reason this takes TideCloak is that FinalQuorum cannot have a master key. With an ordinary app, somebody always becomes the custodian: the funeral home admin, the university database operator, the SaaS vendor holding encryption keys, or the county portal that can flip a row from denied to approved. TideCloak changes the shape of the system. Tide login proves a real operator is present without turning that operator into an override. Server-side Tide token verification means the release request is not just unsigned JSON. Tide `doEncrypt` seals private donor instructions, approvals, and audit packets on the client, so the app can store ciphertext without becoming the readable file cabinet. In the production path, the same rule becomes a Forseti-style policy contract: release authority is minted only for this action, this facility, this quorum, this permit, inside this time window, and then it expires.

That is the hard-to-copy part. There is no vault key to steal, no funeral-home superuser to bribe, no lab credential that silently widens consent, and no broker who can persuade one insider to route remains commercially. The authority is split, conditional, and dying by design.

FinalQuorum is for families, donors, county medical examiners, funeral homes, medical schools, and transport services that need to prove dignity was enforced before custody moved. It turns “please trust us” into “the release could not happen unless the deceased’s rules were satisfied.”

That’s the idea: co-control the dead without trusting the living, and make every forbidden route cryptographically impossible to approve alone.

## What it is

A [Next.js](https://nextjs.org) app secured with [TideCloak](https://tidecloak.com) — decentralized identity where keys are split across a network, so **no single server (not even this app) ever holds a usable copy**. Login, sessions, and the app's sensitive data are protected by that model.

## Prerequisites

- **Node.js 20+**
- **Docker** (to run TideCloak locally)
- **`jq`** and **`curl`** (used by the init script)

## Run it locally

**1. Start TideCloak** (the public dev image — has a pre-configured entrypoint, do *not* append `start-dev`):

```bash
docker run -d --name tidecloak -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=password \
  tideorg/tidecloak-dev:latest

# wait until it answers:
until curl -sf http://localhost:8080 >/dev/null; do sleep 3; done
```

**2. Install and initialise** (the init script wires up TideCloak — see below):

```bash
cd app
npm install
npm run init
```

**3. Start the app:**

```bash
npm run dev
```

Open **http://localhost:3000**.

## Initialising TideCloak (what `npm run init` does)

`npm run init` runs [`init/tcinit.sh`](app/init/tcinit.sh) against your local TideCloak and:

- creates the **`nextjs-test`** realm and the **`myclient`** client,
- enables the **Tide IdP** and **IGA** (identity governance),
- creates an **`admin`** user and prints an account-link invite,
- writes the adapter config to **`tidecloak.json`**, which the app reads.

TideCloak admin console: **http://localhost:8080** (`admin` / `password`).

## Using it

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

---

Built on [TideCloak](https://tidecloak.com). The product story is in **[pitch.md](pitch.md)**.
