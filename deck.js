globalThis.Deck = {
  "model": "first-complete-v1",
  "domains": {
    "focus": [
      "timeline",
      "library",
      "text"
    ],
    "marker": [
      false,
      true
    ],
    "selection": [
      false,
      true
    ]
  },
  "bindings": [
    {
      "keys": "Space",
      "command": "play-pause",
      "when": {
        "focus": "timeline"
      }
    },
    {
      "keys": "G M",
      "command": "go-marker",
      "when": {
        "focus": "timeline",
        "marker": true
      }
    },
    {
      "keys": "G S",
      "command": "go-selection",
      "when": {
        "focus": "timeline",
        "selection": true
      }
    },
    {
      "keys": "Shift+G",
      "command": "group",
      "when": {
        "focus": "timeline",
        "selection": true
      }
    },
    {
      "keys": "G",
      "command": "library-start",
      "when": {
        "focus": "library"
      }
    }
  ],
  "request": {
    "command": "toggle-grid",
    "when": {
      "focus": "timeline"
    },
    "candidates": [
      "G",
      "Shift+G",
      "G M",
      "G G"
    ]
  }
};
