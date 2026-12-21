# Pulse

Pulse is an open-source global Amazon FBA and Vendor Central 1P market intelligence suite.
It ships a Vite + React frontend on Cloudscape design components, plus a Node backend.

## Architecture

Browser (React + Cloudscape) -> API routes -> Node backend (Express).

## 21 global marketplaces
UK, US, DE, FR, IT, ES, NL, SE, PL, BE, CA, MX, BR, AU, JP, SG, IN, AE, SA, TR, EG

## Quickstart

npm install
npm run dev

## .env guide
Set GEMINI_API_KEY and APP_URL in .env (see .env.example).

## Fly.io
Deploy with flyctl using the committed Dockerfile and fly.toml.
