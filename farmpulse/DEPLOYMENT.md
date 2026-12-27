# FarmPulse Deployment Guide

## 1. Database (MongoDB Atlas)
1. Go to **Security → Network Access** in MongoDB Atlas.
2. Add your IP (or `0.0.0.0/0` for Render/Vercel hosting).
3. Copy your `MONGODB_URI` connection string.

## 2. Backend API (Render)
- Root directory: `farmpulse/server`
- Build command: `npm install`
- Start command: `npm start`
- Environment variables:
  - `MONGODB_URI`
  - `JWT_SECRET`
  - `PORT=5001`
  - Optional: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `MSG91_AUTH_KEY`, `DATA_GOV_API_KEY`

## 3. Frontend Client (Vercel)
- Root directory: `farmpulse/client`
- Build command: `npm run build`
- Output directory: `dist`

## 4. ML Microservice (Local or Render)
```bash
cd farmpulse/ml
pip install -r requirements.txt
python train_crop_model.py
uvicorn api:app --host 0.0.0.0 --port 8000
```
