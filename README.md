# Debate transcripts

This is a small working copy of the transcript page from [joanvelja.com/transcripts](https://joanvelja.com/transcripts).

I pulled it out of the main website so we can make changes here without opening up the rest of the site code. Treat this repo as the place to experiment with layout, copy, annotations, data presentation, and whatever else would make the transcript viewer clearer.

The page itself lives in `src/app/transcripts`. The transcript data is in `public/transcripts`: the `manifest.json` and `q/*.json` files are what the page reads in the browser, while the JSONL files are the raw checkpoint dumps.

To run it locally:

```bash
bun install
bun run dev
```

Then open [http://localhost:3000/transcripts](http://localhost:3000/transcripts).

Open a PR with whatever changes you want me to look at. Once we like the result, I'll port the relevant pieces back into the main website.
