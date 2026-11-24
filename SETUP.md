# StudyMate (text-based student helper)

Keys (all free): GROQ_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY (see .env.example).

How the AI is routed
- Normal chat: Groq -> OpenRouter free models -> Gemini.
- Photos / PDFs / files: Gemini -> OpenRouter free vision models (PDF text parser for PDFs).
- Quiz: subject + chapter, up to 100 questions, previous-year style (Gemini with web search, then free models).
- Image creation was removed on purpose.

Deploy on Render: Build `npm install --include=dev --legacy-peer-deps && npm run build`, Start `npm start`,
add the keys as Environment Variables.
Debug page: /api/diag (shows which providers/models work, never shows keys).
