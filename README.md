# Prompt Gym

Write a prompt, see what it really gets you, and have it marked like homework. Then try again.

Most prompt tools rewrite your prompt for you. Prompt Gym shows you what's missing and makes you fix it, so you get better at it. It supports UN Sustainable Development Goal 4 (Quality Education), target 4.4 on skills for work.

It's made for university students and other adults (18+).

## Run it

You need Node 22 or newer. There is nothing to install.

```
npm run sample
```

This uses pre-written replies, so you can look around without an AI key.

To use the real AI, get a key from https://aistudio.google.com/, copy `.env.example` to `.env`, paste the key in, and run:

```
npm run dev
```

Run the tests with `npm test`.

## How it works

Each try makes two separate calls to Google Gemini:

1. **The doer** answers your prompt as written. It's told to keep answers short and not to guess what you meant.
2. **The coach** marks four things (what to do, who it's for, details, format) and comments on your exact words.

The coach picks a level for each part, but the code adds up the score. The code also removes any comment that quotes words you didn't write.

| Where | What's in it |
| --- | --- |
| `public/` | The page. Missions are in `missions.js` |
| `api/practice.js` | Receives a prompt and sends back the result |
| `lib/coach.js` | The instructions for both AI roles |
| `lib/marking.js` | Scoring and checking the coach's work |

## Put it online

Import the repo in Vercel, choose "Other" as the framework, and add `GEMINI_API_KEY` under Environment Variables.

## Limits

- The score is an AI's opinion, so the same prompt can get slightly different marks.
- Google may use prompts sent on Gemini's free tier to improve its products. Don't enter anything private.
- Tries are not saved. Refreshing the page clears them.

## Credits

Built with help from Claude (Anthropic). Fonts: Atkinson Hyperlegible Next and Kalam, licences in `public/fonts/`.
