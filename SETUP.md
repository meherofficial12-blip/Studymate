# Sovix AI (by Galaxy Studio) - student homework helper

Keys (all free): GROQ_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY. Feedback email: RESEND_API_KEY + FEEDBACK_TO_EMAIL.

Routing
- Text chat: OpenRouter DeepSeek free model -> Groq -> other OpenRouter free models -> Gemini.
- Photos / PDFs: Gemini -> OpenRouter free vision models (PDF text parser).
- Odia script questions: Gemini first.
- Diagnostics page: /api/diag (never shows keys).

Render: Build `npm install --include=dev --legacy-peer-deps && npm run build`, Start `npm start`, keys as Environment Variables.
