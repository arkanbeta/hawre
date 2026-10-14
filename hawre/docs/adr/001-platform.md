# ADR 001 — One TypeScript app with a private relational backend

Status: proposed · Date: 2026-10-11

## Context

The project needs an original Kurdish UI, shareable invitations, durable results, private creator answers, content versioning and a GitHub portfolio that another developer can understand.

## Decision

Use React through Next.js with TypeScript, PostgreSQL and a maintained authentication system. Keep domain logic, server-only database access and UI components separate inside one repository. Expose narrow route contracts rather than database objects. Choose exact versions and service providers when implementation starts.

## Why

One language across the browser and server reduces the initial learning burden. Relational constraints help maintain quiz versions and atomic results. A conventional repository supports code review, automated tests, documentation and deployment outside this assistant's environment.

## Alternatives

- Static-only sharing would require encoding answers in a URL or browser-accessible state, undermining private scoring. Suitable only for a clearly labeled UX demo.
- Browser-to-database designs can work with carefully enforced policies, but private-key access and scoring still need a trusted server boundary.
- A separate backend service or microservices would increase deployment and authentication complexity before there is evidence they are needed.

## Consequences

Hosting and a database will need an operating budget. Creator authentication and transactional scoring must be implemented and tested. No provider or framework automatically makes the application secure. A future hosting choice that needs a different runtime should be captured in a new ADR before code is adapted.

Reference: [Next.js data security](https://nextjs.org/docs/app/guides/data-security).
