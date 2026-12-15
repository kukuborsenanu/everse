# Temporary brand assets

Nothing in this folder, and nothing marked `data-temporary-brand-asset`, is an
official Everse brand asset.

- "Everse" is an experimental working name (decided 15 Dec 2026). No domain yet.
- The only placeholder in use is the text wordmark in
  `src/components/brand/TempWordmark.tsx`: the word EVERSE set in Orbitron with
  a small cyan "live" dot. It is not a logo.

## How it gets replaced

1. Choose a final name and one of the three logo directions in the plan
   (Signal mark, Convergence, Open orbit).
2. A brand designer delivers final files into `brand/logo/`.
3. Replace `TempWordmark` with the final mark component and regenerate the
   favicon and PWA icons in `public/icons/`.
4. Delete this folder.
