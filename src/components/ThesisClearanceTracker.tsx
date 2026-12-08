import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ApaFormattingStatus,
  SchoolName,
  ThesisClearanceStatus,
  ThesisSubmission,
} from '../types/library';
import { useLibrary } from '../context/LibraryContext';

interface ThesisClearanceTrackerProps {
  onNotify: (ok: boolean, message: string) => void;
}

const SCHOOLS: SchoolName[] = [
  'Agriculture',
  'Environmental Studies',
  'Science',
  'Education',
  'Engineering',
  'Economics & Business',
  'Natural Resources',
];

export const ThesisClearanceTracker: React.FC<ThesisClearanceTrackerProps> = ({
  onNotify,
}) => {
  const { theses, addThesis, updateThesis, approveThesisClearance } =
    useLibrary();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    ThesisClearanceStatus | 'all'
  >('all');
  const [reviewingThesis, setReviewingThesis] =
    useState<ThesisSubmission | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Review modal state
  const [editPlag, setEditPlag] = useState(10);
  const [editAi, setEditAi] = useState(12);
  const [editApa, setEditApa] = useState<ApaFormattingStatus>('Approved');
  const [editHardbound, setEditHardbound] = useState(true);
  const [editNotes, setEditNotes] = useState('');

  // Add thesis form state
  const [studentName, setStudentName] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [degreeProgram, setDegreeProgram] = useState('MSc Agronomy');
  const [school, setSchool] = useState<SchoolName>('Agriculture');
  const [title, setTitle] = useState('');
  const [supervisor, setSupervisor] = useState('');
  const [plagScore, setPlagScore] = useState(10);
  const [aiScore, setAiScore] = useState(12);
  const [apaStatus, setApaStatus] = useState<ApaFormattingStatus>('Approved');
  const [hardbound, setHardbound] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return theses.filter((t) => {
      if (statusFilter !== 'all' && t.clearanceStatus !== statusFilter)
        return false;
      if (!q) return true;
      return (
        t.studentName.toLowerCase().includes(q) ||
        t.regNumber.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.degreeProgram.toLowerCase().includes(q)
      );
    });
  }, [theses, query, statusFilter]);

  const summary = useMemo(() => {
    return {
      total: theses.length,
      cleared: theses.filter((t) => t.clearanceStatus === 'Cleared').length,
      underReview: theses.filter((t) => t.clearanceStatus === 'Under Review')
        .length,
      actionRequired: theses.filter(
        (t) => t.clearanceStatus === 'Action Required'
      ).length,
    };
  }, [theses]);

  const openReviewModal = (th: ThesisSubmission) => {
    setReviewingThesis(th);
    setEditPlag(th.plagiarismScore);
    setEditAi(th.aiScore);
    setEditApa(th.apaStatus);
    setEditHardbound(th.hardboundDeposited);
    setEditNotes(th.clearanceNotes);
  };

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingThesis) return;
    const res = updateThesis(reviewingThesis.id, {
      plagiarismScore: Number(editPlag),
      aiScore: Number(editAi),
      apaStatus: editApa,
      hardboundDeposited: editHardbound,
      clearanceNotes: editNotes.trim(),
    });
    onNotify(res.ok, res.message);
    setReviewingThesis(null);
  };

  const handleApproveClearance = (thesisId: string) => {
    const res = approveThesisClearance(thesisId);
    onNotify(res.ok, res.message);
  };

  const handleCreateThesis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !regNumber.trim() || !title.trim()) {
      onNotify(
        false,
        'Candidate Name, Registration Number, and Thesis Title are required.'
      );
      return;
    }

    const res = addThesis({
      studentName: studentName.trim(),
      regNumber: regNumber.trim(),
      degreeProgram: degreeProgram.trim(),
      school,
      title: title.trim(),
      supervisor: supervisor.trim() || 'Board of Postgraduate Studies',
      plagiarismScore: Number(plagScore),
      aiScore: Number(aiScore),
      apaStatus,
      hardboundDeposited: hardbound,
      clearanceNotes:
        plagScore <= 15 && aiScore <= 20 && apaStatus === 'Approved'
          ? 'Meets Turnitin, AI, and APA thresholds. Pending final librarian signature.'
          : 'Requires revision to meet Chepkoilel University similarity/AI/APA standards.',
    });
    onNotify(res.ok, res.message);
    if (res.ok) {
      setShowAddModal(false);
      setStudentName('');
      setRegNumber('');
      setTitle('');
      setSupervisor('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & University Policy Thresholds */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#16653E]">
            3rd Floor Postgraduate Thesis Unit & Institutional Repository
          </p>
          <h2 className="text-lg font-semibold text-neutral-900 mt-0.5">
            Postgraduate Thesis & Dissertation Clearance Tracker
          </h2>
          <p className="text-xs text-neutral-600 mt-1 tabular-nums">
            Mandatory Graduation Thresholds: Plagiarism Similarity{' '}
            <strong className="text-neutral-900">&le; 15%</strong> · AI
            Detection <strong className="text-neutral-900">&le; 20%</strong> ·
            APA 7th Formatting{' '}
            <strong className="text-neutral-900">Approved</strong> · Hardbound &
            PDF Deposit
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Log Thesis Submission
        </button>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-4">
          <span className="text-xs text-neutral-500">Total Submissions</span>
          <p className="mt-1 text-2xl font-semibold font-mono text-neutral-900 tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-4">
          <span className="text-xs text-neutral-500">Cleared for Graduation</span>
          <p className="mt-1 text-2xl font-semibold font-mono text-[#15803D] tabular-nums">
            {summary.cleared}
          </p>
        </div>
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-4">
          <span className="text-xs text-neutral-500">Ready for Sign-Off</span>
          <p className="mt-1 text-2xl font-semibold font-mono text-[#B45309] tabular-nums">
            {summary.underReview}
          </p>
        </div>
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-4">
          <span className="text-xs text-neutral-500">Action Required</span>
          <p className="mt-1 text-2xl font-semibold font-mono text-[#B91C1C] tabular-nums">
            {summary.actionRequired}
          </p>
        </div>
      </section>

      {/* Submissions Table */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5EAE6] flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search PG Reg No, student, thesis title..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DCD6] rounded-lg focus:bg-white focus:border-[#16653E] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F1] rounded-lg">
            {(
              [
                'all',
                'Under Review',
                'Action Required',
                'Cleared',
              ] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-[#0D3B26] text-white'
                    : 'text-neutral-700 hover:text-neutral-900'
                }`}
              >
                {st === 'all' ? 'All Candidates' : st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5EAE6] bg-[#F8F9F7] text-xs font-semibold text-neutral-600">
                <th className="py-3 px-5">Candidate & Program</th>
                <th className="py-3 px-4">Thesis Title</th>
                <th className="py-3 px-4 text-right">Similarity (&le;15%)</th>
                <th className="py-3 px-4 text-right">AI (&le;20%)</th>
                <th className="py-3 px-4">APA & Deposit</th>
                <th className="py-3 px-4">Clearance Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EE] text-sm">
              {filtered.map((th) => {
                const plagOk = th.plagiarismScore <= 15;
                const aiOk = th.aiScore <= 20;
                const apaOk = th.apaStatus === 'Approved';
                const canApprove =
                  th.clearanceStatus !== 'Cleared' &&
                  plagOk &&
                  aiOk &&
                  apaOk &&
                  th.hardboundDeposited;

                return (
                  <tr key={th.id} className="hover:bg-[#FAFBF9]">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <p className="font-semibold text-neutral-900">
                        {th.studentName}
                      </p>
                      <p className="text-xs font-mono text-neutral-500">
                        {th.regNumber}
                      </p>
                      <p className="text-xs text-neutral-600 mt-0.5">
                        {th.degreeProgram}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-xs font-medium text-neutral-900 line-clamp-2 leading-snug">
                        {th.title}
                      </p>
                      <p className="text-[11px] text-neutral-500 mt-1">
                        Sup: {th.supervisor}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                      <span
                        className={
                          plagOk ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }
                      >
                        {th.plagiarismScore}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                      <span
                        className={aiOk ? 'text-[#15803D]' : 'text-[#B91C1C]'}
                      >
                        {th.aiScore}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <p
                        className={`font-medium ${
                          apaOk ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        APA: {th.apaStatus}
                      </p>
                      <p className="text-neutral-500 mt-0.5">
                        {th.hardboundDeposited
                          ? 'Hardbound & PDF Verified'
                          : 'Awaiting Hardbound Deposit'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          th.clearanceStatus === 'Cleared'
                            ? 'text-[#15803D]'
                            : th.clearanceStatus === 'Under Review'
                            ? 'text-[#B45309]'
                            : 'text-[#B91C1C]'
                        }`}
                      >
                        {th.clearanceStatus === 'Cleared' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5" />
                        )}
                        {th.clearanceStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openReviewModal(th)}
                          className="px-2.5 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg inline-flex items-center gap-1"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          Audit
                        </button>
                        {th.clearanceStatus !== 'Cleared' && (
                          <button
                            type="button"
                            onClick={() => handleApproveClearance(th.id)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                              canApprove
                                ? 'bg-[#0D3B26] text-white hover:bg-[#134E33]'
                                : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200'
                            }`}
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            Clear
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit / Edit Thesis Modal */}
      {reviewingThesis && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE2DD] rounded-xl max-w-lg w-full shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5EAE6] flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#16653E]">
                  {reviewingThesis.regNumber} · {reviewingThesis.studentName}
                </p>
                <h3 className="text-base font-semibold text-neutral-900">
                  Thesis Compliance Audit
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewingThesis(null)}
                className="p-1 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReview} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Plagiarism Similarity % (&le; 15%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editPlag}
                    onChange={(e) => setEditPlag(Number(e.target.value))}
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    AI Detection Score % (&le; 20%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editAi}
                    onChange={(e) => setEditAi(Number(e.target.value))}
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  APA 7th Edition Formatting Review
                </label>
                <select
                  value={editApa}
                  onChange={(e) =>
                    setEditApa(e.target.value as ApaFormattingStatus)
                  }
                  className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg bg-white"
                >
                  <option value="Approved">Approved</option>
                  <option value="Pending">Pending</option>
                  <option value="Revision Required">Revision Required</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-neutral-800">
                <input
                  type="checkbox"
                  checked={editHardbound}
                  onChange={(e) => setEditHardbound(e.target.checked)}
                  className="rounded border-neutral-300 text-[#0D3B26]"
                />
                <span>
                  Hardbound copy & Institutional Repository PDF deposited
                </span>
              </label>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Examiner / Librarian Notes
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#E5EAE6]">
                <button
                  type="button"
                  onClick={() => setReviewingThesis(null)}
                  className="px-4 py-2 text-sm font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg"
                >
                  Save Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log New Thesis Submission Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE2DD] rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5EAE6] flex items-center justify-between">
              <h3 className="text-base font-semibold text-neutral-900">
                Log Postgraduate Thesis Submission
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateThesis} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Collins Kipkemoi"
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    PG Registration Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={regNumber}
                    onChange={(e) => setRegNumber(e.target.value)}
                    placeholder="e.g. PG/AGR/0088/24"
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Degree Program
                  </label>
                  <input
                    type="text"
                    value={degreeProgram}
                    onChange={(e) => setDegreeProgram(e.target.value)}
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    School
                  </label>
                  <select
                    value={school}
                    onChange={(e) => setSchool(e.target.value as SchoolName)}
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg bg-white"
                  >
                    {SCHOOLS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Thesis / Dissertation Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Lead Supervisor
                  </label>
                  <input
                    type="text"
                    value={supervisor}
                    onChange={(e) => setSupervisor(e.target.value)}
                    placeholder="e.g. Prof. J. Okalebo"
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    APA 7th Formatting
                  </label>
                  <select
                    value={apaStatus}
                    onChange={(e) =>
                      setApaStatus(e.target.value as ApaFormattingStatus)
                    }
                    className="w-full py-2 px-3 border border-[#D4DCD6] rounded-lg bg-white"
                  >
                    <option value="Approved">Approved</option>
                    <option value="Pending">Pending</option>
                    <option value="Revision Required">Revision Required</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Plagiarism Score % (&le; 15%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={plagScore}
                    onChange={(e) => setPlagScore(Number(e.target.value))}
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    AI Detection Score % (&le; 20%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={aiScore}
                    onChange={(e) => setAiScore(Number(e.target.value))}
                    className="w-full py-2 px-3 font-mono border border-[#D4DCD6] rounded-lg"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-neutral-800">
                <input
                  type="checkbox"
                  checked={hardbound}
                  onChange={(e) => setHardbound(e.target.checked)}
                  className="rounded border-neutral-300 text-[#0D3B26]"
                />
                <span>Hardbound & Digital PDF Deposit Received</span>
              </label>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#E5EAE6]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0D3B26] hover:bg-[#134E33] rounded-lg"
                >
                  Submit Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
