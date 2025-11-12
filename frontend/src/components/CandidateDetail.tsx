import { useEffect, useState } from 'react';
import { X, Download, CheckCircle, XCircle, Calendar, GraduationCap, Briefcase } from 'lucide-react';
import { Candidate, getCandidateDetail, updateCandidateStatus, downloadResume } from '../utils/api';
import { RadialBarChart, RadialBar, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

interface CandidateDetailProps {
  candidateId: number | null;
  onClose: () => void;
  onStatusChange: () => void;
}

export default function CandidateDetail({ candidateId, onClose, onStatusChange }: CandidateDetailProps) {
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (candidateId) {
      loadCandidate();
    }
  }, [candidateId]);

  const loadCandidate = async () => {
    if (!candidateId) return;
    
    setLoading(true);
    try {
      const data = await getCandidateDetail(candidateId);
      setCandidate(data);
    } catch (error) {
      console.error('Error loading candidate:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (status: number) => {
    if (!candidateId) return;
    
    try {
      await updateCandidateStatus(candidateId, status);
      await loadCandidate();
      onStatusChange();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleDownload = async () => {
    if (!candidateId) return;
    
    try {
      await downloadResume(candidateId);
    } catch (error) {
      console.error('Error downloading resume:', error);
      alert('Failed to download resume');
    }
  };

  if (!candidateId) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8">
          <p className="text-gray-600">Loading candidate details...</p>
        </div>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8">
          <p className="text-gray-600">Candidate not found</p>
          <button onClick={onClose} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg">
            Close
          </button>
        </div>
      </div>
    );
  }

  // Prepare chart data
  const matchBreakdownData = [
    { name: 'Skills', value: candidate.skills_match_score || 0, fill: '#3B82F6' },
    { name: 'Experience', value: candidate.experience_score || 0, fill: '#10B981' },
    { name: 'Education', value: candidate.education_score || 0, fill: '#F59E0B' },
    { name: 'Keywords', value: candidate.keyword_score || 0, fill: '#8B5CF6' },
  ];

  const skillsData = [
    { name: 'Matched', value: (candidate.matched_skills || []).length, fill: '#10B981' },
    { name: 'Missing', value: (candidate.missing_skills || []).length, fill: '#EF4444' },
  ];

  const getMatchColor = (match: number | undefined) => {
    if (!match) return 'text-gray-500';
    if (match >= 80) return 'text-green-600';
    if (match >= 60) return 'text-yellow-600';
    return 'text-gray-500';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">{candidate.name || 'Unknown Candidate'}</h2>
            <p className="text-sm text-gray-500 mt-1">{candidate.email || 'No email'}</p>
          </div>
          <div className="flex items-center space-x-3">
            <span className={`text-3xl font-bold ${getMatchColor(candidate.match_percentage)}`}>
              {candidate.match_percentage?.toFixed(1) || 'N/A'}%
            </span>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Match Breakdown Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Match Breakdown</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={matchBreakdownData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {matchBreakdownData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Skills Analysis</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={skillsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {skillsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Skills */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
              <Briefcase className="h-5 w-5 mr-2 text-blue-600" />
              Skills
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-green-700 mb-2">Matched Skills ({candidate.matched_skills?.length || 0})</p>
                <div className="flex flex-wrap gap-2">
                  {(candidate.matched_skills || []).map((skill, i) => (
                    <span key={i} className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-red-700 mb-2">Missing Skills ({candidate.missing_skills?.length || 0})</p>
                <div className="flex flex-wrap gap-2">
                  {(candidate.missing_skills || []).map((skill, i) => (
                    <span key={i} className="px-3 py-1 bg-red-100 text-red-800 text-sm rounded-full">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">All Skills</p>
                <div className="flex flex-wrap gap-2">
                  {(candidate.skills || []).map((skill, i) => (
                    <span key={i} className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Work Experience */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
              <Briefcase className="h-5 w-5 mr-2 text-blue-600" />
              Work Experience
            </h3>
            <div className="space-y-4">
              {(candidate.work_experience || []).map((exp, i) => (
                <div key={i} className="border-l-4 border-blue-500 pl-4 py-2">
                  <h4 className="font-semibold text-gray-800">{exp.role || 'N/A'}</h4>
                  <p className="text-sm text-gray-600">{exp.company || 'N/A'}</p>
                  <p className="text-xs text-gray-500 flex items-center mt-1">
                    <Calendar className="h-3 w-3 mr-1" />
                    {exp.duration || 'N/A'}
                  </p>
                  {exp.responsibilities && exp.responsibilities.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {exp.responsibilities.slice(0, 3).map((resp, j) => (
                        <li key={j} className="text-sm text-gray-600 list-disc list-inside">
                          {resp}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Education */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
              <GraduationCap className="h-5 w-5 mr-2 text-blue-600" />
              Education
            </h3>
            <div className="space-y-3">
              {(candidate.education || []).map((edu, i) => (
                <div key={i} className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-800">{edu.degree || 'N/A'}</h4>
                  <p className="text-sm text-gray-600">{edu.institution || 'N/A'}</p>
                  {edu.year && (
                    <p className="text-xs text-gray-500 mt-1">{edu.year}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Contact Information</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <p className="text-sm"><span className="font-medium">Email:</span> {candidate.email || 'N/A'}</p>
              <p className="text-sm"><span className="font-medium">Phone:</span> {candidate.phone || 'N/A'}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="flex items-center space-x-3">
              <button
                onClick={handleDownload}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Download Resume</span>
              </button>
            </div>
            <div className="flex items-center space-x-3">
              {candidate.shortlisted === 1 ? (
                <span className="px-4 py-2 bg-green-100 text-green-800 rounded-lg flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4" />
                  <span>Shortlisted</span>
                </span>
              ) : candidate.shortlisted === -1 ? (
                <span className="px-4 py-2 bg-red-100 text-red-800 rounded-lg flex items-center space-x-2">
                  <XCircle className="h-4 w-4" />
                  <span>Rejected</span>
                </span>
              ) : (
                <>
                  <button
                    onClick={() => handleStatusChange(1)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>Shortlist</span>
                  </button>
                  <button
                    onClick={() => handleStatusChange(-1)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center space-x-2"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Reject</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

