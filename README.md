# NovaFX INT

NovaFX is a Vercel-ready FX dashboard for Novalan. It compares currencies against MXN, USD, or any ISO-style quote currency, pulls historical data from Yahoo Finance, and uses OpenAI to interpret currency movement for supplier discussions.

## Local setup

```bash
npm install
python -m pip install -r requirements.txt
cp .env.example .env.local
npm run dev
```

Set `OPENAI_API_KEY` in `.env.local` locally and in Vercel project environment variables for deployment.
