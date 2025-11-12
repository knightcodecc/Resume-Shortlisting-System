import React, { useState, useEffect } from 'react';
import './App.css';
import { analyzeResumes, checkHealth, Candidate } from './services/api';

function App() {
  const [files, setFiles] = useState<File[]>([]);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Candidate[]>([]);
  const [error, setError] = useState('');
  const [backendStatus, setBackendStatus] = useState<string>('checking...');

  // Check backend health on mount
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const health = await checkHealth();
        setBackendStatus(health.status === 'healthy' ? '✅ Connected' : '❌ Unhealthy');
      } catch (err) {
        setBackendStatus('❌ Disconnected');
        console.error('Backend health check failed:', err);
      }
    };
    checkBackend();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
      setError('');
    }
  };

  const handleAnalyze = async () => {
    if (files.length === 0) {
      setError('Please upload at least one resume');
      return;
    }

    if (jobDescription.trim().length < 10) {
      setError('Please enter a detailed job description (at least 10 characters)');
      return;
    }

    setLoading(true);
    setError('');
    setResults([]);

    try {
      const response = await analyzeResumes(files, jobDescription);
      if (response.candidates && response.candidates.length > 0) {
        setResults(response.candidates);
      } else {
        setError('No candidates found. Please upload resumes first.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to analyze resumes. Make sure the backend is running.');
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#f59e0b';
    return '#6b7280';
  };

  return (
    <div className="App">
      <header className="header">
        <h1>🎯 Resume Shortlisting System</h1>
        <p>Powered by AI - Intelligent Candidate Matching</p>
        <div className="backend-status">
          Backend Status: <strong>{backendStatus}</strong>
        </div>
      </header>

      <div className="container">
        {/* Upload Section */}
        <div className="card">
          <h2>📄 Upload Resumes</h2>
          <div className="upload-zone">
            <input
              type="file"
              multiple
              accept=".pdf,.docx"
              onChange={handleFileChange}
              id="file-upload"
              className="file-input"
            />
            <label htmlFor="file-upload" className="upload-label">
              📄 Click to upload resumes (PDF or DOCX)
            </label>
          </div>
          {files.length > 0 && (
            <div className="file-list">
              <p><strong>{files.length}</strong> file(s) selected:</p>
              <ul>
                {files.map((file, idx) => (
                  <li key={idx}>{file.name}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Job Description Section */}
        <div className="card">
          <h2>📝 Job Description</h2>
          <textarea
            className="job-description-input"
            placeholder="Enter the job description here... Include required skills, experience, qualifications, etc."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            rows={8}
          />
        </div>

        {/* Analyze Button */}
        <button
          className="analyze-button"
          onClick={handleAnalyze}
          disabled={loading || backendStatus.includes('Disconnected')}
        >
          {loading ? '⏳ Analyzing...' : '🚀 Analyze Candidates'}
        </button>

        {/* Error Message */}
        {error && (
          <div className="error-message">
            ❌ {error}
          </div>
        )}

        {/* Results Section */}
        {results.length > 0 && (
          <div className="results-section">
            <h2>📊 Analysis Results</h2>
            <div className="summary-cards">
              <div className="summary-card">
                <h3>{results.length}</h3>
                <p>Total Candidates</p>
              </div>
              <div className="summary-card">
                <h3>
                  {Math.round(
                    results.reduce((sum, c) => sum + (c.matchScore || c.match_percentage || 0), 0) / results.length
                  )}%
                </h3>
                <p>Average Match</p>
              </div>
              <div className="summary-card">
                <h3>{Math.round(results[0]?.matchScore || results[0]?.match_percentage || 0)}%</h3>
                <p>Top Match</p>
              </div>
            </div>

            <div className="candidates-grid">
              {results.map((candidate, idx) => {
                const score = candidate.matchScore || candidate.match_percentage || 0;
                return (
                  <div key={candidate.id || idx} className="candidate-card">
                    <div className="candidate-header">
                      <div>
                        <h3>#{idx + 1} {candidate.name || 'Unknown'}</h3>
                        {candidate.filename && (
                          <p className="filename">{candidate.filename}</p>
                        )}
                      </div>
                      <div
                        className="match-score"
                        style={{ backgroundColor: getScoreColor(score) }}
                      >
                        {Math.round(score)}%
                      </div>
                    </div>

                    <div className="candidate-details">
                      {candidate.email && (
                        <p>📧 {candidate.email}</p>
                      )}
                      {candidate.phone && (
                        <p>📱 {candidate.phone}</p>
                      )}
                    </div>

                    {candidate.skills && candidate.skills.length > 0 && (
                      <div className="skills-section">
                        <strong>Skills:</strong>
                        <div className="skills-tags">
                          {candidate.skills.slice(0, 10).map((skill, sidx) => (
                            <span key={sidx} className="skill-tag">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {(candidate.education && candidate.education.length > 0) && (
                      <div className="education-section">
                        <strong>Education:</strong>
                        {candidate.education.map((edu: any, eidx: number) => (
                          <p key={eidx} className="education-item">
                            {edu.degree || 'N/A'} - {edu.institution || 'N/A'}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
