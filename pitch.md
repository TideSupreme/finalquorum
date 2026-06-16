Hello, Sharks!

A body should never be cremated, dissected, transferred, or sold because one living person had the right password.

The Harvard morgue scandal, Sunset Mesa, and funeral-home cremation mixups all expose the same terrible control failure: human remains move through paper files, institutional custody, and back-office authority. Families are asked to trust that a funeral director, lab manager, courier, registrar, or relative will do the right thing. When that person is careless or corrupt, the dead have no control system left.

We built FinalQuorum: a TideCloak-powered release gate for human remains. A donor or family creates a disposition rule, names the exact action, exact facility, required parties, county permit, medical-school boundary, and expiry window. Then any cremation, transport, or anatomy-lab transfer request is checked against that rule. The screen says what conditions were collected, what is missing, when the authority dies, and the only two outcomes that matter: release permitted or release denied.

The reason this takes TideCloak is that FinalQuorum cannot have a master key. With an ordinary app, somebody always becomes the custodian: the funeral home admin, the university database operator, the SaaS vendor holding encryption keys, or the county portal that can flip a row from denied to approved. TideCloak changes the shape of the system. Tide login proves a real operator is present without turning that operator into an override. Server-side Tide token verification means the release request is not just unsigned JSON. Tide `doEncrypt` seals private donor instructions, approvals, and audit packets on the client, so the app can store ciphertext without becoming the readable file cabinet. In the production path, the same rule becomes a Forseti-style policy contract: release authority is minted only for this action, this facility, this quorum, this permit, inside this time window, and then it expires.

That is the hard-to-copy part. There is no vault key to steal, no funeral-home superuser to bribe, no lab credential that silently widens consent, and no broker who can persuade one insider to route remains commercially. The authority is split, conditional, and dying by design.

FinalQuorum is for families, donors, county medical examiners, funeral homes, medical schools, and transport services that need to prove dignity was enforced before custody moved. It turns “please trust us” into “the release could not happen unless the deceased’s rules were satisfied.”

That’s the idea: co-control the dead without trusting the living, and make every forbidden route cryptographically impossible to approve alone.
