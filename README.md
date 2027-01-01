# Sanchay

> A workspace for Indian mutual fund distributors that opens with one answer: **who should I call today?** **[Try the demo](https://heetsanghvvii.github.io/sanchay/)** · **[Read the PRD](docs/PRD.md)** · **[Business plan](docs/Business_Plan.pdf)**

![Dashboard with the daily call list, SIP book and AUM](docs/images/dashboard.png)

**Status:** working prototype. All 128 clients, 40 funds and fund houses are made up. No real orders, KYC or market data, and no real users yet.

## The idea

A small distributor looks after many clients alone. Back-office tools show balances, but not which client is about to leave. A stopped SIP or a risky portfolio is usually noticed late.

Sanchay puts a short call list first, with a plain reason next to every name.

## The calls I made

| Decision | Why |
|---|---|
| **The call list uses fixed rules, not AI** | The distributor must be able to see the reason and disagree with it |
| **Commission is never part of the fund score** | A score that quietly favours higher commission would break trust. The commission is shown, not hidden |
| **Risk profile picks the fund type, then the score picks the fund** | My first version suggested a small-cap fund to a moderate client because it scored highest. That was wrong |
| **Every total is worked out from client purchases** | If the dashboard and the client page disagree, nobody trusts either |
| **Made-up fund names** | Invented returns beside real fund names would mislead |

## What you can try

1. Mark a client as called and watch the list move on.
2. Open a fund to see its strengths, concerns and how its score is built.
3. Plan a goal, find the SIP that reaches it and print the proposal.
4. Onboard a made-up client, then place a simulated order.
5. Change the firm name and colour, and see the client's phone view update.

![A printable proposal with commission and risk shown](docs/images/proposal.png)

## For developers

React, TypeScript and Vite. Charts are hand-drawn SVG. Nothing leaves the browser: notes, goals and orders are kept in local storage.

```bash
npm install
npm run dev
npm test        # XIRR, SIP growth, totals, oldest-first selling, scores
```

I wrote the brief and product rules, and built it with AI coding tools.
