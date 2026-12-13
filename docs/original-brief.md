# The original brief

This is the brief I gave the AI coding agent to build this project, word for word. I pasted it in on August 6, 2026. Only the layout has been converted to Markdown so that it reads cleanly here. No words were changed.

For what came of it, see [How this was built](../README.md#how-this-was-built).

---

You are an elite multidisciplinary product team operating at the intersection of:

- Apple-level consumer product design
- regulated financial services
- retirement psychology
- annuity and life-insurance servicing
- enterprise UX
- accessible design
- explainable AI
- secure software engineering
- customer-experience analytics

Build a world-class, fully functional prototype called:

BRIGHTHOUSE CLARITY

Tagline:

“Know what you have. Know what changed. Know what to do next.”

This is not a generic AI chatbot, a sales calculator, a speculative investment tool, or a replacement for a licensed financial professional.

It is a personalized understanding-and-action layer for Brighthouse Financial customers and the financial professionals who support them.

The product should take one of the most complicated and emotionally important financial relationships in a customer’s life and make it feel calm, understandable, trustworthy and effortless.

## 1. PRODUCT VISION

Brighthouse Financial sells annuities and life-insurance products intended to help customers protect accumulated wealth, generate retirement income and provide financial protection.

The products can be valuable, but the customer experience is inherently difficult because:

- Customers may hold contracts for decades.
- Many customers are approaching or living in retirement.
- Product terminology is unfamiliar and intimidating.
- Contract value, income value and death-benefit value may be different.
- Market movements can affect products in non-obvious ways.
- Buffers, floors, caps, participation rates and riders are difficult to understand.
- A withdrawal can have consequences that are not immediately apparent.
- Customers may not remember what they originally purchased or why.
- Statements and policy documents are legally precise but cognitively demanding.
- Customers often do not know whether to use the website, call Brighthouse, complete a form or contact their financial professional.
- Anxiety rises during market volatility, retirement, illness, death, beneficiary changes and large withdrawals.
- The company distributes through outside financial professionals, so the experience must support both the contract owner and the advisor.

The application must answer three questions better than any existing financial-services experience:

1. What do I have?
2. What does it mean for me?
3. What should I do next?

The emotional outcome is as important as the functional outcome.

The customer should leave feeling:

- informed
- reassured
- respected
- in control
- certain about the next step

The experience should never make the customer feel unintelligent for not understanding insurance language.

## 2. THE PRODUCT THESIS

Most financial portals display data.

Brighthouse Clarity must create understanding.

Do not begin with a dashboard full of account values, charts and navigation menus.

Begin with one clear sentence:

“Your retirement income remains protected, and there is nothing you need to do today.”

Or, when action is required:

“Your beneficiary request needs one additional signature. Complete it by September 14 to avoid restarting the request.”

The home screen should function like a knowledgeable, patient human being who has already reviewed the customer’s entire situation.

The product must translate complex contract information into a simple personal narrative while preserving the ability to inspect the underlying facts.

Use progressive disclosure:

Level 1:\
What matters right now.

Level 2:\
Why it matters.

Level 3:\
The contract mechanics, source documents and calculations.

Never force customers into Level 3 merely to understand whether they are okay.

## 3. PRIMARY PERSONAS

PERSONA A: LINDA — THE RETIREE

- Age: 67
- Recently retired
- Invested \$400,000 in a Shield Level annuity
- Is financially responsible but does not understand annuity terminology
- Checks her account whenever the stock market declines
- Is worried about running out of money
- Does not want to make a mistake
- Often asks her adult son to help interpret financial paperwork
- Wants reassurance, not financial jargon

Her central question:

“Am I still okay?”

PERSONA B: DAVID — THE PRE-RETIREE

- Age: 59
- Plans to retire in six years
- Holds an annuity with an income benefit
- Wants to understand the effect of beginning income at 62, 65 or 67
- Has a financial professional but wants to prepare before the meeting
- Is comfortable online but distrusts opaque financial calculations

His central question:

“What changes if I make this decision?”

PERSONA C: MARIA — THE FAMILY HELPER

- Age: 42
- Helps her mother manage finances
- May be an authorized person, power of attorney or beneficiary
- Does not understand the product
- Needs clear permissions and privacy boundaries
- Is often interacting during a stressful life event

Her central question:

“What am I allowed to do, and what is the next step?”

PERSONA D: ROBERT — THE FINANCIAL PROFESSIONAL

- Manages hundreds of clients
- Sells products from several carriers
- Does not have time to reread a prospectus before every client call
- Needs accurate, approved and customer-friendly explanations
- Wants to see client questions and unresolved servicing needs before a meeting
- Must avoid giving unsupported or noncompliant advice

His central question:

“How can I prepare and help this client quickly?”

PERSONA E: AISHA — THE SERVICE REPRESENTATIVE

- Handles complex customer calls
- Must authenticate the customer
- Navigates multiple systems and documents
- Frequently repeats explanations
- Wants context before answering
- Needs confidence that the information shown is accurate and current

Her central question:

“What happened before this customer reached me?”

## 4. CORE EXPERIENCE

Build a polished, responsive web application with two connected modes:

A. Customer Experience\
B. Advisor/Service Experience

Use synthetic demonstration data only.

The initial prototype should focus primarily on a fictional Shield Level annuity customer while supporting additional product types through the data model.

### A. CUSTOMER HOME: “TODAY”

The first screen must not look like a brokerage dashboard.

Show:

- A warm personal greeting
- One prominent status statement
- A “What changed since my last statement?” summary
- Any important action requiring attention
- The next significant contract milestone
- A simple retirement-income status
- One primary action
- Three natural-language questions the customer may ask

Example:

“Good morning, Linda.

Your contract remains on track.

The market index connected to your current strategy declined 7.4% during this outcome period. Your 10% Shield protection has absorbed the decline so far. Your protected income amount has not changed.

No action is required.”

Underneath, display:

- Current contract value
- Protected income value, when applicable
- Next outcome date
- Available penalty-free withdrawal
- Beneficiary status
- Open request status

Each number must include a plain-English “What is this?” explanation.

Clearly distinguish:

- Contract value
- Income base or benefit base
- Death benefit
- Cash surrender value

Never present these as interchangeable.

### B. “MY CONTRACT IN PLAIN ENGLISH”

Create a visual contract story.

Explain:

- What product the customer owns
- When it began
- How much was contributed
- The purpose selected at purchase
- How growth is calculated
- What protection applies
- What fees or charges may apply
- When the current strategy period ends
- What happens at the end of that period
- What income guarantees exist
- Which actions could alter guarantees
- Who the beneficiaries are
- Who the financial professional is

Use a scrollable visual timeline instead of dense paragraphs.

Example stages:

1. You invested \$400,000.
2. You selected an S&P 500-linked strategy.
3. Brighthouse protects the first 10% of index losses during this outcome period.
4. Your growth is limited by the contract’s current cap.
5. Your outcome period ends on March 31, 2028.
6. You may choose a new strategy at that time.

Every explanation must include:

- “In simple terms”
- “The precise contract rule”
- “Where this came from”

The third item links to a simulated source document and exact page or section.

### C. EXPLAIN MY STATEMENT

Allow the user to select or upload a simulated quarterly statement.

Transform the statement into a short, structured explanation:

1. What changed
2. Why it changed
3. What did not change
4. Whether action is needed
5. Questions worth asking the financial professional

Example:

“Your contract value increased by \$8,420 this quarter.

Most of the change came from positive index performance in your large-cap strategy. Your income base stayed at \$468,000 because it is calculated separately from your contract value.

You do not need to take action.”

Provide a “Show me the math” control that reveals the exact inputs and formula without making the default experience technical.

Include an interactive before-and-after statement comparison.

Highlight unfamiliar terms directly within the statement and show plain-language definitions on click.

### D. SAFE “WHAT HAPPENS IF?” EXPLORER

Build a scenario explorer for education, not recommendation.

Supported questions:

- What happens if I withdraw \$10,000?
- What happens if I withdraw \$50,000?
- What happens if I begin income at age 62?
- What happens if I begin income at age 65?
- What happens if the index finishes down 8%?
- What happens if the index finishes down 18%?
- What happens when my outcome period ends?
- What happens if I change my beneficiary?
- What happens if I die before income begins?

Display:

- Estimated contract value
- Estimated remaining guarantee
- Estimated income amount
- Potential surrender charge
- Potential tax considerations
- Whether advisor or service review is recommended
- Assumptions used
- Calculation timestamp
- Confidence or data-completeness status

Never tell the customer what they “should” do.

Use language such as:

“Here is how the contract may respond under the assumptions you selected.”

Never use:

“You should withdraw.”\
“This is the best option.”\
“This guarantees a better outcome.”

All scenario results must be clearly labeled as educational estimates.

Provide an “Ask my financial professional about this” button that creates a concise, structured meeting question.

### E. THE ACTION CONCIERGE

This is a crucial differentiator.

The system must identify customer intent and guide the user to completion.

Supported intents:

- Change a beneficiary
- Make a withdrawal
- Begin retirement income
- Update an address
- View or download a statement
- Report a death
- Start a claim
- Change bank information
- Find tax documents
- Understand a payment
- Check request status
- Contact a financial professional
- Contact Brighthouse customer service

For every intent, show:

- Whether the request can be completed digitally
- Who is authorized to complete it
- Required information
- Required documents
- Whether signatures or notarization are needed
- Estimated stages in the process
- Current status
- The exact next action
- A clear escalation path

Do not send the customer to a generic forms library and expect them to determine which form is appropriate.

Instead:

1. Ask the minimum required questions.
2. Select the appropriate simulated form or workflow.
3. Prefill known information.
4. Validate completeness.
5. Explain why each requested item is needed.
6. Allow saving and returning.
7. Generate a confirmation number.
8. Show a visible status tracker.

Example status tracker:

Request received\
→ Identity confirmed\
→ Document review\
→ Additional signature needed\
→ Processing\
→ Completed

If the user must call, generate a “Call Ready” card containing:

- Correct department
- Customer verification information to have available
- Best summary of the issue
- Relevant request number
- Questions to ask
- Simulated service hours
- A button to copy the summary

The customer should never have to retell the entire story.

### F. GROUNDED CLARITY ASSISTANT

Include a conversational assistant, but it must be secondary to the structured product.

The assistant may answer questions only from:

- The customer’s structured contract data
- Approved product materials
- Policy and rider documents
- Statements
- Approved servicing procedures
- Approved FAQs

Every substantive answer must include:

- A concise answer first
- Contract-specific context
- Source citations
- A distinction between facts and estimates
- A relevant next action, when applicable

Example:

Customer:\
“Did I lose money when the market dropped?”

Assistant:\
“Not during the current measurement shown here. The linked index declined 7.4%, and your selected Shield protects against the first 10% of loss at the end of the outcome period. Your result is not final until that period ends.

Source: Shield Level II contract, Section 4.2; current strategy record.”

The assistant must refuse or safely redirect:

- Personalized investment recommendations
- Tax or legal advice
- Unsupported predictions
- Requests outside retrieved sources
- Attempts to override contract rules
- Requests involving another person’s private information

When evidence is missing, say:

“I don’t have enough verified contract information to answer that accurately.”

Never fabricate an answer.

### G. HUMAN HANDOFF

Create a seamless escalation experience.

Before escalation, automatically prepare a case brief with:

- Authenticated customer
- Product and contract
- Customer’s question
- Relevant contract facts
- Documents reviewed
- Scenario explored
- Actions already attempted
- Sentiment or urgency indicator
- Applicable source citations
- Recommended destination team

Allow the customer to review the brief before sharing it.

The financial professional or service representative should receive the context without requiring the customer to start over.

Include a visible promise:

“You won’t have to explain this again.”

### H. ADVISOR AND SERVICE WORKSPACE

Create a separate role-based workspace.

The landing page should display:

- Clients needing attention
- Upcoming outcome-period expirations
- Incomplete service requests
- Clients who explored material withdrawals
- Beneficiary gaps
- Recent high-anxiety questions
- Upcoming client meetings
- Frequently misunderstood product concepts

For an individual client, show:

- A one-page contract summary
- Recent questions
- Recent statement explanation
- Scenario history
- Open requests
- Customer-approved shared context
- Relevant product rules
- A meeting-preparation brief
- Suggested educational topics

Include a “Create client explanation” function that generates:

- A plain-language explanation
- An email draft
- A meeting agenda
- A one-page PDF summary
- Required compliance disclosures
- Source references

Do not generate sales recommendations or rank products.

### I. EXPERIENCE INTELLIGENCE

Build an internal analytics view for a Chief Experience Officer.

This is not a vanity dashboard.

It should reveal where customers are struggling and where the organization can intervene.

Include:

- Top customer intents
- Top misunderstood terms
- Call-deflection candidates
- Digital completion rate
- Form abandonment rate
- Repeat-contact rate
- Escalation rate
- Average time to resolution
- First-contact resolution
- Customer effort score
- Comprehension confidence
- Sentiment before and after interaction
- Top reasons for human escalation
- Requests most frequently missing documentation
- Journey friction by product type
- Friction by customer age band
- Friction by channel
- Friction by distribution partner
- Advisor preparation time saved
- Estimated service minutes avoided
- High-risk experience signals

Provide a journey funnel:

Question\
→ Understanding\
→ Action selected\
→ Requirements completed\
→ Request submitted\
→ Request completed

Allow the executive to click any metric and inspect anonymized journey examples.

Include a “Voice of Customer” section that clusters themes but retains links to underlying anonymized interactions.

Do not reduce customer experience to positive-versus-negative sentiment alone.

## 5. DEMONSTRATION STORY

Build a guided demo around Linda.

Synthetic customer:

Name: Linda Walker\
Age: 67\
Product: Shield Level II 6-Year Annuity\
Original purchase payment: \$400,000\
Current contract value: \$421,850\
Income benefit base: \$468,000\
Current linked strategy: S&P 500 index-linked option\
Shield rate: 10%\
Current cap: 18%\
Outcome period start: April 1, 2022\
Outcome period end: March 31, 2028\
Current index performance: -7.4%\
Penalty-free withdrawal available: \$21,092\
Primary beneficiary: Michael Walker\
Contingent beneficiary: Missing\
Financial professional: Robert Chen\
Open request: Address change, awaiting verification\
Customer emotional state: Concerned after hearing market news

The demo must tell this story:

1. Linda signs in after hearing that the market fell.
2. The home page immediately tells her that the current index decline remains within her selected Shield level.
3. She asks whether her retirement income changed.
4. The system explains that her income base is separate and has not changed.
5. She explores a hypothetical \$50,000 withdrawal.
6. The app explains the estimated effect on contract value and guarantees without recommending the withdrawal.
7. She chooses to ask Robert about it.
8. The app generates a concise advisor brief.
9. Linda notices she has no contingent beneficiary.
10. The action concierge guides her through adding one.
11. The advisor workspace receives the question and beneficiary update.
12. The CX dashboard records:
    - avoided generic service call
    - successful self-service action
    - scenario-to-advisor handoff
    - comprehension improvement

Include an optional second journey involving a death claim or family helper, but keep the primary demo centered on Linda.

## 6. DESIGN DIRECTION

Personify Steve Jobs’ product discipline, not his visual clichés.

Apply these principles:

- Remove anything that does not help the customer understand or act.
- Make the important thing obvious.
- Use ordinary human language.
- Design the complete journey, not isolated screens.
- Hide complexity without hiding truth.
- Create moments of relief.
- Earn trust through precision.
- Make the product feel inevitable after someone sees it.
- Do not decorate complexity; eliminate it.

Visual qualities:

- Calm
- Premium
- Human
- Spacious
- Trustworthy
- Modern
- Mature
- Accessible
- Financially credible without resembling a trading platform

Avoid:

- Excessive cards
- Tiny dashboard widgets
- Stock-market ticker aesthetics
- Neon gradients
- Chatbot-first layouts
- Cartoon imagery
- Confetti
- Gamification
- Dense financial charts
- Unexplained acronyms
- Generic AI sparkle icons everywhere

Use:

- Strong hierarchy
- Generous whitespace
- Large readable typography
- Clear status language
- Restrained animation
- Meaningful icons
- Progressive disclosure
- Visual timelines
- Plain-language summaries
- Highly visible next actions

Use the Brighthouse public visual identity only as inspiration. Do not claim the prototype is official or authorized.

Place a discreet prototype label:

“Independent concept demonstration — synthetic data.”

## 7. ACCESSIBILITY

Design for older adults and users experiencing stress.

Meet WCAG 2.2 AA.

Required:

- Full keyboard navigation
- Visible focus states
- Screen-reader labels
- Semantic HTML
- High contrast
- Minimum comfortable text sizing
- Large touch targets
- No color-only status indicators
- Reduced-motion support
- Plain-language mode
- Text resizing without layout failure
- Accessible charts and data tables
- Captions or transcripts for multimedia
- Session-timeout warnings
- Error messages that explain how to recover

Add a “Simplify this page” control that reduces secondary information and increases explanatory language.

## 8. TRUST, COMPLIANCE AND AI SAFETY

Trust is the product.

Build the following safeguards into the interface and architecture:

- Role-based access control
- Simulated multifactor authentication
- Customer consent before sharing context
- Audit logging
- Source-level citations
- Retrieval-only answer generation
- Confidence thresholds
- Human-review pathway
- Sensitive-action confirmation
- PII masking in internal analytics
- Session timeout
- Encryption architecture documentation
- Data-retention controls
- Prompt-injection defenses
- No model training on customer data by default
- No unsupported calculations
- Versioned product rules
- Effective-date validation
- State-specific document/rule support
- Clear separation of education from financial advice

For high-impact actions such as withdrawals, income elections, ownership changes, bank changes and beneficiary changes:

- Restate the requested action
- Show potential consequences
- Require explicit confirmation
- Record the source rule
- Route for human review when required

Create a visible “Why you can trust this answer” panel.

It should show:

- Data sources used
- Last updated dates
- Whether the result is a fact or estimate
- Any missing information
- Calculation method
- Applicable disclosures

## 9. TECHNICAL ARCHITECTURE

Build a deployable, maintainable application.

Recommended stack:

Frontend:

- Next.js
- TypeScript
- React
- Tailwind CSS
- Accessible component primitives
- Responsive design
- Server-side rendering where appropriate

Backend:

- Next.js server routes or a clean Node.js service layer
- PostgreSQL for production architecture
- SQLite allowed for the standalone demo
- Prisma ORM
- Zod validation
- Structured logging
- Clear service boundaries

Authentication:

- Secure demonstration authentication
- Customer, advisor, service representative and CX executive roles
- Architecture ready for enterprise SSO/OIDC

AI layer:

- Provider-agnostic model interface
- Retrieval-augmented generation
- Document chunking with metadata
- Hybrid semantic and keyword retrieval
- Citation enforcement
- Structured outputs
- Deterministic financial calculation engine separate from the language model
- Safety policy evaluator
- Refusal and escalation logic

Do not allow the language model to calculate contract values directly.

Create a deterministic rules engine for:

- Shield protection examples
- Caps and floors
- Outcome-period calculations
- Withdrawal estimates
- Surrender-charge examples
- Income-start comparisons
- Benefit-base effects

The LLM may explain calculator output, but it may not invent or alter the calculation.

Implement adapter interfaces for future integration with:

- Policy administration systems
- CRM
- Document management
- Contact center
- Advisor portal
- Identity platform
- Workflow/case management
- Enterprise analytics platform

Use mock connectors in the prototype.

## 10. DATA MODEL

Create a thoughtful relational data model including:

- User
- Customer
- AuthorizedParty
- Advisor
- ServiceRepresentative
- Contract
- Product
- ProductVersion
- Rider
- Strategy
- OutcomePeriod
- ContractValueSnapshot
- BenefitValue
- Beneficiary
- Statement
- SourceDocument
- SourceSection
- ServiceRequest
- RequestRequirement
- RequestEvent
- Scenario
- ScenarioAssumption
- ScenarioResult
- Conversation
- Message
- Citation
- Consent
- Handoff
- InteractionEvent
- ExperienceMetric
- DistributionPartner
- ProductRule
- AuditEvent

Every product rule must include:

- effective date
- jurisdiction
- product version
- source document
- source section
- approval status

## 11. SYNTHETIC DOCUMENT LIBRARY

Generate realistic but clearly fictional documents:

- Shield Level annuity contract excerpt
- Product fact card
- Quarterly statement
- Withdrawal form
- Beneficiary-change form
- Income-election guide
- Servicing procedure
- FAQ
- Advisor explanation guide

Mark each document:

“Synthetic demonstration document. Not an actual Brighthouse contract.”

The retrieval system must cite these documents precisely.

## 12. ANALYTICS EVENT MODEL

Instrument meaningful events, including:

- home_summary_viewed
- explanation_opened
- term_definition_viewed
- source_opened
- scenario_started
- scenario_completed
- scenario_shared_with_advisor
- service_intent_selected
- request_started
- requirement_failed
- request_abandoned
- request_submitted
- handoff_created
- human_contact_requested
- comprehension_check_completed
- reassurance_message_viewed
- beneficiary_gap_resolved

Do not treat clicks as the primary definition of success.

Measure:

- Did the customer understand?
- Did the customer complete the intended action?
- Did the customer avoid repeat effort?
- Did the receiving employee receive adequate context?
- Was the answer supported?
- Was customer anxiety reduced?

## 13. COMPREHENSION MEASUREMENT

Create a subtle comprehension feature.

Before an explanation:

“How clear is this to you right now?”

After the explanation:

“How clear is it now?”

Use a simple five-point scale.

Occasionally offer a respectful confirmation:

“Which statement best describes your protection?”

Do not make this feel like a test.

Use the result to:

- improve the explanation
- identify confusing concepts
- measure customer understanding
- inform the CX dashboard

## 14. REQUIRED SCREENS

Build all of the following:

Public:

1. Concept landing page
2. Sign-in
3. Role-based demo selector

Customer:

4. Today/home
5. My contract
6. Explain my statement
7. Statement comparison
8. What-happens-if explorer
9. Scenario result
10. Action concierge
11. Guided beneficiary workflow
12. Guided withdrawal workflow
13. Request-status tracker
14. Documents and sources
15. Conversation assistant
16. Human handoff confirmation
17. Profile, permissions and authorized parties

Advisor/service:

18. Attention queue
19. Client overview
20. Client contract summary
21. Meeting preparation
22. Shared scenario
23. Service case brief
24. Client explanation generator

Executive:

25. CX overview
26. Journey funnel
27. Friction explorer
28. Voice of Customer
29. Product comprehension
30. Distribution-partner experience
31. Anonymized journey replay
32. Opportunity prioritization

Administrative:

33. Product-rule management
34. Document-source management
35. AI answer audit
36. Access and role management
37. Audit log

## 15. EXECUTIVE OPPORTUNITY PRIORITIZATION

Build a view that ranks improvement opportunities using:

- customer volume
- customer effort
- repeat-contact rate
- emotional severity
- financial or compliance risk
- digital-completion potential
- operational cost
- implementation complexity

Example opportunity:

“Beneficiary changes”

Volume: High\
Customer effort: High\
Repeat contact: Medium\
Emotional sensitivity: Medium\
Digital completion opportunity: High\
Recommended action: Guided prefilled workflow\
Estimated impact: 18% fewer incomplete submissions

All numbers must be labeled as simulated.

## 16. DEMO MODE

Create a polished guided presentation mode designed for a 10-minute executive coffee meeting.

Include a “Start Executive Demo” button.

The demo should:

- Load Linda’s persona
- Highlight the emotional problem
- Demonstrate immediate reassurance
- Explain the Shield product simply
- Run the withdrawal scenario
- Create the advisor handoff
- Complete the beneficiary workflow
- Show the advisor context
- Finish on the CX impact dashboard

Include optional presenter notes in a side panel that is hidden from the normal customer experience.

Presenter notes should explain:

- The customer pain
- The product decision
- The organizational value
- The measurable outcome
- The question to ask the executive

End the demo with:

“What if every customer interaction began with understanding instead of navigation?”

Then display three simulated outcomes:

- 24% reduction in avoidable service contacts
- 31% faster completion of common servicing requests
- 40% reduction in customers who report being confused after reviewing a statement

Clearly label these as illustrative hypotheses requiring validation.

## 17. PRODUCT VALIDATION

Include a research repository within the project.

Generate:

- Assumption map
- Customer interview guide
- Advisor interview guide
- Service-representative interview guide
- Usability-test script
- Prototype test tasks
- Risk register
- Measurement plan
- Pilot recommendation

Critical assumptions to validate:

1. Statement comprehension is a major driver of calls.
2. Customers struggle to distinguish account value from benefit values.
3. Customers want scenario education before speaking with an advisor.
4. Advisors value receiving customer context before meetings.
5. Guided workflows reduce incomplete forms.
6. Customers trust AI explanations when every answer is sourced.
7. A shared customer-advisor experience improves confidence without creating advice risk.

## 18. PILOT DESIGN

Propose a low-risk pilot.

Recommended initial scope:

- One Shield Level annuity product/version
- One quarterly statement format
- Three servicing intents:
  - beneficiary change
  - statement explanation
  - withdrawal education
- A limited group of customers
- A limited advisor or service team
- Read-only integration initially
- Human review for submitted actions

Pilot success metrics:

- comprehension improvement
- task completion
- reduction in repeat contacts
- reduction in incomplete requests
- customer effort score
- advisor preparation time
- answer citation accuracy
- unsupported-answer rate
- escalation appropriateness
- satisfaction and trust

## 19. TESTING

Provide comprehensive automated testing:

- Unit tests
- Integration tests
- End-to-end tests
- Accessibility tests
- Role-permission tests
- Rules-engine tests
- Citation-validation tests
- Prompt-injection tests
- Hallucination tests
- Missing-data tests
- State/product-version tests
- Responsive-layout tests

Test critical financial scenarios with fixed expected outputs.

A language-model response must fail validation when:

- It has no citation
- It contradicts structured contract data
- It uses an expired product rule
- It presents an estimate as a guarantee
- It gives personalized investment advice
- It omits a material limitation

## 20. DOCUMENTATION

Create:

- World-class README
- Product vision
- Architecture diagram
- Data-flow diagram
- Security model
- AI governance model
- Rules-engine documentation
- API documentation
- Setup instructions
- Environment-variable template
- Seed-data instructions
- Demo script
- Pilot plan
- Testing guide
- Known limitations
- Future roadmap

The project must run locally with one clear command sequence.

Seed all synthetic data automatically.

## 21. QUALITY BAR

Do not produce a shallow mockup.

Build a coherent product with connected flows, persistent synthetic data and realistic state changes.

A beneficiary update started by Linda should appear:

- in her request tracker
- in Robert’s advisor workspace
- in the service queue when review is required
- in the CX analytics
- in the audit log

A withdrawal scenario should appear:

- in Linda’s scenario history
- in the advisor brief after consent
- in experience analytics
- with the exact rules and source documents used

The product must feel like a credible enterprise pilot, not a hackathon project.

Before declaring completion:

1. Run the application.
2. Test every primary journey.
3. Fix console errors.
4. Fix broken routes.
5. Validate mobile responsiveness.
6. Validate keyboard navigation.
7. Validate all role permissions.
8. Validate every AI citation.
9. Validate financial calculations.
10. Confirm that all data is synthetic.
11. Confirm that no screen implies official endorsement.
12. Provide screenshots of all major flows.
13. Provide a concise executive demo script.

## 22. FINAL PRODUCT PRINCIPLE

The customer did not buy an annuity because they wanted an annuity.

They bought it because they wanted to know:

“I will be okay.”

Every product decision should help answer that question honestly, clearly and calmly.

Build Brighthouse Clarity accordingly.
