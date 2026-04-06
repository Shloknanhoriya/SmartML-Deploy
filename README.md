# SmartML Deploy 🚀

> Upload any ML model. Get a live REST API in minutes. No DevOps needed.

SmartML Deploy is a full-stack MLOps platform that automatically containerizes and deploys machine learning models as REST APIs — with zero Docker or cloud expertise required.

## What it does

1. You upload a trained ML model (.pkl, .h5, .onnx, .pt, .joblib)
2. The platform auto-detects the framework (sklearn, pytorch, tensorflow, onnx)
3. Generates a Dockerfile and FastAPI inference server
4. Builds a Docker container
5. Gives you a live `/predict` endpoint instantly

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + Vite + TypeScript + Tailwind + Framer Motion |
| Backend | Node.js + Express + TypeScript |
| ML Service | Python + FastAPI |
| Database | PostgreSQL (via Prisma) |
| File Storage | MinIO |
| Containerization | Docker |

## Prerequisites

- Node.js v20+
- Python 3.11+
- Docker Desktop
- Git

## Local Setup

### 1. Clone the repo
```bash
git clone https://github.com/Shloknanhoriya/SmartML-Deploy
cd SmartML-Deploy
```

### 2. Start database and storage
```bash
docker compose up -d
```

### 3. Backend setup
```bash
cd backend
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run dev
```

### 4. ML Service setup
```bash
cd ml-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 5. Frontend setup
```bash
cd frontend
npm install
npm run dev
```

### 6. Open the app
Visit `http://localhost:5173` and create your account.

## Usage

1. Register/Login at `localhost:5173`
2. Drag and drop your ML model file
3. Click **Deploy**
4. Get your live prediction endpoint

## Supported Model Types

| Extension | Framework |
|-----------|-----------|
| .pkl | scikit-learn |
| .joblib | scikit-learn |
| .h5 | TensorFlow/Keras |
| .onnx | ONNX Runtime |
| .pt / .pth | PyTorch |

## API Usage

Once deployed, your model is available at:
```bash
# Health check
GET http://localhost:PORT/health

# Get prediction
POST http://localhost:PORT/predict
Content-Type: application/json

{"features": [1.0, 2.0, 3.0]}
```

## Author

Built by Shlok Nanhoriya