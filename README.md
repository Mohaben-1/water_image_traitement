# RIWA Flood Monitoring Platform

RIWA is an end-to-end flood monitoring platform combining computer vision segmentation and AI-generated risk messaging.
It analyzes river images, estimates water coverage, and produces actionable alert text when thresholds are exceeded.

## Features

- Water-level risk estimation from uploaded images using a TensorFlow segmentation model.
- Automatic classification of risk level (`NORMAL` or `CRITIQUE`).
- AI-generated emergency alert report (via Groq) when critical conditions are detected.
- Simulation module to replay batches of test images and stream real-time results.
- React dashboard for upload, monitoring, history, and simulation controls.
- Supabase integration for analysis history persistence.

## Tech Stack

### Backend

- Python
- Flask + Flask-CORS
- TensorFlow / NumPy / OpenCV
- Groq API (LLM alert generation)

### Frontend

- React 19 + Vite
- Supabase JavaScript SDK
- Recharts for visualization
- Axios

## Project Structure

```text
water_image_traitement/
├── backend-riwa/            # Flask API + model inference + simulation API
├── frontend-riwa/           # React dashboard application
├── modele-riwa/             # Model and model-related scripts
├── .env.example             # Environment variable template
└── README.md
```

## Prerequisites

- Python 3.10+
- Node.js 20+
- npm 10+

## Installation

### 1. Clone and move into the project

```bash
git clone <your-repo-url>
cd water_image_traitement
```

### 2. Backend setup

```bash
cd backend-riwa
python -m venv .venv
# Windows PowerShell
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
```

### 3. Frontend setup

```bash
cd ../frontend-riwa
npm install
```

## Environment Variables

Create environment files from templates before running locally.

### Root/backend variables

Copy `.env.example` values into a local `.env` file at project root or configure them in your runtime environment:

```env
GROQ_API_KEY=your_api_key_here
```

### Frontend variables

Create `frontend-riwa/.env`:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

> Security note: `.env` files are ignored by Git. Never commit real keys.

## Run Locally

### 1. Start backend

From `backend-riwa`:

```bash
python app.py
```

Backend default URL: `http://127.0.0.1:5000`

### 2. Start frontend

From `frontend-riwa`:

```bash
npm run dev
```

Frontend default URL: `http://127.0.0.1:5173`

## Example Usage

### API health check

```bash
curl http://127.0.0.1:5000/health
```

### Predict endpoint

```bash
curl -X POST -F "file=@test_images/example.jpg" http://127.0.0.1:5000/predict
```

Expected response fields:

- `water_percentage`
- `segmented_image`
- `status`
- `ai_alert_report`
- `message`

## Contribution Guidelines

1. Create a feature branch from `main`.
2. Keep commits focused and descriptive.
3. Never commit secrets or generated artifacts.
4. Run lint/checks before opening a pull request.
5. Open a pull request with a clear summary, screenshots (if UI changes), and test notes.

## Security Best Practices

- Rotate any key that was ever committed in source control history.
- Use least-privilege API keys.
- Prefer environment variables over hardcoded credentials.
- Add secret scanning in CI for long-term protection.
