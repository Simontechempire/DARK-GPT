# DARK GPT

DARK GPT is the Faceless Tech AI chat application, migrated from the DARK-NOVA-AI interface and rebranded for Pixtral 12B.

## Included features
- Responsive dark chat interface and streaming response UI
- Local browser chat history and history search
- Persona modes and adjustable typing speed
- Voice input where supported by the browser
- Export chat
- API key kept on the server

## Render environment
```env
PORT=3000
DARKGPT_API_KEY=YOUR_NEW_SECRET_KEY
DARKGPT_MODEL=pixtral-12b
```
Never commit a real API key. Add it as a secret environment variable in Render.

## Deployment
- Build command: `npm install`
- Start command: `npm start`

## API connection requirement
The backend currently uses the OpenAI-compatible Mistral endpoint `https://api.mistral.ai/v1/chat/completions`. The supplied API key must be valid for that endpoint and the account must have access to the selected model. If your DARKGPT key was issued by another API gateway/provider, its documented endpoint and request format must replace this endpoint before live chat can work.
