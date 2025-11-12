# Testing Instructions - Backend Localhost Configuration

## ✅ Changes Applied

1. **Backend Host**: Changed from `0.0.0.0` to `127.0.0.1` (localhost)
2. **Root Endpoint**: Enhanced with detailed information
3. **Health Check**: Updated with access URL information
4. **CORS**: Configured for localhost origins
5. **Frontend**: Already configured to proxy to `http://localhost:8000`

## 🚀 Quick Start

### Step 1: Restart Backend

```bash
cd backend
python app.py
```

You should see:
```
Starting FastAPI server on http://127.0.0.1:8000
API Documentation available at http://localhost:8000/docs
```

### Step 2: Test Backend in Browser

Open these URLs in your browser:

1. **Root Endpoint**: http://localhost:8000
   - Should show welcome message with API information

2. **Health Check**: http://localhost:8000/api/health
   - Should return: `{"status": "healthy", ...}`

3. **API Docs**: http://localhost:8000/docs
   - Should show FastAPI interactive documentation

### Step 3: Test with curl

```bash
# Test root endpoint
curl http://localhost:8000

# Test health endpoint
curl http://localhost:8000/api/health

# Expected response:
# {"status":"healthy","message":"Backend is running successfully",...}
```

## 📋 Verification Checklist

- [ ] Backend starts without errors
- [ ] Can access http://localhost:8000 in browser
- [ ] Root endpoint shows welcome message
- [ ] Health endpoint returns "healthy" status
- [ ] API docs accessible at /docs
- [ ] Frontend can connect (check browser console)
- [ ] No CORS errors in browser

## 🔧 Configuration Details

### Backend (app.py)
- **Host**: `127.0.0.1` (localhost)
- **Port**: `8000`
- **Access URL**: `http://localhost:8000`

### Frontend (vite.config.ts)
- **Proxy Target**: `http://localhost:8000`
- **Frontend Port**: `3000`
- **API Calls**: Automatically proxied to backend

## 🐛 Troubleshooting

### Issue: "Connection refused"
**Solution**: Make sure backend is running on port 8000

### Issue: "CORS error"
**Solution**: Backend CORS is configured for localhost. Check browser console for specific error.

### Issue: "Cannot access 0.0.0.0:8000"
**Solution**: Use `http://localhost:8000` instead (this is now the default)

## ✅ Expected Behavior

When you visit http://localhost:8000, you should see:

```json
{
  "message": "Resume Shortlisting System API is running",
  "status": "operational",
  "version": "1.0.0",
  "docs": "Visit /docs for API documentation",
  "endpoints": {
    "health": "/api/health",
    "upload": "/api/upload",
    "analyze": "/api/analyze",
    "candidates": "/api/candidates",
    "docs": "/docs"
  }
}
```

## 🎯 Next Steps

1. ✅ Backend is accessible at http://localhost:8000
2. ✅ Test file upload functionality
3. ✅ Test candidate analysis
4. ✅ Verify frontend-backend communication

All endpoints are now accessible via `http://localhost:8000`!

