# Debugging Guide - Resume Shortlisting System

## ✅ All Backend Errors Fixed

The backend has been completely rewritten with comprehensive error handling, logging, and fallback methods. Here's what was fixed:

### 🔧 Fixes Applied

1. **Comprehensive Error Logging**
   - All endpoints now log detailed information
   - Full stack traces for debugging
   - Logs written to both console and `backend.log` file

2. **Robust File Upload Handling**
   - Validates file types before processing
   - Creates upload directory if missing
   - Handles file save errors gracefully
   - Cleans up files on parse errors

3. **PDF Parsing with Fallbacks**
   - Primary: pdfplumber
   - Fallback 1: PyPDF2
   - Fallback 2: pdfminer.six
   - Handles empty or corrupted PDFs

4. **Enhanced Error Messages**
   - Clear, actionable error messages
   - Detailed logging at each step
   - Frontend receives specific error details

5. **Health Check Endpoint**
   - `/api/health` to verify backend status
   - Tests database connection
   - Checks upload directory

## 🚀 Testing Instructions

### Step 1: Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

**New dependencies added:**
- `PyPDF2==3.0.1` - PDF parsing fallback
- `pdfminer.six==20221105` - PDF parsing last resort

### Step 2: Test Backend Health

```bash
# Start backend
cd backend
python app.py

# In another terminal, test health endpoint
curl http://localhost:8000/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "message": "Backend is running",
  "database": "connected",
  "upload_dir": "uploads",
  "upload_dir_exists": true
}
```

### Step 3: Test File Upload

```bash
# Test with a PDF file
curl -X POST http://localhost:8000/api/upload \
  -F "files=@sample_resume.pdf" \
  -F "files=@sample_resume2.docx"
```

### Step 4: Test Analysis

```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "job_description": "Software Engineer with Python and React experience. 3+ years required.",
    "anonymize": false
  }'
```

## 📋 Logging

### Backend Logs

All logs are written to:
- **Console**: Real-time output
- **File**: `backend/backend.log`

### Log Levels

- **DEBUG**: Detailed step-by-step information
- **INFO**: Important operations (file uploads, analysis)
- **WARNING**: Non-critical issues (fallback methods)
- **ERROR**: Errors with full stack traces

### Example Log Output

```
2024-01-15 10:30:45 - __main__ - INFO - Upload endpoint called with 2 files
2024-01-15 10:30:45 - __main__ - DEBUG - Processing file: resume.pdf
2024-01-15 10:30:45 - parser - DEBUG - Attempting PDF extraction with pdfplumber
2024-01-15 10:30:46 - parser - INFO - Successfully parsed resume: resume.pdf - Name: John Doe, Skills: 15
2024-01-15 10:30:46 - __main__ - INFO - Successfully created candidate record: ID=1, Name=John Doe
```

## 🐛 Common Issues & Solutions

### Issue 1: "No files provided"

**Cause**: Frontend not sending files correctly

**Solution**: Check browser console for upload errors. Verify FormData is being created correctly.

### Issue 2: "Error parsing resume"

**Cause**: PDF/DOCX file is corrupted or unreadable

**Solution**: 
- Check backend logs for specific error
- Try a different PDF/DOCX file
- Verify file is not password-protected

### Issue 3: "Database error"

**Cause**: Database connection issue or schema problem

**Solution**:
- Delete `resume_matcher.db` and restart server
- Check database file permissions
- Verify SQLAlchemy is installed correctly

### Issue 4: "TF-IDF vectorization error"

**Cause**: Empty or very short text

**Solution**: 
- System handles this gracefully (returns 0% match)
- Check if resume text was extracted properly
- Verify job description is not empty

## 🔍 Debugging Checklist

- [ ] Backend server starts without errors
- [ ] Health endpoint returns "healthy"
- [ ] Upload directory exists and is writable
- [ ] Database file is created
- [ ] Can upload a PDF file
- [ ] Can upload a DOCX file
- [ ] Can create job description
- [ ] Can analyze candidates
- [ ] Frontend can connect to backend
- [ ] No CORS errors in browser console

## 📊 Frontend Console Logging

The frontend now logs:
- Upload requests with file names
- Analysis requests with job description preview
- All API responses
- Detailed error information

Check browser console (F12) for:
```
Uploading resumes... ["resume1.pdf", "resume2.docx"]
Upload response received: {results: [...], total_uploaded: 2}
Analyzing candidates... {jobDescription: "Software Engineer...", ...}
Analysis response received: {total_candidates: 2, ...}
```

## 🎯 Quick Test Commands

### Test Health
```bash
curl http://localhost:8000/api/health
```

### Test Upload (replace with actual file)
```bash
curl -X POST http://localhost:8000/api/upload -F "files=@test.pdf"
```

### Test Analysis
```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"job_description": "Python developer with 3+ years experience"}'
```

## 📝 Error Response Format

All errors now return:
```json
{
  "detail": "Specific error message here"
}
```

With full stack trace in backend logs.

## ✅ Verification

After fixes, you should see:
1. ✅ No 500 errors
2. ✅ Clear error messages in frontend
3. ✅ Detailed logs in backend console
4. ✅ Successful file uploads
5. ✅ Successful candidate analysis
6. ✅ Health endpoint working

## 🆘 Still Having Issues?

1. **Check backend logs**: Look at `backend/backend.log` or console output
2. **Check frontend console**: Browser DevTools (F12) → Console tab
3. **Test health endpoint**: Verify backend is running
4. **Check file permissions**: Ensure uploads directory is writable
5. **Verify dependencies**: Run `pip install -r requirements.txt` again

All errors are now logged with full context to help identify the exact issue!

