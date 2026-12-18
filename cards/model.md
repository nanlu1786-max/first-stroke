# Dispatch contract

In Cue Room, read a shortcut one stroke at a time. Filter by context first. As soon as an exact binding is active, fire it and stop. Two active bindings for the same stroke sequence are ambiguous. A partial match waits for another stroke. No match ends this attempt. Ignore timeouts, repeat events and physical keyboard layouts. The context stays fixed for one attempt.

A single G can end an attempt before G M gets its second stroke. Comparing only equal strings misses this case. Treat Shift+G as a single input symbol.

DATA {"model":"first-complete-v1"}
