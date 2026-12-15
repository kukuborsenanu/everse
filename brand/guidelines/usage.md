# Usage rules (v0)

## Colour
| Token | Value | Use |
| --- | --- | --- |
| bg.canvas | #080B14 | Page background |
| bg.raised | #0E1322 | Panels, sheets |
| bg.surface | #111827 | Cards, inputs |
| line.subtle | #1F2A40 | Hairlines, grid |
| text.primary | #F5F7FF | Body and headings |
| text.secondary | #A3ADC8 | Supporting text |
| accent.primary | #245BFF | Buttons, focus, key UI |
| accent.text | #5B86FF | Blue text on dark |
| signal.live | #00D9FF | Live states only |
| signal.special | #8B5CF6 | Spotlight only |

Glow and light are reserved for live or interactive elements.

## Type
- Orbitron (`font-display`): headlines, counters, Spotlight names. Never in
  paragraphs, forms, buttons or tables. Minimum 24px in apps.
- Inter (`font-sans`): everything functional.
- JetBrains Mono (`font-mono`): codes, timestamps, small system labels.

## Shape
Radii 2 to 6px. Chamfered corner (`.chamfer`) on key panels and primary buttons.
No glassmorphism.
