import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Wrench,
  ArrowLeft,
  Building2,
  Home,
  User,
  Clock,
  Sparkles,
  Send,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Truck,
  Paperclip,
  ShieldAlert,
  Upload,
  Camera,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { api } from '../services/api';
import {
  MaintenanceTicket,
  TicketStatus,
  TicketPriority,
  Technician,
  Vendor,
} from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function TicketDetailPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();
  const { formatDate } = useI18n();
  const { success, error } = useToast();

  const [ticket, setTicket] = useState<MaintenanceTicket | null>(null);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);

  // Status & Assignment Controls
  const [status, setStatus] = useState<TicketStatus>('New');
  const [priority, setPriority] = useState<TicketPriority>('High');
  const [selectedTech, setSelectedTech] = useState('');
  const [selectedVendor, setSelectedVendor] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [comments, setComments] = useState<
    { id: string; author: string; text: string; time: string; isInternal: boolean }[]
  >([
    {
      id: 'c-1',
      author: 'Marcus Vance (Tenant)',
      text: 'Water was pooling near the baseboards earlier this morning. Please send technician ASAP.',
      time: '2026-11-06T09:30:00Z',
      isInternal: false,
    },
    {
      id: 'c-2',
      author: 'Elena Rostova (Manager)',
      text: 'Lead technician dispatched with isolation valve kit.',
      time: '2026-11-06T10:00:00Z',
      isInternal: true,
    },
  ]);
  const [newComment, setNewComment] = useState('');
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [isAiSummarizing, setIsAiSummarizing] = useState(false);
  const [aiExecutiveBrief, setAiExecutiveBrief] = useState<string | null>(null);

  useEffect(() => {
    if (!ticketId) return;
    setLoading(true);
    Promise.all([api.getTicket(ticketId), api.getTechnicians(), api.getVendors()])
      .then(([t, techs, vends]) => {
        setTicket(t);
        setStatus(t.status);
        setPriority(t.priority);
        setSelectedTech(t.assignedTechnicianId || '');
        setSelectedVendor(t.assignedVendorId || '');
        setInternalNote(t.internalNotes || '');
        setTechnicians(techs);
        setVendors(vends);
      })
      .catch(err => {
        error('Not Found', 'Ticket details could not be retrieved.');
      })
      .finally(() => setLoading(false));
  }, [ticketId]);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !ticket) return;
    setIsUploadingPhoto(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await api.uploadFile({
            fileName: file.name,
            fileType: file.type || 'image/jpeg',
            dataUrl: reader.result as string,
            category: 'Maintenance Photo',
          });
          const updatedAttachments = [...(ticket.attachments || []), res.url];
          const updatedTicket = await api.updateTicket(ticket.id, {
            attachments: updatedAttachments,
          });
          setTicket(updatedTicket);
          success('Photo Attached & Stored', `Saved photo "${file.name}" to ticket.`);
        } catch (err: any) {
          error('Upload Failed', err.message);
        } finally {
          setIsUploadingPhoto(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      error('File Error', err.message);
      setIsUploadingPhoto(false);
    }
  };

  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (!ticket) return;
    try {
      const updated = await api.updateTicket(ticket.id, { status: newStatus });
      setTicket(updated);
      setStatus(newStatus);
      success('Status Updated', `Work order status changed to "${newStatus}"`);
    } catch (err: any) {
      error('Failed to update status', err.message);
    }
  };

  const handleAssignSubmit = async () => {
    if (!ticket) return;
    try {
      const techObj = technicians.find(tc => tc.id === selectedTech);
      const vendObj = vendors.find(v => v.id === selectedVendor);

      const updated = await api.assignTicket(ticket.id, {
        technicianId: selectedTech || undefined,
        technicianName: techObj?.fullName || undefined,
        vendorId: selectedVendor || undefined,
        vendorName: vendObj?.companyName || undefined,
      });

      setTicket(updated);
      success('Assigned', `Dispatched to ${techObj?.fullName || vendObj?.companyName || 'unassigned'}`);
    } catch (err: any) {
      error('Assignment Failed', err.message);
    }
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setComments(prev => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        author: 'You (Operations Dispatch)',
        text: newComment.trim(),
        time: new Date().toISOString(),
        isInternal: isInternalComment,
      },
    ]);
    setNewComment('');
    success('Comment Logged', isInternalComment ? 'Internal note added.' : 'Public message sent to tenant.');
  };

  const handleGenerateAiBrief = async () => {
    if (!ticket) return;
    setIsAiSummarizing(true);
    try {
      const res = await api.summarizeTicket({
        title: ticket.title,
        description: ticket.description,
        history: comments.map(c => `${c.author}: ${c.text}`).join(' | '),
      });
      setAiExecutiveBrief(res.summary);
      success('Executive Brief Generated', 'Summarized with Gemini AI');
    } catch (err: any) {
      error('AI Error', 'Could not generate executive summary');
    } finally {
      setIsAiSummarizing(false);
    }
  };

  if (loading || !ticket) {
    return (
      <div className="p-8 space-y-6 max-w-7xl mx-auto">
        <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/app/maintenance')}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#18263B] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
                {ticket.id}
              </span>
              <PriorityBadge priority={ticket.priority} />
              <StatusBadge status={ticket.status} />
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Logged {formatDate(ticket.createdAt)} by {ticket.createdByName || 'Tenant'}
            </p>
          </div>
        </div>

        <button
          onClick={handleGenerateAiBrief}
          disabled={isAiSummarizing}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-[#16A6A0] hover:bg-teal-100 dark:hover:bg-teal-900 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isAiSummarizing ? 'Analyzing with Gemini...' : 'Generate Executive Brief'}</span>
        </button>
      </div>

      {/* AI Executive Brief Banner */}
      {aiExecutiveBrief && (
        <div className="p-4 rounded-xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-slate-800 dark:text-slate-200 animate-in fade-in space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#16A6A0] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Gemini Executive Briefing
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Auto-generated</span>
          </div>
          <p className="leading-relaxed font-medium">{aiExecutiveBrief}</p>
        </div>
      )}

      {/* Main 3-Column Layout: Left (Info) | Center (Content & Thread) | Right (Action & SLA) */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Side: Request Information */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100 dark:border-slate-800">
              Request Metadata
            </h3>

            <div>
              <span className="text-slate-400 block text-[11px]">Property Asset</span>
              <Link
                to={`/app/properties/${ticket.propertyId}`}
                className="font-bold text-[#16A6A0] hover:underline flex items-center gap-1 mt-0.5"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>{ticket.propertyName}</span>
              </Link>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Location in Building</span>
              <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                <Home className="w-3.5 h-3.5 text-slate-400" />
                <span>{ticket.unitNumber || 'Common Area'}</span>
              </span>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Category</span>
              <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                {ticket.category}
              </span>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Target SLA Deadline</span>
              <span className="font-semibold text-amber-500 tabular-nums flex items-center gap-1 mt-0.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{ticket.slaDeadline ? formatDate(ticket.slaDeadline) : '4h High Priority SLA'}</span>
              </span>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Contact Tenant</span>
              <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>{ticket.tenantName || ticket.createdByName || 'Resident'}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Center: Main Description, Attachments & Comments Thread */}
        <div className="lg:col-span-6 space-y-6">
          {/* Ticket Description Card */}
          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {ticket.title}
            </h2>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#18263B] border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {ticket.description}
            </div>

            {/* Photos & Attachments */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Photo Attachments ({ticket.attachments?.length || 0})
                </h4>
                <label className="flex items-center gap-1 text-[11px] font-semibold text-[#16A6A0] hover:underline cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isUploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    disabled={isUploadingPhoto}
                    className="hidden"
                  />
                </label>
              </div>

              {ticket.attachments && ticket.attachments.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {ticket.attachments.map((img, i) => (
                    <div key={i} className="h-32 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                      <img src={img} alt="Attachment proof" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 italic">No inspection photos attached yet. Click &apos;Upload Photo&apos; to attach site evidence.</p>
              )}
            </div>
          </div>

          {/* Activity / Comments Thread */}
          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Communication & Audit History ({comments.length})
            </h3>

            <div className="space-y-3">
              {comments.map(c => (
                <div
                  key={c.id}
                  className={`p-3.5 rounded-xl border text-xs ${
                    c.isInternal
                      ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/60'
                      : 'bg-slate-50 dark:bg-[#18263B] border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      {c.author}
                      {c.isInternal && (
                        <span className="text-[10px] bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 px-1.5 py-0.2 rounded font-bold">
                          INTERNAL NOTE
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {formatDate(c.time)}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{c.text}</p>
                </div>
              ))}
            </div>

            {/* Post Comment Input */}
            <form onSubmit={handleAddComment} className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <textarea
                rows={2}
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Type response to tenant or private note for MEP engineers..."
                className="w-full p-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isInternalComment}
                    onChange={e => setIsInternalComment(e.target.checked)}
                    className="rounded text-[#16A6A0] focus:ring-[#16A6A0]"
                  />
                  <span>Mark as internal note (hidden from tenant)</span>
                </label>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Post Update</span>
                  <Send className="w-3 h-3" />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Side: Status, Priority & Assignment Actions */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100 dark:border-slate-800">
              Work Order Actions
            </h3>

            {/* Status Transition buttons */}
            <div>
              <label className="block text-slate-400 text-[11px] mb-1.5 font-medium">
                Change Lifecycle Status
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['Assigned', 'In Progress', 'On Hold', 'Resolved', 'Closed'] as TicketStatus[]).map(st => (
                  <button
                    key={st}
                    onClick={() => handleStatusChange(st)}
                    className={`py-1.5 px-2 rounded-lg font-semibold text-[11px] border transition-colors cursor-pointer text-center ${
                      status === st
                        ? 'bg-[#16A6A0] text-white border-[#16A6A0]'
                        : 'bg-slate-50 dark:bg-[#18263B] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#16A6A0]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Technician Assignment */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-slate-400 text-[11px] mb-1.5 font-medium">
                Assign Internal Technician
              </label>
              <select
                value={selectedTech}
                onChange={e => setSelectedTech(e.target.value)}
                className="w-full py-1.5 px-2 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white mb-2"
              >
                <option value="">Select Technician...</option>
                {technicians.map(tc => (
                  <option key={tc.id} value={tc.id}>
                    {tc.fullName} ({tc.availability})
                  </option>
                ))}
              </select>
            </div>

            {/* Vendor Contractor Assignment */}
            <div>
              <label className="block text-slate-400 text-[11px] mb-1.5 font-medium">
                Or Assign External Vendor
              </label>
              <select
                value={selectedVendor}
                onChange={e => setSelectedVendor(e.target.value)}
                className="w-full py-1.5 px-2 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white mb-3"
              >
                <option value="">Select Vendor...</option>
                {vendors.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.companyName} ({v.serviceCategories[0]})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAssignSubmit}
                className="w-full py-2 px-3 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg transition-colors cursor-pointer"
              >
                Confirm Assignment
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
