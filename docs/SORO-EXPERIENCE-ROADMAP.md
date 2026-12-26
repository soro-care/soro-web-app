# Soro experience roadmap

Reviewed 10 October 2026. This records the original product and architecture proposal, before the experience implementation. Its gap descriptions are historical. See [current implementation and validation](SORO-EXPERIENCE-SETUP.md) for completed work and remaining limits. Basis: a read-only audit of the client/server and the public Lagos Life experience. No private user records or analytics were inspected. Build/test results do not constitute clinical validation.

## Product direction

Build a culturally familiar wellbeing companion with a small world to explore: **notice how you feel → choose a useful action → reflect → connect when you want**. A garden, avatar space and short stories make progress tangible. Care remains available directly from ordinary navigation, without game completion or points.

The public Lagos Life site shows an explorable city, familiar venues, community indicators and a MindSpace Wellness Centre. Venue participation requires an account; that authenticated experience was not reviewed. Displayed visitor counts were not independently verified. The relevant design hypothesis is that place, local recognition and agency encourage exploration. Their actual effect on retention would need testing. Soro should develop original artwork, stories and mechanics.

Start with Nigerian adults, especially students and early-career users. This is a proposed initial audience, not an existing age-control claim. Minors require a separate safeguarding, consent, provider and moderation design.

## Current foundation and concrete gaps

| Area | Observed in code | Next improvement |
| --- | --- | --- |
| Daily check-in | Mood entries persist; every selected mood leads to the same coping list, whose cards are static divs | Context-sensitive suggestions that launch real activities, optional feedback, a clear next step |
| Safe Space | Encrypted saved threads, optional AI with consent, limited context and usage caps | Streamed conversation, reviewed activity tools, user-controlled memory and deletion, useful degraded mode |
| Insights | 30-day entry counts and optional generated reflection | Timeline, data coverage, optional context, helpfulness feedback and explanation of each insight |
| Survey | Mandatory initial 12-question experience; one mutable survey record per user | Immediate low-disclosure value; optional progressive onboarding; separate professional intake and longitudinal assessment records |
| Community | Echo stories, comments, reactions, reports and moderation; PSN applications and training | Moderated circles, invitations, blocking and shared activities; keep peer-counselor training distinct |
| Mobile | Existing responsive layouts, safe-area and reduced-motion work | Keyboard/short-screen validation, consistent navigation, accessible equivalent to the world view, actual low-data behavior |

Evidence: `client/src/app/(client)/home/page.tsx`, `client/src/app/(client)/layout.tsx`, `client/src/app/(client)/mood-reports/page.tsx`, `server/src/modules/safespace/`, `server/src/modules/mood/`, `server/src/modules/echo/`, `server/prisma/schema.prisma`.

## A distinctive experience

**Today:** one welcoming screen, optional check-in and one suggested next action. Language and tone are user-selected; Nigerian English/Pidgin are reviewed with intended users rather than generated as stereotypes. Do not require medication or substance information to access a simple activity.

**Soro World:** a lightweight illustrated courtyard or neighbourhood. The Quiet Garden opens a reviewed grounding activity; Story Corner offers an everyday scenario; the Community Bench opens circles; the Care Studio opens professional support. A normal list offers every destination, and a calm appearance remains available. Start with 2D assets; evaluate richer graphics only after testing low-end Android performance and data usage.

**Everyday stories:** short, authored branching scenes about exams, difficult housemates, job searching, comparison, family expectations and commute stress. A fictional scenario can practise asking for clarity or support. Choices receive thoughtful explanations, not a single moral score. Stories are curated and reviewed before publication; live AI may support optional reflection afterward. Never infer a diagnosis or real-world risk from a player's fictional choices.

**AI buddy:** clearly labelled AI with modes such as “Listen”, “Help me reflect”, “Practise a conversation” and “Find a next step”. It can offer an approved activity or preview a booking/share action for confirmation. Optional memory is inspectable, editable and revocable. It should encourage real-world support and healthy stopping points. Voice can follow after text safety, privacy, latency and cost are understood; avoid passive voice-emotion inference.

**Personal space:** activities can unlock plants, patterns or avatar accessories. Progress survives rest days. Reward practice and helpful participation, not happy moods, disclosures, hours spent chatting or referrals to distressed friends. No public wellbeing leaderboard, punitive streaks, virtual pet distress, loot boxes or paid access to urgent help.

**Circles and buddies:** launch small facilitated circles for shared interests and situations. Offer cooperative creative challenges and user-initiated invitations. People choose what to share. Add reporting, blocks, moderator availability and escalation before opening direct messages. Mutual peers, trained peer supporters and licensed professionals must be visibly distinct. Matching should use preferences and boundaries rather than diagnosis or a vulnerability score.

## Insights and the path toward health informatics

1. **Descriptive now:** show dated check-ins, optional energy/sleep/context, gaps in coverage and what the user said helped after an activity. Calculate values in application code; the LLM may explain supplied facts. Keep emotion, intensity and valence distinct rather than ranking all emotion labels on a happiness scale.
2. **Personal patterns after sufficient observations:** explain associations with time window, sample count and missing data. “You reported feeling calmer after three walks” is an illustrative future output, not a finding from Soro users. It does not establish that walking caused the change. Ask whether an observation fits the user's experience and allow dismissal.
3. **Evaluated prediction later:** define a specific outcome and decision first, obtain appropriate consent, collect longitudinal measurements, compare with simple baselines, validate on held-out and external data, test calibration and subgroup performance, and involve clinicians. Abstain when evidence is insufficient. Do not turn chatbot prose into disorder percentages or suicide prediction scores.

Repeated clinically reviewed questionnaires require separate assessment sessions and instrument versions. A user-controlled professional summary should preview the exact dates and fields being shared; private journals should not become administrator analytics. Institutional reports should be aggregate with small-group suppression, never identifiable mental-health rankings for schools or employers.

## Fix before expanding reach

- Connect the coping cards to working tools. Repair Echo story URLs: sharing currently uses a story ID under a route interpreted as a room slug. Give shared stories a dedicated route and visibility checks.
- Align Echo success copy with moderation state: held-for-review content must not be described as publicly posted. Route “Talk to someone” to actual support.
- Unify the two keyword-based crisis implementations. Remove pseudo-confidence claims. Add professionally reviewed Nigerian support resources with verification dates, clear operating hours and honest monitoring status. Rules and model outputs may miss urgent situations; keep support directly accessible without a detector deciding eligibility.
- Normalize comments, reactions and reports into relational tables, deduplicate reports, add stable pseudonymous identities and block controls, and prevent report brigading before social growth.
- Minimize sensitive survey access, paginate admin queries, audit access and test complete account export/deletion, including pseudonymous chat records. Existing encryption and role checks are useful but not a complete privacy programme.
- Confirm email domain verification and live receipt. Previous logs showed an unverified Resend sender; its current external status was not rechecked in this review.

## Architecture and budget

Retain Next.js, NestJS, PostgreSQL/Prisma, Cloudinary and the current modular application. No rewrite, microservice split, expensive 3D engine or new data warehouse is justified by this proposal.

Add focused modules/data for activity definitions and completions, versioned story choices, quest/reward events, assessment sessions, optional preferences/memory, consent records, circle membership and buddy invitations. Uniquely key reward events and commit activity completion/reward together so retries cannot award twice. Separate game choices from health observations.

Use ordinary database queries for early insights. Run summaries and email through durable jobs/outbox processing; add dedicated workers and shared rate-limit storage as deployment grows. Provider adapters should remain replaceable. Record operational latency, errors and capped token cost without logging private content. A quota counter is not a complete currency-spend ceiling: enforce model allowlists, maximum context/output, concurrency and a server-side cut-off too.

For a zero-paid-AI prototype, use reviewed scripted conversations and branching activities; label them as guided tools. Own-hardware models can be tested locally, but reliable public hosting still needs compute, power and operations. For production private conversations, select a provider and plan whose terms fit the use, with appropriate data-processing controls and a strict application budget. Review model behavior on Nigerian English/Pidgin before release. Do not route sensitive journals into a generic free API merely because a key works.

Google's current Gemini API terms explicitly exclude sensitive/personal information from Unpaid Services, restrict clinical/medical-advice uses, and constrain applications likely to be accessed by under-18s. Billing status and a configuration flag alone do not establish fitness for this product.

## Delivery sequence and release criteria

| Stage | Deliverable | Evidence before expansion |
| --- | --- | --- |
| Foundation | Repair broken action/share flows, moderation feedback, local support, consent/access/deletion gaps and email configuration | Permission/abuse/recovery tests; reviewed support resources; real email receipt; keyboard and mobile checks |
| First complete experience | Today → optional check-in → one of three working activities or a small reviewed story set → optional AI reflection → personal-space reward | Server-persisted completion, idempotent rewards, no lost progress on refresh, bounded AI cost, helpfulness feedback, 320px and low-end Android checks |
| Understanding and community | Weekly observations, previewed professional sharing, facilitated circles and opt-in invitations | Sample-size/coverage correctness, moderation capacity, consent revocation, block/report tests and deletion coverage |
| Research | A defined, clinically supervised outcome study | Appropriate research/privacy review, valid instruments, external validation, uncertainty and subgroup assessment |

Pilot with a small invited adult cohort before broad marketing. Use repeat voluntary helpful sessions, self-reported helpfulness, successful human-support connections and opt-outs alongside retention, moderation load, response latency and cost. Do not equate daily active use, a badge or positive sentiment with a clinical improvement.

## Sources

- Public design reference: https://lagoslife.eliysites.com/
- Gemini API terms: https://ai.google.dev/gemini-api/terms
- WHO health AI guidance: https://www.who.int/publications/i/item/9789240084759
- APA chatbot/wellness advisory: https://www.apa.org/news/press/releases/2025/11/ai-wellness-apps-mental-health
- NICE NG225 recommendations, section 1.6: https://www.nice.org.uk/guidance/ng225/chapter/Recommendations
