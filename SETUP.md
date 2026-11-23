# StudyMate setup (all free)

1. Install Node.js LTS (https://nodejs.org).
2. Copy `.env.example` to `.env` and paste your keys (see links inside).
3. In this folder run:
   npm install
   npm run dev      -> http://localhost:3000

How keys are used
- GROQ_API_KEY: normal text chat (fast). Falls back to OpenRouter (free models), then Gemini.
- GEMINI_API_KEY: photo/PDF analysis, web search mode, Odia-script questions, quiz.
- CLOUDFLARE_*: "create image" (FLUX). Falls back to Gemini image models, then Pollinations (no key, lower quality).
- Voice (TTS) uses Edge TTS (no key).
Never commit `.env` or put keys in src/. On a host (Render/Railway), add them as environment variables, build with `npm run build`, run with NODE_ENV=production npm start.
