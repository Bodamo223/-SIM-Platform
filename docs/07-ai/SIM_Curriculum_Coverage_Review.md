# SIM — Curriculum Coverage Review
Revision 0.2 | Source: SIM 132 Study Plan.pdf, pages 1–2

The plan lists 132 credit hours across eight semesters (17 each for semesters 1–6, 15 each for 7–8). This is an advisory study plan, not a change to the platform's approved 13–21 credit-hour schedule validation. Elective names and detailed syllabi are absent. The following mapping is an engineering inference from course titles, not a claim about lecture contents.

| Semester | Named courses (source order) | Candidate content coverage |
|---|---|---|
| 1 | Math I; Physics I; Introduction to Computing Technology; Computer Programming; English; Human Rights | math, function_plot, coordinate_diagram, code, flowchart, definitions, original-language examples, question_answer |
| 2 | Math II; Introduction to Probability; Physics II; Mathematics for Computer Science; Object Oriented Programming; Arabic | math, worked_example, chart, truth_table, graph, code, sequence_diagram, text |
| 3 | Math III; Computational Tools for Data Science; Data Structures; Software Engineering Theory; Multimedia Systems; Game Programming | matrix, chart, algorithm, tree, graph, step_visualization, sequence_diagram, state_machine, image_reference, code |
| 4 | Math IV; Web Programming; Database; Human Computer Interaction; Software Requirements Analysis | math, code, entity_relationship, table, image_reference, sequence_diagram, state_machine, flowchart |
| 5 | Linear Algebra; Operating Systems; Design and Analysis of Algorithms; Advanced Methods for Multimedia | matrix, coordinate_diagram, timeline, state_machine, algorithm, chart, step_visualization, image_reference |
| 6 | Numerical Computation; AI for Game; Mobile Application Development | matrix, function_plot, worked_example, step_visualization, graph, state_machine, code, image_reference |
| 7 | Computer Graphics; Project I | coordinate_diagram, matrix, math, image_reference, flowchart, sequence_diagram, timeline |
| 8 | Game Design & Modeling; Project II | state_machine, coordinate_diagram, graph, image_reference, timeline, sequence_diagram |
| Conditional | Math 0 | math, worked_example, function_plot |

The plan allocates 32 credits to SIM electives, 6 to university electives and 4 to free electives. Math 0 is mandatory for some students and counts as 2 credits toward free electives. The elective lists and syllabi remain outstanding. No new course records or prerequisites were created.

## Eight additional block types
- matrix: rectangular entries, bounded dimensions; entries are inert strings.
- function_plot: sampled finite points; no expression evaluation; preserve discontinuities via separate blocks or source references, never interpolate across gaps.
- truth_table: consistent widths, logical values only; check headers and row consistency.
- state_machine: unique states, valid initial state and transition endpoints.
- sequence_diagram: unique participants and ordered messages with valid endpoints.
- entity_relationship: unique entities, valid endpoints and explicit cardinalities; attributes and key roles are display metadata, not SQL execution.
- coordinate_diagram: finite 2D coordinates and valid segment endpoints; no arbitrary SVG.
- step_visualization: ordered inert snapshots, valid zero-based highlights; no model-generated executable simulation.

All blocks retain origin and source_pages. Actual 3D graphics, complex UML, signal processing imagery, UI mockups, and other figures that cannot be faithfully represented should use authorized original PDF references with descriptions. Do not invent plots, values or results. Existing 20 types remain supported. Scope is a 28-type candidate, not a proof of full course coverage. Renderer and semantic validator implementation are still required.

## Testing handoff
Candidate golden samples: Computer Programming, Data Structures, Design and Analysis of Algorithms, Linear Algebra, Numerical Computation, Introduction to Probability, Physics II, Database, Software Requirements Analysis, Operating Systems, Computer Graphics, Multimedia Systems, Game Programming or AI for Game, Arabic or English, and a scanned lecture. Select actual authorized PDFs and include all 28 block types across fixtures. No model requests made now. Execute mocked backend tests during implementation; real provider integration and human rubric evaluation after backend implementation, before production activation. Frontend accessibility and rendering tests follow frontend integration. Revisit elective coverage when names or material become available.

## Implementation planning alignment — 2026-12-02

D18 remains open until authentic elective names, syllabi and representative authorized materials justify coverage or an approved schema change. The 28 block types are candidates.

## Implementation planning alignment — 2026-12-02

The study-plan PDF lists elective credit slots without subject names and does not show numeric identifiers for some university subjects, including English, Arabic and Human Rights. Keep those entries unresolved until official catalog evidence is obtained. Do not import its historical prerequisite annotations into SIM (D03).
