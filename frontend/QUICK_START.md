# Frontend Quick Start Guide

## ✅ Frontend is Ready!

The frontend has been completely set up and configured to connect to the backend at `http://localhost:8000`.

## 🚀 How to Start

### Step 1: Install Dependencies

```bash
cd frontend
npm install
```

### Step 2: Start Development Server

```bash
npm run dev
```

The frontend will start at **http://localhost:3000**

## 📋 Features

✅ **File Upload**: Upload multiple PDF/DOCX resumes  
✅ **Job Description Input**: Enter job requirements  
✅ **Candidate Analysis**: Automatic matching and scoring  
✅ **Results Display**: Beautiful cards with match scores  
✅ **Backend Status**: Real-time connection status  
✅ **Error Handling**: Clear error messages  

## 🔧 Configuration

- **Backend URL**: `http://localhost:8000` (configured in `src/services/api.ts`)
- **Frontend Port**: `3000` (configured in `vite.config.ts`)
- **Proxy**: Automatically proxies `/api` requests to backend

## 🎯 Usage

1. **Start Backend** (in separate terminal):
   ```bash
   cd backend
   python app.py
   ```

2. **Start Frontend**:
   ```bash
   cd frontend
   npm run dev
   ```

3. **Open Browser**: http://localhost:3000

4. **Use the App**:
   - Upload resume files (PDF or DOCX)
   - Enter job description
   - Click "Analyze Candidates"
   - View results with match scores

## ✅ Verification

- ✅ Backend status shows "✅ Connected" in header
- ✅ Can upload files
- ✅ Can enter job description
- ✅ Analysis works
- ✅ Results display correctly

## 🐛 Troubleshooting

### Issue: "Backend Status: ❌ Disconnected"
**Solution**: Make sure backend is running on port 8000

### Issue: CORS errors
**Solution**: Backend CORS is configured. Check backend logs.

### Issue: Files not uploading
**Solution**: Check browser console for errors. Verify backend is running.

## 📁 File Structure

```
frontend/
├── src/
│   ├── services/
│   │   └── api.ts          # API service (connects to backend)
│   ├── App.tsx             # Main app component
│   ├── App.css             # Styles
│   ├── main.tsx            # Entry point
│   └── index.css           # Global styles
├── index.html              # HTML template
├── vite.config.ts          # Vite configuration
└── package.json            # Dependencies
```

Everything is ready to go! 🎉

