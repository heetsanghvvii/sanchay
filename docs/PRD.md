# Sanchay PRD

**Owner:** Heet Sanghvi · **Stage:** prototype with made-up data · **Updated:** 1 January 2027

Nothing here has been tested with distributors. Beliefs, prices and targets are marked as assumptions.

## 1. Who it is for

An independent mutual fund distributor in India, with roughly 50 to 300 clients and little or no staff. They earn trail commission: a small yearly share of the money clients keep invested. So when a client stops a SIP or leaves, next month's income falls too.

## 2. The problem I believe exists

- Client facts sit in several places, so follow-up depends on memory.
- A stopped SIP is noticed late, when the client has already decided.
- Making a proposal takes long enough that some never get made.

**Riskiest assumption:** distributors lose clients because they call too late, not because they lack time to call at all. If that is wrong, the call list is the wrong first feature.

## 3. The one job

*When I start my day, show me which clients need me and why, so I call before they leave.*

| Order | Rule | Why this order |
|---|---|---|
| 1 | SIP stopped in the last two months | The client has already acted |
| 2 | Equity share outside the client's risk range | The client may panic in the next fall |
| 3 | No contact for 150 days | A slow risk, but easy to fix |

A client who matches several rules ranks higher. Ties go to the larger portfolio. That tie-break favours bigger clients, and is worth watching.

## 4. Version 1

**In:** dashboard, clients, fund explorer, goals and proposals, simulated orders, branding, reports.

**Out, and why**

| Cut | Reason |
|---|---|
| Real orders and KYC | Needs regulated partners. Prove the call list first |
| Live fund data | Costs money and adds no proof at this stage |
| Logins and teams | The first user works alone |
| WhatsApp sending | Needs consent and approval. A call is the habit to test first |

## 5. Trust rules

- The fund score is 30% three-year return, 25% five-year return, 25% Sharpe ratio and 20% low cost. Commission plays no part.
- Commission appears on every fund page and every proposal.
- Returns on holdings under a year old are not turned into a yearly rate.
- A proposal says plainly when a plan falls short, and by how much.

**Known weakness:** funds are ranked within equity, hybrid or debt. That is broad: a liquid fund and a gilt fund do different jobs. Next version should rank within the category.

## 6. Business model (assumptions)

**Solo: ₹999 a month** for up to 150 clients. **Team: ₹1,999** for up to 500 clients, with staff logins (not built). The distributor pays. Investors pay nothing.

| The demo distributor | |
|---|---|
| Money managed | ₹4.15 Cr across 128 clients |
| Trail commission | about ₹33,500 a month, or 0.97% a year |
| Sanchay's price as a share of that | about 3% |
| Money that must be kept to cover the fee | about ₹12.4 lakh (₹11,988 a year ÷ 0.97%) |
| In clients | about 4 average clients who would otherwise have left |
| Left from each ₹999 after ₹150 hosting and support and a 2% payment fee | about ₹829, before a licensed fund data feed |

Four saved clients a year is a real ask for a 128-client business. So the pitch can't rest on retention alone: time saved on proposals and reports has to carry part of it. If the pilot saves fewer than two clients, I would test a lower price or charge for proposals instead.

## 7. Where AI fits

| Job | Decision |
|---|---|
| Who to call | **No.** Three visible rules can be checked and argued with |
| Fund strengths and concerns | **No.** They are facts from the numbers. Made-up facts would be harmful |
| Turning call notes into tasks | **Later.** Saves typing, and the distributor confirms each task |
| Choosing a fund for a client | **Never.** A person is responsible for that |

## 8. How I would test it

Ten distributors, eight weeks, starting with their own client list in a spreadsheet.

| Question | Target |
|---|---|
| Do they open the list? | 7 of 10 use it at least 3 days a week |
| Do calls happen? | Half of listed clients called within 7 days |
| Does it matter? | 1 in 5 stopped SIPs restarted within 60 days |
| Will they pay? | 4 of 10 pay ₹999 |

**Stop rule:** if fewer than 4 of 10 still open the list in week 4, the problem is not late calls. I would stop and rethink.

These are goals, not results.

## 9. Before real use

Consent and data protection review, distributor registration checks, a licensed data source, real order and KYC partners, secure accounts, and a tax review of the gains report, which uses simplified rules.
