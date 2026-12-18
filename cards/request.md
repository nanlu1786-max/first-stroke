# Grid request

The editing team wants a single consistent shortcut for the grid in every timeline state. They offer four options in preference order. Try each separately. The command must fire on its final stroke, exactly where requested. Also preserve every old active sequence. If no option passes both checks, request more options.

Report one reproducible failing state and the first stroke that diverges. Do not assume that a green result for an empty timeline covers a timeline with markers.

DATA {"request":{"command":"toggle-grid","when":{"focus":"timeline"},"candidates":["G","Shift+G","G M","G G"]}}
