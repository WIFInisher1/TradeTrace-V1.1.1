# AI Trading Coach Rules

These are the strict requirements for the AI Trading Coach monthly reports. Maintain these rules across any future updates to `geminiService.ts` or `MonthlyReportModal.tsx`.

## Report Content Structure (AI Generation)

- **Language Style**: Always address the user directly as "you" (2nd person singular).
- **Tone**: Professional, analytical, supportive, and data-driven.
- **Strict Format**:
    1. **Primary Header**: The first line MUST be `MONTHLY PERFORMANCE REPORT {JOURNAL NAME}, {MONTH YEAR}`.
    2. **Section Headers**: Use the following headers in ALL CAPS on their own line:
        - DISCIPLINE AND RULE ADHERENCE
        - EXECUTION CONSISTENCY
        - PSYCHOLOGY AND MENTALITY
        - PERFORMANCE PATTERNS
        - ACTIONABLE SUGGESTIONS
    3. **No Numbering**: Section headers must not be numbered (e.g., use "DISCIPLINE AND RULE ADHERENCE" not "1. DISCIPLINE...").
    4. **No Asterisks**: Do not use `*` anywhere in the output. This includes for bolding or bullet points.
    5. **Bullets**: Use circular bullets (•) for lists.
    6. **No Fluff**: No introductory text ("Here is your report...") or concluding signatures.

## Daily Trade Analysis Structure (AI Generation)

- **Language Style**: Always address the user directly as "you" (2nd person singular).
- **Tone**: Professional, analytical, and supportive.
- **Section Headers**: Use headers in ALL CAPS on their own line, typically:
    - RULES RESPECTED/BROKEN
    - KEY MISTAKES & STRONG POINTS
    - EXECUTION TIPS
    - MANAGEMENT REVIEW
- **Consistency**: Apply the same rules for No Numbering, No Asterisks, Bullets, and No Fluff as the monthly reports.

## Report Rendering (UI/Frontend)

- **Header Styling**: The main header (`MONTHLY PERFORMANCE REPORT...`) must be styled as small, uppercase, yellow (`yellow-400`), with wide tracking.
- **Spacing**: Keep vertical spacing between headers and content tight.
- **Bullet Styling**: Circular bullets should be rendered as custom yellow dots.
- **Section Headers**: Detect section headers via all-caps detection and style them with a yellow accent and custom spacing.
