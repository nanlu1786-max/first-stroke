# First Stroke

**Would you bind G to Toggle grid?** The timeline has no single-key G binding. Try it with a marker and a selection. The grid toggles before the second stroke of **G M** or **G S** can arrive.

[Download the project](https://github.com/nanlu1786-max/first-stroke/archive/refs/heads/main.zip), extract it and open **index.html** locally. Switch Marker and Selection off, then back on. Choose **G → G** to keep both jumps. The viewer needs only a browser. No service or account.

| Proposal | Failing timeline states | Witness |
| --- | ---: | --- |
| G | 3 of 4 | A marker makes G M active. The new G fires first. |
| Shift+G | 2 of 4 | A selection already binds Group. |
| G M | 2 of 4 | A marker already binds Go to marker. |
| G G | 0 of 4 | The three two-stroke paths can coexist. |

The synthetic Cue Room editor has twelve contexts. Four belong to the timeline. A single **G** remains available in the library, and no command is added while typing. The meter covers all timeline states. The table shows the currently selected state.

## Use it on a different keymap

Open **[lab.html](lab.html)** locally. In the first example the existing command uses `Shift+Ctrl+G`. The literal model accepts `Ctrl+Shift+G`. The optional notation profile sees both as the same stroke and shows the conflict in the timeline. Try **Ctrl+G G** instead. Edit one binding or paste a complete JSON map, then inspect the failing state and stroke. You can copy a passing map for another audit. The lab never writes to an editor or uploads data.

The opt-in profile treats Ctrl and Control as aliases, orders Ctrl, Alt, Shift and Meta, folds ASCII case and treats / as Slash. Main keys are A–Z, 0–9, F1–F12, Slash, Space, Enter, Tab and Escape. Spaces separate strokes. Unsupported keys and repeated modifiers produce an error. Equivalent proposals keep their first position. No editor configuration format or OS behavior is inferred. The original four cards and their Knolo receipts cover Cue Room only. Custom maps and the optional notation profile run separately.

Use Node 22+ with no dependencies for these commands.

```sh
node --test test.mjs notation.test.mjs
node audit.mjs
node audit.mjs --normalize
node audit.mjs examples/blocked.json
```

The final command deliberately exits **1**. In the drawing app example, L already fires in the canvas, while H would cut off H B in history. Add **H H** to its candidates to see a passing alternative.

Supply a local JSON file like [blocked.json](examples/blocked.json). Each dimension lists its possible string or Boolean values. A guard is a conjunction of exact field matches. An empty guard applies everywhere. Give a new command and a preference-ordered list of options. Exit 0 selects the first passing option, 1 means no option passes and 2 means the input failed validation. A failure includes a state, input sequence, old and new action and the decisive stroke. The command reads JSON only. It never edits host preferences.

The audit enumerates the declared Cartesian product, filters active bindings, builds a prefix tree and replays each old sequence plus the proposal. Every old binding must fire its original command on its final stroke. The new one must work in every requested state. A shadowed or ambiguous baseline stops the audit. The program bounds the job at 4,096 states, 256 existing bindings, 64 candidates, six strokes per binding and 250,000 state × option × (binding count + 1) checks.

**Scope.** The state is fixed during each attempt. The first complete match fires immediately. Two simultaneous completions are ambiguous. Keys are case-sensitive opaque tokens separated by one space. A modifier combination like Shift+G counts as one token. The model omits timeouts, priority rules, OS reservations, keyboard layouts, and unbound typing outside the declared commands. Include only physically possible states or split the audit into separate maps. This result applies to the declared interpreter.

To compare interpretations of your own file, run `node audit.mjs keymap.json` and `node audit.mjs --normalize keymap.json`. The default keeps the original literal semantics.

## Reproduce the Knolo evidence

With Node 22+ and pnpm 11, run from the extracted directory.

```sh
pnpm install --frozen-lockfile --ignore-scripts
node replay.mjs
```

The install uses the package registry or cache. Replay runs locally in an isolated temporary home. It rebuilds [files.v5](proof/files.v5), checks both [pins](proof/pin.json), verifies and cites all saved bundles, then mounts the rebuilt image over stdio. Four MCP searches return the complete source cards. Their DATA rows supply the dispatch contract, contexts, initial map and proposed change directly to the checker. The replay also compares the browser input with the assembled data.

| Search phrase | Source | Bundle | CLI verification | Citation |
| --- | --- | --- | --- | --- |
| dispatch contract | [model](cards/model.md) | [JSON](proof/model.json) | [verify](proof/model.verify.txt) | [cite](proof/model.cite.txt) |
| focus inventory | [states](cards/states.md) | [JSON](proof/states.json) | [verify](proof/states.verify.txt) | [cite](proof/states.cite.txt) |
| existing bindings | [keys](cards/keys.md) | [JSON](proof/keys.json) | [verify](proof/keys.verify.txt) | [cite](proof/keys.cite.txt) |
| grid request | [request](cards/request.md) | [JSON](proof/request.json) | [verify](proof/request.verify.txt) | [cite](proof/request.cite.txt) |

```text
sha256     bae3111ae2424ed520ed816b74d3d74fecbdd393276ede1242bd2cba3beea0d7
stateRoot  sha256-a361dde6fa5300d14e90fb629e0d86fa213e4bd1b2e9e9e86a644e8a0c97883c
```

Each alternate search must return the same single object. The broad word “timeline” has multiple hits and cannot select a single role. Replay checks fresh receipts against the original query, object, returned extent and result root, and verifies that a one-bit image change fails all four checks. Fresh runs mint new receipt IDs and timestamps.

A receipt establishes retrieval integrity. The independent decision check uses a different property. Under immediate dispatch, two coactive sequences interfere exactly when one is a prefix of the other, including equality. [Tests](test.mjs) compare that criterion with execution on all **1,764** ordered pairs of nonempty A/B sequences up to length three with three possible guards on each side. They also swap valid receipts, reject truncated inputs and cover the no-solution path.

## Origin

An OpenAI Codex agent created and tested this original demonstration and its synthetic examples. It reuses local replay scaffolding from the same entrant’s [Before You Join](https://github.com/nanlu1786-max/before-you-join), with a new interpreter, fixtures, evidence binding, independent oracle and viewer. Licensed under [Apache-2.0](LICENSE).
