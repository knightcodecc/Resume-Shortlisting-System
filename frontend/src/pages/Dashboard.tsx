import { useState, useEffect, useMemo } from 'react';
import { Filter, Download, Users, TrendingUp, Award, Clock } from 'lucide-react';
import UploadZone from '../components/UploadZone';
import JobDescriptionInput from '../components/JobDescriptionInput';
import CandidateTable from '../components/CandidateTable';
import CandidateDetail from '../components/CandidateDetail';
import FilterSidebar, { FilterState } from '../components/FilterSidebar';
import { analyzeCandidates, exportCandidates, Candidate, UploadResult, JobDescription } from '../utils/api';

export default function Dashboard() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    minMatch: 0,
    selectedSkills: [],
    educationLevel: 'all',
    minExperience: 0,
    maxExperience: 20,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null);
  const [anonymize, setAnonymize] = useState(false);

  const handleUploadComplete = (result: UploadResult) => {
    console.log('Upload complete:', result);
    // Optionally refresh candidates list
  };

  const handleJobDescriptionSet = async (description: string) => {
    if (!description.trim()) {
      alert('Please enter a job description first.');
      return;
    }

    setJobDescription(description);
    setAnalyzing(true);

    try {
      const result = await analyzeCandidates(description, undefined, anonymize);
      
      if (result.message) {
        alert(result.message);
        setCandidates([]);
      } else if (result.candidates) {
        setCandidates(result.candidates || []);
      } else {
        setCandidates([]);
        alert('No candidates found. Please upload resumes first.');
      }
    } catch (error: any) {
      console.error('Error analyzing candidates:', error);
      const errorMessage = error?.response?.data?.detail || error?.message || 'Failed to analyze candidates. Please try again.';
      alert(errorMessage);
      setCandidates([]);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFilterChange = (newFilters: FilterState) => {
    setFilters(newFilters);
  };

  const handleExport = async (format: 'csv' | 'excel' = 'csv') => {
    try {
      await exportCandidates(format, undefined, false);
    } catch (error) {
      console.error('Error exporting candidates:', error);
      alert('Failed to export candidates');
    }
  };

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (candidates.length === 0) {
      return {
        total: 0,
        average: 0,
        topMatch: 0,
        timeSaved: 0,
      };
    }

    const average = candidates.reduce((sum, c) => sum + (c.match_percentage || 0), 0) / candidates.length;
    const topMatch = Math.max(...candidates.map(c => c.match_percentage || 0));
    // Estimate: 5 minutes per resume manually, vs 1 minute with system
    const timeSaved = candidates.length * 4;

    return {
      total: candidates.length,
      average: Math.round(average * 10) / 10,
      topMatch: Math.round(topMatch * 10) / 10,
      timeSaved,
    };
  }, [candidates]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Resume Shortlisting System</h1>
              <p className="mt-1 text-sm text-gray-500">
                Intelligent candidate matching powered by AI
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <label className="flex items-center space-x-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={anonymize}
                  onChange={(e) => setAnonymize(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Anonymize Names</span>
              </label>
              {candidates.length > 0 && (
                <button
                  onClick={() => handleExport('csv')}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center space-x-2"
                >
                  <Download className="h-4 w-4" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upload and Job Description Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div>
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Upload Resumes</h2>
            <UploadZone onUploadComplete={handleUploadComplete} />
          </div>
          <div>
            <JobDescriptionInput 
              onJobDescriptionSet={handleJobDescriptionSet}
            />
          </div>
        </div>

        {/* Summary Cards */}
        {candidates.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Candidates</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{summaryStats.total}</p>
                </div>
                <Users className="h-10 w-10 text-blue-600" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Average Match</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{summaryStats.average}%</p>
                </div>
                <TrendingUp className="h-10 w-10 text-green-600" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Top Match</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{summaryStats.topMatch}%</p>
                </div>
                <Award className="h-10 w-10 text-yellow-600" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Time Saved</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{summaryStats.timeSaved} min</p>
                </div>
                <Clock className="h-10 w-10 text-purple-600" />
              </div>
            </div>
          </div>
        )}

        {/* Results Section */}
        {analyzing ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-600">Analyzing candidates...</p>
          </div>
        ) : candidates.length > 0 ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">
                Candidate Results ({candidates.length})
              </h2>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center space-x-2"
              >
                <Filter className="h-4 w-4" />
                <span>Filters</span>
              </button>
            </div>
            <CandidateTable
              candidates={candidates}
              filters={filters}
              onCandidateClick={(candidate) => setSelectedCandidateId(candidate.id)}
              onStatusChange={() => {
                // Refresh candidates if needed
                if (jobDescription) {
                  handleJobDescriptionSet(jobDescription);
                }
              }}
            />
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No candidates analyzed yet</h3>
            <p className="text-gray-500">
              Upload resumes and provide a job description to start analyzing candidates.
            </p>
          </div>
        )}
      </main>

      {/* Filter Sidebar */}
      <FilterSidebar
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        candidates={candidates}
        onFilterChange={handleFilterChange}
      />

      {/* Candidate Detail Modal */}
      {selectedCandidateId && (
        <CandidateDetail
          candidateId={selectedCandidateId}
          onClose={() => setSelectedCandidateId(null)}
          onStatusChange={() => {
            if (jobDescription) {
              handleJobDescriptionSet(jobDescription);
            }
          }}
        />
      )}
    </div>
  );
}
