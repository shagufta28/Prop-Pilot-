import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Search,
  Wrench,
  Send,
  AlertTriangle,
  CheckCircle2,
  Brain,
  HelpCircle,
  TrendingUp,
  FileText,
  Building,
  UserCheck,
  ArrowRight,
} from 'lucide-react';
import { api } from '../services/api';
import { AIAnalysisResult, Property } from '../types';
import { useToast } from '../context/ToastContext';

export function AIAssistantPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [activeMode, setActiveMode] = useState<'triage' | 'search' | 'insights'>('triage');

  // Mode 1: Complaint Classification & Triage
  const [complaintText, setComplaintText] = useState(
    'Water is leaking under the kitchen sink and the floor is getting wet in Penthouse 4201.'
  );
  const [unitContext, setUnitContext] = useState('Penthouse 4201');
  const [propertyContext, setPropertyContext] = useState('Burj Crown Residence');
  const [isClassifying, setIsClassifying] = useState(false);
  const [triageResult, setTriageResult] = useState<AIAnalysisResult | null>(null);

  // Mode 2: Natural Language Facility Search
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [isSearching, setIsSearching] = useState(false);
  const [searchAnswer, setSearchAnswer] = useState<string | null>(null);

  // Mode 3: Monthly Facility Insights
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  const [monthlyInsights, setMonthlyInsights] = useState<string | null>(null);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setActiveMode('search');
      setSearchQuery(q);
      executeSearch(q);
    }
  }, [searchParams]);

  const executeSearch = async (q: string) => {
    if (!q.trim()) return;
    setIsSearching(true);
    setSearchAnswer(null);
    try {
      const res = await api.searchAssistant(q);
      setSearchAnswer(res.answer);
    } catch (e: any) {
      error('Search Failed', e.message);
    } finally {
      setIsSearching(false);
    }
  };

  const handleClassifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintText.trim()) return;
    setIsClassifying(true);
    setTriageResult(null);
    try {
      const res = await api.classifyMaintenance({
        complaint: complaintText,
        unitContext,
        propertyContext,
      });
      setTriageResult(res);
      success('AI Diagnostic Generated', `Identified ${res.category} incident with ${res.priority} priority`);
    } catch (err: any) {
      error('AI Error', err.message);
    } finally {
      setIsClassifying(false);
    }
  };

  const handleGenerateInsights = async () => {
    setIsGeneratingInsights(true);
    try {
      const res = await api.generateInsights();
      setMonthlyInsights(res.insights);
      success('Insights Generated', 'Digest produced by Gemini AI');
    } catch (e: any) {
      error('Error', e.message);
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  const handleConvertSuggestionToTicket = async () => {
    if (!triageResult) return;
    try {
      const created = await api.createTicket({
        title: triageResult.summary,
        description: complaintText,
        category: triageResult.category,
        priority: triageResult.priority,
        propertyId: 'prop-burj-crown',
        propertyName: propertyContext,
        unitNumber: unitContext,
        aiAnalysis: triageResult,
        status: 'New',
        createdBy: 'PropPilot AI Assistant',
      });
      success('Work Order Created', `Ticket ${created.id} logged.`);
      navigate(`/app/maintenance/${created.id}`);
    } catch (e: any) {
      error('Creation Failed', e.message);
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              AI Facility Intelligence Hub
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
              Powered by Google Gemini
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time incident classification, SLA priority recommendations, technician skill matching, and natural language facility search.
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-1 text-xs font-semibold">
          <button
            onClick={() => setActiveMode('triage')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeMode === 'triage'
                ? 'bg-[#16A6A0] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Complaint Triage</span>
          </button>
          <button
            onClick={() => setActiveMode('search')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeMode === 'search'
                ? 'bg-[#16A6A0] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Facility Q&A Search</span>
          </button>
          <button
            onClick={() => {
              setActiveMode('insights');
              if (!monthlyInsights) handleGenerateInsights();
            }}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeMode === 'insights'
                ? 'bg-[#16A6A0] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Monthly Insights</span>
          </button>
        </div>
      </div>

      {/* MODE 1: COMPLAINT CLASSIFICATION & TRIAGE */}
      {activeMode === 'triage' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Simulate Tenant Complaint / Incident Report
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Enter raw natural-language tenant messages. Gemini AI evaluates structural damage risk, recommends SLA priority, and isolates required technician credentials.
              </p>

              <form onSubmit={handleClassifySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tenant Description
                  </label>
                  <textarea
                    rows={4}
                    value={complaintText}
                    onChange={e => setComplaintText(e.target.value)}
                    placeholder="Describe the issue in plain text..."
                    required
                    className="w-full p-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Property
                    </label>
                    <input
                      type="text"
                      value={propertyContext}
                      onChange={e => setPropertyContext(e.target.value)}
                      className="w-full py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Unit
                    </label>
                    <input
                      type="text"
                      value={unitContext}
                      onChange={e => setUnitContext(e.target.value)}
                      className="w-full py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isClassifying}
                  className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isClassifying ? 'Analyzing with Gemini...' : 'Analyze & Categorize Incident'}</span>
                </button>
              </form>

              {/* Sample Preset Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-2">
                  Try Sample UAE Facilities Scenarios:
                </span>
                <div className="flex flex-col gap-1.5">
                  {[
                    'Water is leaking under the kitchen sink and the floor is getting wet in Penthouse 4201.',
                    'The chiller fan coil unit in the master bedroom has stopped cooling and is blowing hot air during midday peak.',
                    'Elevator #3 in Tower A is shaking abruptly when descending past the 34th floor.',
                    'Smart access card turnstile at the executive lobby is stuck and beeping red.',
                  ].map((preset, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setComplaintText(preset)}
                      className="text-left text-xs p-2 rounded-lg bg-slate-50 dark:bg-[#18263B] hover:bg-slate-100 dark:hover:bg-[#1E2D42] text-slate-700 dark:text-slate-300 transition-colors line-clamp-1 cursor-pointer"
                    >
                      &quot;{preset}&quot;
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* AI Result Card */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-[#16A6A0]" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Structured AI Output
                  </h3>
                </div>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded font-mono">
                  JSON Model
                </span>
              </div>

              {!triageResult ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  <Sparkles className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
                  <p className="font-semibold text-slate-600 dark:text-slate-400">
                    Awaiting Incident Input
                  </p>
                  <p className="text-[11px] mt-1 max-w-xs mx-auto text-slate-400">
                    Click &quot;Analyze & Categorize Incident&quot; to inspect structured Zod-validated response.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#18263B] border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Classified Category</span>
                      <span className="text-sm font-bold text-[#16A6A0]">{triageResult.category}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#18263B] border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Assessed Priority</span>
                      <span className={`text-sm font-bold ${triageResult.priority === 'Critical' ? 'text-rose-500' : 'text-amber-500'}`}>
                        {triageResult.priority}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1">Incident Summary</span>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white bg-slate-50 dark:bg-[#18263B] p-3 rounded-xl">
                      {triageResult.summary}
                    </p>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1">Reasoning & Risk Analysis</span>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {triageResult.reasoning}
                    </p>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1.5">Suggested Technician Skills</span>
                    <div className="flex flex-wrap gap-1.5">
                      {triageResult.suggestedSkills.map(sk => (
                        <span key={sk} className="px-2.5 py-1 text-xs font-medium rounded-lg bg-[#16A6A0]/10 text-[#16A6A0] border border-[#16A6A0]/20">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1.5">Immediate Protocol Recommendations</span>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {triageResult.recommendedActions.map((rec, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#16865C] shrink-0 mt-0.5" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Human confirmation required
                    </span>
                    <button
                      type="button"
                      onClick={handleConvertSuggestionToTicket}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <span>Create Work Order</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: NATURAL LANGUAGE SEARCH */}
      {activeMode === 'search' && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Query Portfolio Knowledge Base
            </h3>
            <p className="text-xs text-slate-500">
              Ask questions about Burj Crown, Marina Gate, active SLAs, tenant lease expiration dates, or vendor responsibilities in plain English.
            </p>

            <form
              onSubmit={e => {
                e.preventDefault();
                executeSearch(searchQuery);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="e.g. Which properties in Dubai have open critical tickets?"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching || !searchQuery.trim()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSearching ? 'Thinking...' : 'Search'}
              </button>
            </form>

            <div className="pt-2 flex flex-wrap gap-2 text-xs">
              <span className="text-slate-400 text-[11px] self-center">Suggested queries:</span>
              {[
                'What is the status of the chiller ticket at Burj Crown?',
                'List all residential properties and their unit counts',
                'Who is the assigned vendor for elevator emergencies?',
              ].map((sq, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setSearchQuery(sq);
                    executeSearch(sq);
                  }}
                  className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#18263B] text-slate-700 dark:text-slate-300 hover:bg-[#16A6A0]/10 hover:text-[#16A6A0] transition-colors cursor-pointer"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>

          {searchAnswer && (
            <div className="bg-white dark:bg-[#121D2F] border border-teal-200 dark:border-teal-800 rounded-2xl p-6 shadow-xs space-y-2 animate-in fade-in">
              <span className="text-xs font-bold text-[#16A6A0] flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="w-4 h-4" /> PropPilot Assistant Response
              </span>
              <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line pt-2">
                {searchAnswer}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: MONTHLY INSIGHTS */}
      {activeMode === 'insights' && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Monthly Facilities Optimization Digest
                </h3>
                <p className="text-xs text-slate-500">
                  Synthesized operations analysis across maintenance volumes, contractor spending, and energy cooling efficiency.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateInsights}
                disabled={isGeneratingInsights}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#16A6A0] text-white hover:bg-[#118A85] transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isGeneratingInsights ? 'Generating...' : 'Refresh Insights'}</span>
              </button>
            </div>

            {monthlyInsights ? (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#18263B] border border-slate-100 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line space-y-2 animate-in fade-in">
                {monthlyInsights}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-400">
                Generating monthly facility intelligence...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
