# Code to Flow — Diagram Design Guidelines

## Purpose

The tool supports introductory algorithm design, robotics, and computer science teaching across VEXcode V5, VEXcode VR, Python, and MIT App Inventor. The generated chart should be an accurate, readable static representation of supported program structure, not an execution trace, simulator, or proof of correctness.

## Standards and design references

The historical ANSI X3.5-1970 publication, adopted in 1973 as FIPS PUB 24, provides terminology and conventions for flowlines, decisions, predefined processes, preparation, connectors, and terminals. ISO 5807:1985 provides the international documentation reference. The classroom representation also draws on widely used contemporary diagrams and practical design guidance. Code to Flow is **standards-informed**; it does not claim formal conformance or certification.

| Reference | Application |
| --- | --- |
| [NBS, FIPS PUB 24 (1973), Flowchart Symbols and Their Usage in Information Processing](https://nvlpubs.nist.gov/nistpubs/Legacy/FIPS/fipspub24-1973.pdf) | Direction of flow, recognizable symbol geometry, branch junctions, matching connector identifiers |
| [ISO 5807:1985](https://www.iso.org/standard/11955.html) | Standards context for program and system flowcharts |
| [Flowchart (Wikipedia)](https://en.wikipedia.org/wiki/Flowchart) | Student-friendly context and introductory conventions |
| [Lucid, Flowchart Symbols and Notation](https://lucid.co/diagram/flowchart/symbols) | Common symbol selection |
| [ConceptDraw, Flowchart Design Principles and Best Practices](https://www.conceptdraw.com/How-To-Guide/flowchart-design) | Layout, alignment, legibility and connector routing |

## Symbol meanings

- **Capsule-shaped terminator:** start/end, screen loading and readiness, event entry/handler completion, or procedure entry/return. Straight top and bottom edges with fully rounded ends distinguish terminators from square-corner process rectangles and ellipses; matching on-page connectors remain circles.
- **Rectangle:** calculation, assignment, ordinary action, or other processing.
- **Diamond:** a test that selects a path, including loop continuation. Explicit branches carry TRUE/FALSE or Yes/No labels; a literal endless loop does not invent a false exit. The compact V5 listener diamonds are a conceptual classroom depiction; Technical view uses event entry terminators.
- **Parallelogram:** recognized input or output, including Python input/print and VEX print.
- **Predefined-process rectangle:** recognizable local function or procedure reference. Named procedure bodies are separately labeled sections on the same canvas. A dashed CALL link is a reference, not simulated execution; omit it when it would obscure the actual flow.
- **Preparation hexagon:** initialization/setup, including a clearly marked conceptual iteration step in Technical view. Do not fabricate source statements or claim implicit steps were explicitly coded.
- **Matched connector circles:** an optional continuation of a long ordinary flowline, using identical letter labels. Keep loop returns, condition branches, event listeners, and procedure-reference links intact. Connector labels remain paired.
- **Junction marker:** a small solid dot identifies an actual reconvergence; an unrelated line crossing does not represent a branch or shared execution. Do not use a data-merge symbol for a reconverging control-flow path.

The purpose of color is emphasis, not a separate symbol language. Red loop-return paths and softly shaded red loop decision diamonds are the default classroom emphasis and may be turned off together. Color-code shapes is off by default; ordinary shapes are black and white. Red loop highlighting remains independently available, so turn both color options off for a completely monochrome diagram. Known unreachable shapes retain their dashed gray styling. Use the same palette in image and editable exports. Optional Loop back text identifies the return path independently of color; keep it separate from the decision outcome label (for example, No). Place it beside a leg of the return arrow without covering a shape, line or another label. If no clear position is available, omit the optional annotation and flag it in the layout check. Technical view uses open arrowheads; the normal classroom view uses filled arrowheads for legibility. Historical proportions, arrow styles and full specialist symbol sets are not enforced.

## App Inventor application tree

Show one App start root, one screen-loading and initialization chain per screen, and a Ready for events terminator within each screen scope. Connect Screen1 with a solid startup flowline; use dashed When opened references for other screens. Use dashed scope rails to event entry terminators and labeled Reference branches to procedures. These rails express availability, not decisions, chronological ordering, polling, or actual procedure calls. The Initialize handler remains an event entry. Solid flowlines inside each handler or procedure show its own control flow; actual decisions and loops retain the same notation as other platforms. The tree may wrap into rows for large projects, with continuous dashed rails connecting all rows.

## Layout acceptance principles

Prefer compact spacing over reducing text size. Reserve a separate branch column only for a nonempty else suite, reuse the existing loop-body gutter for the return path, and add a merge junction after a loop only when break paths need to reconverge. Reserve extra lanes for nested branches and break/continue paths as needed. Both classroom and technical views share this spacing.

1. Prefer reading down the page and then across; place related blocks close together.
2. Keep entry and exit points identifiable. Do not fabricate a chronological ordering between independent events, screens or function bodies.
3. Position the TRUE branch toward the right where possible; preserve explicit branch labels and actual source semantics even when routing must vary.
4. Keep repetition paths legible, with arrows returning to the loop check or first repeated action as appropriate. Label implicit counter/iterator behavior as conceptual.
5. Use orthogonal connector routing, preserve real endpoint attachments and shared merge junctions, and reduce unnecessary crossings. Avoid crossing through unrelated symbols.
6. Fit text inside recognizable shapes, use consistent alignment and spacing, and provide sufficient whitespace. Adjust the shapes to fit source labels rather than truncating logic without warning.
7. Keep the complete program on one canvas and one editable slide. Use matching on-page connectors only if they can shorten an ordinary link without colliding with another path or shape.
8. After moving or editing shapes, review geometry. Do not mistake an independent entry or statically unreachable segment for an accidental disconnected process.

## Validation

The browser-local checker reports shape overlaps, connector obstructions, diagonal segments, branch label collisions, decision exits to review, unexpected disconnected shapes, text-fit warnings, out-of-bounds elements and proper connector intersections. It attempts bounded orthogonal rerouting that preserves ports, branch labels, loop semantics and positions. It cannot guarantee optimal routing, detect every overlapping collinear connector, establish program correctness, simulate events, or guarantee a third-party font or Google Slides import. Very large diagrams have a bounded crossing scan and may require manual adjustment.

Regression tests cover all four platforms, 14 built-in examples in both styles, single- and multi-screen App Inventor trees, routing around an obstruction, movement of shapes, matched connectors, preparation symbols and editable single-slide export. Private teaching materials and student work are not bundled with the public application.
