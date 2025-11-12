import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface Candidate {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  match_percentage?: number;
  skills_match_score?: number;
  experience_score?: number;
  education_score?: number;
  keyword_score?: number;
  skills: string[];
  education: Education[];
  work_experience: WorkExperience[];
  matched_skills?: string[];
  missing_skills?: string[];
  match_details?: any;
  shortlisted?: number;
  original_filename?: string;
}

export interface Education {
  degree: string;
  institution: string;
  year?: string;
}

export interface WorkExperience {
  company: string;
  role: string;
  duration: string;
  responsibilities: string[];
}

export interface JobDescription {
  id: number;
  title?: string;
  description: string;
  extracted_skills?: string[];
  created_at: string;
}

export interface AnalysisResult {
  total_candidates: number;
  average_match: number;
  top_match: number;
  candidates: Candidate[];
  message?: string;
}

export interface UploadResult {
  results: Array<{
    filename: string;
    success: boolean;
    candidate_id?: number;
    name?: string;
    email?: string;
    error?: string;
  }>;
  total_uploaded: number;
}

// API functions
export const uploadResumes = async (files: File[]): Promise<UploadResult> => {
  try {
    console.log('Uploading resumes...', files.map(f => f.name));
    
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    const response = await api.post<UploadResult>('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    console.log('Upload response received:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Error in uploadResumes:', error);
    console.error('Error response:', error?.response?.data);
    throw error;
  }
};

export const createJobDescription = async (description: string, title?: string): Promise<JobDescription> => {
  const response = await api.post<JobDescription>('/job-description', {
    description,
    title,
  });

  return response.data;
};

export const analyzeCandidates = async (
  jobDescription?: string,
  jobDescriptionId?: number,
  anonymize: boolean = false
): Promise<AnalysisResult> => {
  try {
    console.log('Analyzing candidates...', { jobDescription: jobDescription?.substring(0, 50), jobDescriptionId, anonymize });
    
    const response = await api.post<AnalysisResult>('/analyze', {
      job_description: jobDescription,
      job_description_id: jobDescriptionId,
      anonymize,
    });

    console.log('Analysis response received:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Error in analyzeCandidates:', error);
    console.error('Error response:', error?.response?.data);
    throw error;
  }
};

export const getCandidates = async (jobDescriptionId?: number, minMatch?: number): Promise<{ candidates: Candidate[] }> => {
  const params: any = {};
  if (jobDescriptionId) params.job_description_id = jobDescriptionId;
  if (minMatch) params.min_match = minMatch;

  const response = await api.get<{ candidates: Candidate[] }>('/candidates', { params });
  return response.data;
};

export const getCandidateDetail = async (candidateId: number): Promise<Candidate> => {
  const response = await api.get<Candidate>(`/candidates/${candidateId}`);
  return response.data;
};

export const updateCandidateStatus = async (candidateId: number, shortlisted: number): Promise<void> => {
  await api.patch(`/candidates/${candidateId}`, { shortlisted });
};

export const downloadResume = async (candidateId: number): Promise<void> => {
  const response = await api.get(`/candidates/${candidateId}/download`, {
    responseType: 'blob',
  });

  const blob = new Blob([response.data]);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `resume_${candidateId}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

export const exportCandidates = async (format: 'csv' | 'excel' = 'csv', jobDescriptionId?: number, shortlistedOnly: boolean = false): Promise<void> => {
  const params: any = { format };
  if (jobDescriptionId) params.job_description_id = jobDescriptionId;
  if (shortlistedOnly) params.shortlisted_only = shortlistedOnly;

  const response = await api.get('/export', {
    params,
    responseType: 'blob',
  });

  const blob = new Blob([response.data]);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `candidates_export_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xlsx' : 'csv'}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

export const getJobDescriptions = async (): Promise<{ job_descriptions: JobDescription[] }> => {
  const response = await api.get<{ job_descriptions: JobDescription[] }>('/job-descriptions');
  return response.data;
};

