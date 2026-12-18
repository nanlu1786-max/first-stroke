# Existing bindings

The editor already plays or pauses with Space. Within the timeline, a marker enables one jump. A selection enables another jump and the group command. The library has its own single-key command. The text editor has no shortcuts in this map.

Keep every currently reachable binding in every state where it applies. Do not guess that a command can be dropped because a different key can still reach it.

DATA {"bindings":[{"keys":"Space","command":"play-pause","when":{"focus":"timeline"}},{"keys":"G M","command":"go-marker","when":{"focus":"timeline","marker":true}},{"keys":"G S","command":"go-selection","when":{"focus":"timeline","selection":true}},{"keys":"Shift+G","command":"group","when":{"focus":"timeline","selection":true}},{"keys":"G","command":"library-start","when":{"focus":"library"}}]}
