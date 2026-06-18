# Debate Transcripts Sandbox

Standalone Next.js sandbox for the `/transcripts` page from `joanvelja.page`.

## What is included

- `src/app/transcripts`: the route and UI components for the transcript viewer.
- `public/transcripts/manifest.json` and `public/transcripts/q/*.json`: the compact data files used by the page at runtime.
- `public/transcripts/*.jsonl`: the raw transcript dumps from each training checkpoint.
- Minimal Next, React, Tailwind, ESLint, Markdown, and KaTeX configuration.

## Run locally

```bash
bun install
bun run dev
```

Open `http://localhost:3000/transcripts`.

## Collaboration workflow

1. Push this directory to a private GitHub repository.
2. Invite the collaborator to that repository only.
3. Ask them to open pull requests against this sandbox.
4. Port the final diff back into the private website repo after review.

This keeps the personal website codebase private while giving the collaborator a working copy of the transcript page.
