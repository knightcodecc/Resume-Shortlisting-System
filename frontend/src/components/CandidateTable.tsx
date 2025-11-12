import { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, Eye, Download, CheckCircle, XCircle } from 'lucide-react';
import { Candidate, updateCandidateStatus, downloadResume } from '../utils/api';
import { FilterState } from './FilterSidebar';

interface CandidateTableProps {
  candidates: Candidate[];
  filters: FilterState;
  onCandidateClick: (candidate: Candidate) => void;
  onStatusChange: () => void;
}

type SortField = 'match_percentage' | 'name' | 'experience_score' | 'education_score';
type SortDirection = 'asc' | 'desc';

export default function CandidateTable({ 
  candidates, 
  filters, 
  onCandidateClick,
  onStatusChange 
}: CandidateTableProps) {
  const [sortField, setSortField] = useState<SortField>('match_percentage');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  // Filter and sort candidates
  const filteredAndSortedCandidates = useMemo(() => {
    let filtered = [...candidates];

    // Apply filters
    filtered = filtered.filter(candidate => {
      // Match percentage filter
      if (candidate.match_percentage && candidate.match_percentage < filters.minMatch) {
        return false;
      }

      // Skills filter
      if (filters.selectedSkills.length > 0) {
        const candidateSkills = (candidate.skills || []).map(s => s.toLowerCase());
        const hasAllSkills = filters.selectedSkills.every(skill => 
          candidateSkills.some(cs => cs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(cs))
        );
        if (!hasAllSkills) return false;
      }

      // Education filter
      if (filters.educationLevel !== 'all') {
        const education = candidate.education || [];
        const hasEducation = education.some(edu => 
          edu.degree?.toLowerCase().includes(filters.educationLevel)
        );
        if (!hasEducation) return false;
      }

      // Experience filter (simplified - based on work_experience length)
      const experienceYears = (candidate.work_experience || []).length;
      if (experienceYears < filters.minExperience || experienceYears > filters.maxExperience) {
        return false;
      }

      return true;
    });

    // Sort
    filtered.sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];

      if (sortField === 'name') {
        aValue = aValue || '';
        bValue = bValue || '';
      } else {
        aValue = aValue || 0;
        bValue = bValue || 0;
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [candidates, filters, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const toggleRow = (id: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const handleStatusChange = async (candidateId: number, status: number) => {
    try {
      await updateCandidateStatus(candidateId, status);
      onStatusChange();
    } catch (error) {
      console.error('Error updating candidate status:', error);
    }
  };

  const handleDownload = async (candidateId: number) => {
    try {
      await downloadResume(candidateId);
    } catch (error) {
      console.error('Error downloading resume:', error);
      alert('Failed to download resume');
    }
  };

  const getMatchColor = (match: number | undefined) => {
    if (!match) return 'text-gray-500';
    if (match >= 80) return 'text-green-600 font-semibold';
    if (match >= 60) return 'text-yellow-600 font-semibold';
    return 'text-gray-500';
  };

  const getMatchBgColor = (match: number | undefined) => {
    if (!match) return 'bg-gray-100';
    if (match >= 80) return 'bg-green-100';
    if (match >= 60) return 'bg-yellow-100';
    return 'bg-gray-100';
  };

  if (filteredAndSortedCandidates.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <p className="text-gray-500">No candidates match the current filters.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                Rank
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('name')}
              >
                Name
                {sortField === 'name' && (
                  sortDirection === 'asc' ? <ChevronUp className="inline h-4 w-4 ml-1" /> : <ChevronDown className="inline h-4 w-4 ml-1" />
                )}
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('match_percentage')}
              >
                Match %
                {sortField === 'match_percentage' && (
                  sortDirection === 'asc' ? <ChevronUp className="inline h-4 w-4 ml-1" /> : <ChevronDown className="inline h-4 w-4 ml-1" />
                )}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Key Skills
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Experience
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Education
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAndSortedCandidates.map((candidate, index) => (
              <>
                <tr 
                  key={candidate.id}
                  className="hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => toggleRow(candidate.id)}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    #{index + 1}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {candidate.name || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 rounded-full text-sm ${getMatchColor(candidate.match_percentage)} ${getMatchBgColor(candidate.match_percentage)}`}>
                      {candidate.match_percentage?.toFixed(1) || 'N/A'}%
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <div className="flex flex-wrap gap-1">
                      {(candidate.skills || []).slice(0, 3).map((skill, i) => (
                        <span key={i} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                          {skill}
                        </span>
                      ))}
                      {(candidate.skills || []).length > 3 && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                          +{(candidate.skills || []).length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {(candidate.work_experience || []).length} position{(candidate.work_experience || []).length !== 1 ? 's' : ''}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {candidate.education?.[0]?.degree || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onCandidateClick(candidate)}
                        className="text-blue-600 hover:text-blue-800"
                        title="View Details"
                      >
                        <Eye className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDownload(candidate.id)}
                        className="text-gray-600 hover:text-gray-800"
                        title="Download Resume"
                      >
                        <Download className="h-5 w-5" />
                      </button>
                      {candidate.shortlisted === 1 ? (
                        <CheckCircle className="h-5 w-5 text-green-500" title="Shortlisted" />
                      ) : candidate.shortlisted === -1 ? (
                        <XCircle className="h-5 w-5 text-red-500" title="Rejected" />
                      ) : null}
                    </div>
                  </td>
                </tr>
                {expandedRows.has(candidate.id) && (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 bg-gray-50">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <h4 className="font-medium text-gray-700 mb-2">Skills</h4>
                          <div className="flex flex-wrap gap-1">
                            {(candidate.skills || []).map((skill, i) => (
                              <span key={i} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-700 mb-2">Contact</h4>
                          <p className="text-gray-600">{candidate.email || 'N/A'}</p>
                          <p className="text-gray-600">{candidate.phone || 'N/A'}</p>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-700 mb-2">Match Breakdown</h4>
                          <p className="text-gray-600">Skills: {candidate.skills_match_score?.toFixed(1)}%</p>
                          <p className="text-gray-600">Experience: {candidate.experience_score?.toFixed(1)}%</p>
                          <p className="text-gray-600">Education: {candidate.education_score?.toFixed(1)}%</p>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-700 mb-2">Actions</h4>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleStatusChange(candidate.id, 1)}
                              className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700"
                            >
                              Shortlist
                            </button>
                            <button
                              onClick={() => handleStatusChange(candidate.id, -1)}
                              className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

