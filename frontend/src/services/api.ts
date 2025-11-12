import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface Candidate {
  id: number;
  filename?: string;
  name: string;
  email?: string;
  phone?: string;
  matchScore?: number;
  match_percentage?: number;
  skills: string[];
  experience?: any[];
  education?: any[];
  work_experience?: any[];
}

export interface AnalysisResponse {
  success?: boolean;
  total_candidates?: number;
  totalCandidates?: number;
  candidates: Candidate[];
  message?: string;
}

export const analyzeResumes = async (
  files: File[],
  jobDescription: string
): Promise<AnalysisResponse> => {
  try {
    console.log('Uploading files and analyzing...', files.map(f => f.name));
    
    // Step 1: Upload files
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const uploadResponse = await api.post('/api/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    console.log('Upload response:', uploadResponse.data);

    // Step 2: Analyze candidates
    const analyzeResponse = await api.post<AnalysisResponse>('/api/analyze', {
      job_description: jobDescription,
      anonymize: false,
    });

    console.log('Analysis response:', analyzeResponse.data);

    // Transform response to match expected format
    const candidates = analyzeResponse.data.candidates.map(c => ({
      ...c,
      matchScore: c.match_percentage || c.matchScore || 0,
      filename: c.filename || 'Unknown',
    }));

    return {
      success: true,
      totalCandidates: candidates.length,
      total_candidates: candidates.length,
      candidates,
    };
  } catch (error: any) {
    console.error('API Error:', error);
    console.error('Error response:', error?.response?.data);
    throw new Error(
      error.response?.data?.detail || error.message || 'Failed to analyze resumes'
    );
  }
};

export const checkHealth = async () => {
  try {
    const response = await api.get('/api/health');
    return response.data;
  } catch (error: any) {
    console.error('Health check failed:', error);
    throw error;
  }
};

export const uploadResumes = async (files: File[]) => {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });

  const response = await api.post('/api/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

