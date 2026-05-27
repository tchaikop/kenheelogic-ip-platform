# Kenheelogic IP Platform - Project Specification

## 1. Project Identity

Kenheelogic IP Platform is a subordinate professional platform connected from the Kenheelogic premium area.

This platform is not a general chatbot, not a general document generator, and not a public landing service.

Its only purpose is to support the following professional IP workflow:

1. Patent gap map analysis
2. Patent candidate ranking and filing portfolio construction
3. Registration-quality-based patent specification generation
4. Technology transfer, licensing, sale, and business development document generation

The Kenheelogic main website handles membership, premium access, payment, public introduction, and external user entry.

This platform only handles the professional workflow after a premium user enters the IP workspace.

## 2. Core Product Principle

The platform must never operate as a black-box AI document generator.

The user must always see:

- What stage is currently running
- What small task is currently active
- What input was used
- What output was produced
- What evidence supports the result
- Whether the AI self-check passed
- Whether rule-based validation passed
- What files can be downloaded for cross-checking
- What approval is required before moving to the next stage

Every major task must be broken into small visible task buttons.

Each task button must have a status:

- pending
- running
- completed
- failed
- approval_required
- download_ready

The active task button must visually light up while running.

Clicking a task button must open a detail panel or detail page.

The detail view must show:

- Task name
- Purpose
- Current status
- Input data
- Processing summary
- AI self-check result
- Rule-based validation result
- Evidence ledger reference
- Generated outputs
- Download buttons
- Next action

## 3. Platform Architecture

### 3.1 Netlify Role

Netlify must only be used for lightweight frontend hosting.

Netlify must handle:

- User interface
- Chat-style entry screen
- Four-stage workflow board
- Small task buttons
- Progress status display
- Download link display
- Approval buttons
- Result viewer

Netlify must not handle:

- Long AI analysis
- Patent document mass processing
- Large file storage
- Long-running document generation
- Heavy DOCX/PDF generation
- Long background jobs

### 3.2 Supabase Role

Supabase must be used as the lightweight state board, evidence ledger, and structured project memory.

Supabase stores:

- Project state
- Current phase and step
- Step status
- Candidate snapshot
- Candidate scores and ranks
- Data snapshot date
- Model version
- Prompt version
- Search query version
- Evidence ledger summary
- User approval history
- Output file paths
- Artifact metadata

Supabase must not store unnecessary long-term data:

- Full chatbot raw conversation
- Unlimited AI raw logs
- Large patent full texts
- Large policy document full texts
- Large debug logs
- Unlimited intermediate drafts

Temporary working logs may be deleted after final output.

Reproducibility records must remain.

### 3.3 External Worker Role

External Worker handles actual processing.

The Worker may run on Render, Railway, Cloud Run, or another backend worker service.

The Worker handles:

- OpenAI API calls
- Search query generation
- Policy signal analysis
- Public procurement analysis
- Company patent trend analysis
- Patent document normalization
- Patent density calculation
- Matrix generation
- Candidate generation
- Candidate scoring
- Evidence report generation
- DOCX/PDF/JSON/CSV generation
- Patent specification generation
- Registration quality review
- Technology transfer document generation

### 3.4 OpenAI API Role

OpenAI API is the intelligence layer, but not the controller.

OpenAI performs:

- Input classification
- Search query generation
- Document summarization
- Candidate generation
- Claim structure drafting
- Specification section drafting
- Technology transfer document drafting
- AI self-checking

The platform logic controls:

- Workflow order
- Step validation
- Data persistence
- Approval gates
- Reproducibility
- Error recovery
- Output acceptance

AI output is not accepted as final unless it passes validation.

## 4. Entry UX

The platform opens with a GPT-style central chat panel.

The first message must be similar to:

"오늘은 어떤 분야에서 특허 출원을 생각하고 계신가요?
구체적인 아이디어가 있다면 그대로 입력해 주세요.
아직 정해진 아이디어가 없다면, 제가 정책·공공발주·기업출원 신호와 특허밀도를 분석해 특허 공백 후보를 먼저 선별하겠습니다."

The chat is not a general chatbot.

The chat is an IP workflow router.

It must classify the user input into one of the following modes:

1. No idea yet
2. Field-level interest only
3. Specific invention idea
4. Existing patent specification upload for technology transfer

### 4.1 No Idea Yet

If the user has no idea, the platform enters patent gap discovery mode.

The system analyzes policy signals, public procurement signals, company patent trends, patent density, and under-patented opportunity areas.

### 4.2 Field-Level Interest

If the user gives a field such as UAM air traffic control, physical AI, energy control, medical devices, or public procurement technology, the system limits the patent gap analysis to that field.

### 4.3 Specific Idea Exists

If the user already has a specific invention idea, the platform skips policy/public/company-based candidate discovery.

It proceeds directly to:

- Idea decomposition
- Technical problem extraction
- Solution means extraction
- Component extraction
- Prior art search
- Claim collision analysis
- Korean application gap analysis
- Specification generation preparation

### 4.4 Existing Specification Upload

If the user already filed or prepared a patent specification, the platform can start from Stage 4.

The user may upload a specification file and generate technology transfer, sale, licensing, or company proposal documents.

## 5. Four Main Stages

## Stage 1. Patent Gap Map Generation

Purpose:

Generate a policy-field-based patent gap map.

This stage must not run as one huge task.

It must be broken into visible small task buttons.

### Stage 1 Small Tasks

1. User input save
2. Analysis scope confirmation
3. Input type classification
4. Search query generation
5. IPC/CPC candidate generation
6. Policy document investigation
7. Public procurement and demonstration project investigation
8. Company patent trend investigation
9. Domestic and international patent document investigation
10. Patent family normalization
11. Representative claim extraction
12. Patent density calculation
13. Five-axis matrix generation
14. Under-valued patent gap area calculation
15. Patent gap map draft generation
16. Stage 1 evidence report generation
17. Stage 1 downloads generation

### Stage 1 Key Matrix

The five-axis matrix must include:

- Problem axis
- Technical means axis
- Application market axis
- Regulation axis
- Claim component axis

### Stage 1 Outputs

Stage 1 must generate downloadable outputs:

- Patent gap map report DOCX
- Patent gap map report PDF
- Five-axis matrix CSV
- Five-axis matrix DOCX
- Search query report TXT
- Search query report DOCX
- IPC/CPC candidate list CSV
- Policy signal summary DOCX
- Public procurement signal summary DOCX
- Company patent trend summary DOCX
- Patent density table CSV
- Evidence ledger JSON

## Stage 2. Candidate Ranking and Filing Portfolio

Purpose:

Generate a ranked patent candidate portfolio.

Example:

If UAM air traffic control has 137 candidate gaps, the system must recommend the top 10 candidates first.

The UI must display:

"10/137 candidates shown"

or

"1-10/137"

### Stage 2 Small Tasks

1. Candidate pool generation
2. Candidate duplicate removal
3. Candidate ID assignment
4. Candidate scoring preparation
5. Policy signal score calculation
6. Public procurement score calculation
7. Company patent trend score calculation
8. Patent density risk score calculation
9. Claim collision risk score calculation
10. Korean application gap score calculation
11. Technology transfer possibility score calculation
12. Filing value score calculation
13. Top 10 recommendation generation
14. Core candidate classification
15. Complementary candidate classification
16. Design-around blocking candidate classification
17. Expected demand institution and company list generation
18. Candidate evidence report generation
19. AI self-check
20. User approval gate

### Stage 2 Candidate Types

The filing portfolio must classify candidates into:

- Core candidates
- Complementary candidates
- Design-around blocking candidates

### Stage 2 Outputs

Stage 2 must generate downloadable outputs:

- Top 10 candidate recommendation DOCX
- Top 10 candidate recommendation PDF
- Candidate score table CSV
- Candidate score table JSON
- Filing portfolio report DOCX
- Evidence report DOCX
- Cross-check package DOCX
- Expected demand institution and company list CSV
- Candidate snapshot JSON

### Stage 2 Approval

The system must not move to specification generation automatically.

The user must review:

- Why the candidate was recommended
- Search process
- Evidence
- Score calculation
- Claim collision risk
- Korean application gap
- AI self-check result

Then the user may choose:

- Approve for specification generation
- Hold
- Request re-analysis
- Download and cross-check

## Stage 3. Registration-Quality-Based Specification Generation

Purpose:

Generate a patent specification based on registration possibility.

The quality index is not a writing quality score.

It is a Registration Quality Index.

Abbreviation: RQI

### Stage 3 Core Principle

The system must never generate a long specification in one single AI output.

The specification must be generated through a compiler-like process:

1. Structured candidate data intake
2. Claim tree generation
3. Global symbol table generation
4. Technical problem and solution structure
5. Section-by-section drafting
6. Section-level validation
7. Full document assembly
8. Registration Quality Index calculation
9. Recursive correction
10. Final DOCX output only if conditions are satisfied

### Stage 3 Small Tasks

1. Receive selected candidate structured data
2. Generate claim tree
3. Generate global symbol table
4. Define technical problem
5. Define solution means
6. Define components
7. Generate independent claim draft
8. Generate dependent claim draft
9. Validate claim clarity
10. Generate technical field section
11. Generate background art section
12. Generate problem to be solved section
13. Generate solution means section
14. Generate effect section
15. Generate brief description of drawings
16. Generate detailed description section
17. Generate embodiments
18. Synchronize terms and drawing reference numbers
19. Validate support by detailed description
20. Validate prior art non-collision
21. Validate novelty defense
22. Validate inventive step defense
23. Calculate Registration Quality Index
24. Generate correction proposal
25. User correction approval
26. Recursive correction
27. Final specification DOCX generation
28. Final specification PDF generation
29. Specification structure JSON generation
30. Stage 3 evidence and correction report generation

### Registration Quality Index

RQI must be based on registration possibility.

Suggested scoring:

- Prior art non-collision: 20
- Claim clarity: 15
- Novelty defense: 15
- Inventive step defense: 15
- Support by detailed description: 10
- Claim scope appropriateness: 10
- Term and drawing number consistency: 5
- Embodiment sufficiency: 5
- Amendment possibility: 5

### RQI Rules

- RQI 90 or higher: final output allowed
- RQI 80-89: correction recommended
- RQI 70-79: high registration risk
- RQI below 70: claim strategy or candidate must be reconsidered

### Infinite Loop Prevention

The correction loop must not run forever.

The system must enforce:

- Maximum 3 automatic correction rounds by default
- User may manually allow additional correction rounds
- Stop correction if improvement is less than 3 points
- Stop correction if the same defect repeats
- Stop correction if claim strategy must be redesigned
- Generate correction limit report if 90 points cannot be reached

### Stage 3 Outputs

Stage 3 must generate downloadable outputs:

- Final patent specification DOCX
- Final patent specification PDF
- Claim tree DOCX
- Claim tree JSON
- Global symbol table CSV
- Registration Quality Index report DOCX
- Prior art collision analysis DOCX
- Correction history DOCX
- Correction history JSON
- Final specification structure JSON

## Stage 4. Technology Transfer, Licensing, Sale, and Business Development Package

Purpose:

Generate documents after a specification has been generated or after the user uploads an already filed patent specification.

Stage 4 must not depend exclusively on Stage 3.

It must support two entry routes:

### Stage 4A. Continue from Stage 3

The user may continue using the final specification produced in Stage 3.

### Stage 4B. Start from Uploaded Specification

The user may upload another specification or previously filed patent document.

The platform must parse the uploaded document and start the technology transfer workflow independently.

### Stage 4 Small Tasks

1. Select Stage 3 result or upload specification
2. Enter filing status
3. Parse invention title
4. Parse technical field
5. Parse problem to be solved
6. Parse solution means
7. Parse claims
8. Parse effects
9. Summarize right scope
10. Check public disclosure safety
11. Classify public information
12. Classify NDA-required information
13. Generate public technology summary
14. Generate technology exchange registration summary
15. Generate target company list
16. Generate top 10 target companies
17. Generate company-specific proposal points
18. Generate non-confidential one-page proposal
19. Generate first contact email draft
20. Generate licensing proposal
21. Generate assignment proposal
22. Generate NDA pre-disclosure checklist
23. User approval
24. Final technology transfer package download

### Stage 4 Outputs

Stage 4 must generate downloadable outputs:

- Technology exchange registration summary DOCX
- Public technology summary DOCX
- Non-confidential one-page proposal DOCX
- Top 10 target company list CSV
- Company-specific proposal strategy DOCX
- First contact email draft DOCX
- Licensing proposal DOCX
- Assignment proposal DOCX
- NDA pre-disclosure checklist DOCX
- Final technology transfer package ZIP

## 6. Small Task Execution Rule

Every small task must follow this execution pipeline:

1. Load saved project state
2. Load previous step output
3. Execute current task
4. Run AI self-check
5. Run rule-based validation
6. Save structured output
7. Save evidence ledger reference
8. Generate downloadable artifacts
9. Update task status
10. Prepare next step input

A task is not completed unless all required checks pass.

### Completion Condition

A small task is completed only when:

- Task status is completed
- AI self-check is passed
- Rule-based validation is passed
- Required output exists
- Evidence ledger entry exists
- Download artifact is generated if required
- Next step input is ready

If any condition fails, the task must not advance to the next step.

## 7. AI Self-Check

Each AI-generated output must include a self-check result.

AI self-check must verify:

- Current step objective was followed
- Project field was not changed
- Candidate ID was not changed
- Data snapshot date was preserved
- Model version was preserved
- Prompt version was preserved
- Required fields are present
- Evidence references are connected
- No unauthorized stage jump occurred
- Next step input is valid

AI self-check must be visible in the task detail view.

## 8. Rule-Based Validation

The platform must use code-based validation where possible.

Rule-based validation must check:

- JSON schema validity
- Required fields
- Candidate ID uniqueness
- Score range between 0 and 100
- File generation success
- Step status consistency
- Artifact path existence
- DOCX output existence where required
- No missing approval gate
- No stage skipping

AI opinion is not enough.

The platform must have mechanical validation.

## 9. Evidence Ledger

Each important result must be connected to an evidence ledger.

Evidence ledger fields should include:

- Project ID
- Candidate ID
- Phase
- Step
- Source type
- Source title
- Source reference or URL
- Data snapshot date
- Model version
- Prompt version
- Search query version
- Reason
- Created at

The evidence ledger is not the same as raw memory.

It is a reproducibility record.

## 10. Reproducibility Principle

This platform must not rely on LLM memory.

If a user later asks:

"지난번 UAM 관제 분야에서 내가 2개 특허만 냈고 추천목록이 10개였지. 나머지를 다시 알려줘."

The platform must not ask the LLM to remember.

It must query the saved project snapshot.

The system must show:

- Original project
- Original data snapshot date
- Original model version
- Original candidate total
- Original top 10 candidates
- Candidate status
- Filed candidates
- Remaining candidates

The platform must support two modes:

### Existing Snapshot View

Show the original result exactly as it was saved.

### Re-analysis View

Run a new analysis using current data.

If re-analysis is selected, results may change.

If results change, the platform must generate a change report explaining:

- Added candidates
- Removed candidates
- Score changes
- Rank changes
- New evidence
- Changed data sources

## 11. Memory and Privacy Rule

After final output, the platform may delete temporary working memory.

The platform may delete:

- Raw chatbot conversation
- Long temporary AI outputs
- Debug logs
- Failed intermediate drafts
- Unnecessary temporary files

The platform must keep:

- Project ID
- Project title
- Field
- Data snapshot date
- Model version
- Prompt version
- Search query version
- Candidate snapshot
- Candidate scores
- Evidence ledger
- User approval history
- Final artifact paths

Principle:

Delete conversation memory.
Keep reproducibility ledger.

## 12. Download Formats

DOCX is mandatory for all major human-readable documents.

PDF is for fixed review.
JSON is for reproducibility and machine handoff.
CSV is for tables.
TXT is for search queries and simple logs.

Major reports must support DOCX download.

Stage 3 final specification must support DOCX download.

## 13. User Approval Gates

The platform must require user approval at key transitions.

Required approval points:

- Candidate selected for specification generation
- Correction round execution
- Conditional output under RQI 90
- Stage 4 technology transfer package generation
- Public disclosure document generation
- Target company proposal package generation

The system must never automatically proceed to a legally or strategically sensitive next stage without user approval.

## 14. UI Requirements

The main workspace must include:

- Central GPT-style chat router
- Four-stage workflow board
- Small task buttons
- Active task glow effect
- Task detail panel
- AI self-check panel
- Rule validation panel
- Download panel
- Approval buttons
- Project status bar
- Last saved time
- Resume from last completed step button

Each task button click must show detail.

Each generated artifact must show download availability.

## 15. Initial MVP Scope

The first implementation must focus on the workflow skeleton.

MVP must include:

- Main workspace UI
- Four-stage board
- Small task buttons
- Task status changes
- Task detail view
- Mock project state
- Mock candidate list
- Mock download artifact list
- Mock AI self-check result
- Mock validation result
- Supabase-ready data structure placeholders

The first MVP does not need to connect real patent databases immediately.

The architecture must be ready for real OpenAI API, Supabase, and Worker integration.

## 16. Forbidden Scope

The platform must not become:

- General chatbot
- General book writing tool
- General marketing copy generator
- General business plan generator
- General legal advice chatbot
- Public community board
- Membership or payment system

Those belong outside this platform.

## 17. Final Product Definition

Kenheelogic IP Platform is a stepwise IP automation workspace that starts with conversational input and proceeds through patent gap mapping, candidate ranking, registration-quality-based patent specification generation, and technology transfer document generation.

Every action is visible.
Every step is stored.
Every output is validated.
Every major document is downloadable.
Every transition is approved.
Every reproducible result is ledgered.
