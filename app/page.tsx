'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  FiGrid, FiSearch, FiBarChart2, FiClipboard, FiCalendar, FiFileText,
  FiDollarSign, FiSend, FiZap, FiUsers, FiBriefcase, FiTrendingUp,
  FiChevronDown, FiCheck, FiX, FiPlus,
  FiExternalLink, FiClock, FiAlertCircle, FiLoader, FiMenu, FiAward,
  FiMessageSquare, FiStar, FiChevronUp, FiMail
} from 'react-icons/fi'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
// Card components available if needed
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
// Tabs and Progress available if needed
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'

// --- THEME VARS ---
const THEME_VARS: React.CSSProperties & Record<string, string> = {
  '--background': '0 0% 100%',
  '--foreground': '222 47% 11%',
  '--card': '0 0% 98%',
  '--card-foreground': '222 47% 11%',
  '--primary': '222 47% 11%',
  '--primary-foreground': '210 40% 98%',
  '--secondary': '210 40% 96%',
  '--secondary-foreground': '222 47% 11%',
  '--accent': '210 40% 92%',
  '--muted': '210 40% 94%',
  '--muted-foreground': '215 16% 47%',
  '--border': '214 32% 91%',
  '--input': '214 32% 85%',
  '--destructive': '0 84% 60%',
  '--radius': '0.875rem',
  '--chart-1': '12 76% 61%',
  '--chart-2': '173 58% 39%',
  '--chart-3': '197 37% 24%',
  '--chart-4': '43 74% 66%',
  '--chart-5': '27 87% 67%',
  '--sidebar-background': '210 40% 97%',
  '--sidebar-border': '214 32% 91%',
}

// --- AGENT IDS ---
const AGENT_IDS = {
  sourcing: '699ed0cd86db8df09a1d9ad3',
  matching: '699ed0cd51e5b19e356ee652',
  evaluation: '699ed1013021a6916fee52aa',
  scheduler: '699ed120b607fe5f33a8a0b0',
  analysis: '699ed1019285fa16429e5e17',
  negotiation: '699ed0ce86db8df09a1d9ad9',
  offer: '699ed121e3d7ae747747a88a',
}

const AGENTS_INFO = [
  { id: AGENT_IDS.sourcing, name: 'Candidate Sourcing', purpose: 'Searches job boards for matching candidates' },
  { id: AGENT_IDS.matching, name: 'Candidate Matching', purpose: 'Ranks candidates against job requirements' },
  { id: AGENT_IDS.evaluation, name: 'Candidate Evaluation', purpose: 'Generates screening questions and assessments' },
  { id: AGENT_IDS.scheduler, name: 'Interview Scheduler', purpose: 'Schedules interviews via Calendar and Gmail' },
  { id: AGENT_IDS.analysis, name: 'Interview Analysis', purpose: 'Analyzes interview transcripts for insights' },
  { id: AGENT_IDS.negotiation, name: 'Compensation Negotiation', purpose: 'Builds negotiation strategy and offers' },
  { id: AGENT_IDS.offer, name: 'Offer Letter', purpose: 'Drafts and sends offer letters via Gmail' },
]

type ScreenKey = 'dashboard' | 'sourcing' | 'matching' | 'evaluation' | 'scheduling' | 'analysis' | 'negotiation' | 'offers'

interface NavItem {
  key: ScreenKey
  label: string
  icon: React.ReactNode
}

// --- TYPES ---
interface Candidate {
  name: string
  current_title: string
  company: string
  years_of_experience: number
  key_skills: string[]
  experience_summary: string
  source_platform: string
  relevance_score: number
}

interface RankedCandidate {
  rank: number
  name: string
  match_score: number
  matching_skills: string[]
  missing_skills: string[]
  experience_alignment: string
  match_rationale: string
}

interface ScreeningQuestion {
  question_number: number
  question: string
  category: string
  expected_competency: string
}

interface EvaluationResult {
  candidate_name: string
  overall_score: number
  strengths: string[]
  gaps: string[]
  competency_scores: {
    technical_skills: number
    communication: number
    problem_solving: number
    leadership: number
    cultural_fit: number
  }
  recommendation: string
}

interface ScheduledInterview {
  candidate_name: string
  candidate_email: string
  interviewer_email: string
  date: string
  time: string
  duration_minutes: number
  calendar_event_link: string
  status: string
}

interface EmailSent {
  recipient: string
  subject: string
  status: string
}

interface AnalysisResult {
  candidate_name: string
  overall_score: number
  competency_scores: {
    technical_skills: number
    communication: number
    problem_solving: number
    leadership_potential: number
    cultural_fit: number
    domain_expertise: number
  }
  key_observations: { observation: string; evidence: string; sentiment: string }[]
  strengths: string[]
  concerns: string[]
  recommendation: string
  recommendation_justification: string
}

interface CounterOfferScenario {
  scenario: string
  base_salary: number
  total_compensation: number
  pros: string[]
  cons: string[]
}

interface NegotiationData {
  recommended_offer: {
    base_salary: number
    equity: string
    benefits: string[]
    total_compensation: number
    justification: string
  }
  talking_points: string[]
  counter_offer_scenarios: CounterOfferScenario[]
  final_package: {
    base_salary: number
    equity: string
    benefits_summary: string
    total_value: number
    acceptance_likelihood: string
  }
  negotiation_summary: string
}

interface OfferData {
  offer_letter: {
    candidate_name: string
    position_title: string
    department: string
    start_date: string
    letter_content: string
    compensation_summary: {
      base_salary: number
      equity: string
      benefits: string[]
      total_compensation: number
    }
    acceptance_deadline: string
  }
  email_status: {
    sent: boolean
    recipient_email: string
    sent_at: string
    message: string
  }
}

// --- HELPERS ---
function parseAgentData(result: any): any {
  let data = result?.response?.result
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { /* keep as string */ }
  }
  return data
}

function formatCurrency(val: number | undefined | null): string {
  if (val == null || isNaN(val)) return '$0'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val)
}

function scoreColor(score: number): string {
  if (score >= 80) return 'bg-emerald-100 text-emerald-700 border-emerald-200'
  if (score >= 60) return 'bg-amber-100 text-amber-700 border-amber-200'
  if (score >= 40) return 'bg-orange-100 text-orange-700 border-orange-200'
  return 'bg-red-100 text-red-700 border-red-200'
}

function scoreBarColor(score: number): string {
  if (score >= 80) return 'bg-emerald-500'
  if (score >= 60) return 'bg-amber-500'
  if (score >= 40) return 'bg-orange-500'
  return 'bg-red-500'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

// --- SAMPLE DATA ---
const SAMPLE_CANDIDATES: Candidate[] = [
  { name: 'Sarah Chen', current_title: 'Senior Software Engineer', company: 'Google', years_of_experience: 8, key_skills: ['React', 'TypeScript', 'Node.js', 'AWS', 'System Design'], experience_summary: 'Led frontend architecture for Google Cloud Console, scaled to 10M+ users. Expert in performance optimization and design systems.', source_platform: 'LinkedIn', relevance_score: 92 },
  { name: 'Marcus Johnson', current_title: 'Staff Engineer', company: 'Stripe', years_of_experience: 10, key_skills: ['Python', 'Distributed Systems', 'Kubernetes', 'PostgreSQL'], experience_summary: 'Architected payment processing pipeline handling $50B+ annually. Strong background in reliability engineering.', source_platform: 'Indeed', relevance_score: 87 },
  { name: 'Priya Patel', current_title: 'Tech Lead', company: 'Meta', years_of_experience: 6, key_skills: ['React', 'GraphQL', 'TypeScript', 'Testing', 'CI/CD'], experience_summary: 'Led a team of 12 engineers building the new Messenger desktop app. Passionate about developer experience and code quality.', source_platform: 'LinkedIn', relevance_score: 85 },
  { name: 'David Kim', current_title: 'Backend Engineer', company: 'Airbnb', years_of_experience: 5, key_skills: ['Java', 'Microservices', 'Redis', 'Kafka'], experience_summary: 'Built real-time pricing engine processing 100K+ requests/second. Experience with high-availability systems.', source_platform: 'GitHub', relevance_score: 78 },
]

const SAMPLE_RANKED: RankedCandidate[] = [
  { rank: 1, name: 'Sarah Chen', match_score: 94, matching_skills: ['React', 'TypeScript', 'Node.js', 'AWS'], missing_skills: ['GraphQL'], experience_alignment: 'Excellent - 8 years directly relevant experience', match_rationale: 'Strong frontend architecture background with proven scale. Minor gap in GraphQL but extensive React ecosystem knowledge compensates.' },
  { rank: 2, name: 'Priya Patel', match_score: 88, matching_skills: ['React', 'TypeScript', 'Testing', 'CI/CD'], missing_skills: ['AWS', 'System Design'], experience_alignment: 'Good - 6 years with strong leadership', match_rationale: 'Excellent team leadership skills and modern frontend stack. Would benefit from more infrastructure experience.' },
  { rank: 3, name: 'Marcus Johnson', match_score: 75, matching_skills: ['Distributed Systems', 'Kubernetes'], missing_skills: ['React', 'TypeScript', 'Frontend'], experience_alignment: 'Partial - backend-heavy background', match_rationale: 'Strong engineering fundamentals but primarily backend-focused. Would need ramp-up time on frontend technologies.' },
]

const SAMPLE_EVALUATIONS: EvaluationResult[] = [
  { candidate_name: 'Sarah Chen', overall_score: 91, strengths: ['Exceptional system design skills', 'Proven leadership at scale', 'Deep React expertise'], gaps: ['Limited GraphQL experience', 'No startup experience'], competency_scores: { technical_skills: 95, communication: 88, problem_solving: 92, leadership: 85, cultural_fit: 90 }, recommendation: 'Strongly Recommend' },
  { candidate_name: 'Priya Patel', overall_score: 85, strengths: ['Strong team leadership', 'Modern tooling expertise', 'Quality-focused'], gaps: ['Less infrastructure experience', 'Shorter tenure'], competency_scores: { technical_skills: 82, communication: 92, problem_solving: 85, leadership: 90, cultural_fit: 88 }, recommendation: 'Recommend' },
]

const SAMPLE_ANALYSIS: AnalysisResult = {
  candidate_name: 'Sarah Chen',
  overall_score: 89,
  competency_scores: { technical_skills: 92, communication: 85, problem_solving: 90, leadership_potential: 88, cultural_fit: 87, domain_expertise: 91 },
  key_observations: [
    { observation: 'Demonstrated deep understanding of performance optimization', evidence: 'Described reducing bundle size by 60% using code splitting and lazy loading', sentiment: 'positive' },
    { observation: 'Shows collaborative leadership style', evidence: 'Mentioned mentoring 4 junior engineers and running weekly design reviews', sentiment: 'positive' },
    { observation: 'Limited experience with real-time systems', evidence: 'Acknowledged unfamiliarity with WebSocket-heavy architectures', sentiment: 'neutral' },
  ],
  strengths: ['Strong technical depth in frontend architecture', 'Excellent problem-solving approach', 'Clear communication style'],
  concerns: ['May need onboarding for real-time features', 'Salary expectations may be above budget'],
  recommendation: 'Strongly Recommend',
  recommendation_justification: 'Sarah demonstrated exceptional technical skills and leadership potential. Her experience at Google scale is directly transferable. Minor gaps in real-time systems can be addressed through onboarding.',
}

// --- ERROR BOUNDARY ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- NAV ITEMS ---
const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: <FiGrid size={18} /> },
  { key: 'sourcing', label: 'Sourcing', icon: <FiSearch size={18} /> },
  { key: 'matching', label: 'Matching', icon: <FiBarChart2 size={18} /> },
  { key: 'evaluation', label: 'Evaluation', icon: <FiClipboard size={18} /> },
  { key: 'scheduling', label: 'Scheduling', icon: <FiCalendar size={18} /> },
  { key: 'analysis', label: 'Analysis', icon: <FiFileText size={18} /> },
  { key: 'negotiation', label: 'Negotiation', icon: <FiDollarSign size={18} /> },
  { key: 'offers', label: 'Offers', icon: <FiSend size={18} /> },
]

// --- INLINE COMPONENTS ---

function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[0.875rem] border border-white/30 bg-white/75 backdrop-blur-xl shadow-sm ${className}`}>
      {children}
    </div>
  )
}

function ScoreBadge({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : size === 'lg' ? 'text-base px-4 py-1.5 font-bold' : 'text-sm px-3 py-1 font-semibold'
  return (
    <span className={`inline-flex items-center rounded-full border ${scoreColor(score)} ${sizeClass}`}>
      {score}%
    </span>
  )
}

function CompetencyBar({ label, score }: { label: string; score: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{score}/100</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${scoreBarColor(score)}`} style={{ width: `${Math.min(score, 100)}%` }} />
      </div>
    </div>
  )
}

function LoadingSkeleton({ message }: { message: string }) {
  return (
    <div className="space-y-4 p-6">
      <div className="flex items-center gap-3 text-muted-foreground">
        <FiLoader className="animate-spin" size={20} />
        <span className="text-sm font-medium">{message}</span>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-20 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    </div>
  )
}

function EmptyState({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 p-4 rounded-full bg-muted text-muted-foreground">{icon}</div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm max-w-sm">{description}</p>
    </div>
  )
}

function StatusMessage({ type, message }: { type: 'success' | 'error' | 'info'; message: string }) {
  const colors = {
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    error: 'bg-red-50 text-red-700 border-red-200',
    info: 'bg-blue-50 text-blue-700 border-blue-200',
  }
  const icons = {
    success: <FiCheck size={16} />,
    error: <FiAlertCircle size={16} />,
    info: <FiAlertCircle size={16} />,
  }
  return (
    <div className={`flex items-center gap-2 p-3 rounded-xl border text-sm ${colors[type]}`}>
      {icons[type]}
      <span>{message}</span>
    </div>
  )
}

function ConfirmModal({ open, title, message, onConfirm, onCancel }: { open: boolean; title: string; message: string; onConfirm: () => void; onCancel: () => void }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4 border border-border">
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button onClick={onConfirm}>Confirm</Button>
        </div>
      </div>
    </div>
  )
}

// --- SCREEN: DASHBOARD ---
function DashboardScreen({
  sourcedCandidates, rankedCandidates, evaluationResults, scheduledInterviews, analysisResults, negotiationResult, offerResult, sampleMode
}: {
  sourcedCandidates: Candidate[]; rankedCandidates: RankedCandidate[]; evaluationResults: any; scheduledInterviews: ScheduledInterview[]; analysisResults: AnalysisResult[]; negotiationResult: NegotiationData | null; offerResult: OfferData | null; sampleMode: boolean
}) {
  const sourced = sampleMode ? SAMPLE_CANDIDATES.length : sourcedCandidates.length
  const ranked = sampleMode ? SAMPLE_RANKED.length : rankedCandidates.length
  const evals = sampleMode ? SAMPLE_EVALUATIONS.length : (Array.isArray(evaluationResults?.evaluations) ? evaluationResults.evaluations.length : 0)
  const interviews = sampleMode ? 2 : scheduledInterviews.length
  const analyses = sampleMode ? 1 : analysisResults.length
  const hasOffer = sampleMode ? true : !!offerResult

  const metrics = [
    { label: 'Total Candidates', value: sourced, icon: <FiUsers size={22} />, color: 'from-blue-500 to-indigo-600' },
    { label: 'Active Roles', value: sampleMode ? 3 : (sourced > 0 ? 1 : 0), icon: <FiBriefcase size={22} />, color: 'from-violet-500 to-purple-600' },
    { label: 'Interviews', value: interviews, icon: <FiCalendar size={22} />, color: 'from-teal-500 to-emerald-600' },
    { label: 'Offers Pending', value: hasOffer ? 1 : 0, icon: <FiFileText size={22} />, color: 'from-amber-500 to-orange-600' },
  ]

  const stages = [
    { name: 'Sourced', count: sourced, total: Math.max(sourced, 10), color: 'bg-blue-500' },
    { name: 'Ranked', count: ranked, total: Math.max(sourced, 10), color: 'bg-violet-500' },
    { name: 'Evaluated', count: evals, total: Math.max(ranked, 5), color: 'bg-teal-500' },
    { name: 'Interviewed', count: interviews, total: Math.max(evals, 3), color: 'bg-amber-500' },
    { name: 'Analyzed', count: analyses, total: Math.max(interviews, 2), color: 'bg-indigo-500' },
    { name: 'Offered', count: hasOffer ? 1 : 0, total: Math.max(analyses, 1), color: 'bg-emerald-500' },
  ]

  const activities = sampleMode ? [
    { action: 'Sourced 4 candidates', detail: 'Senior Software Engineer role', time: '2 hours ago', icon: <FiSearch size={14} /> },
    { action: 'Ranked candidates', detail: 'Sarah Chen ranked #1 (94%)', time: '1 hour ago', icon: <FiBarChart2 size={14} /> },
    { action: 'Evaluation completed', detail: '2 candidates assessed', time: '45 min ago', icon: <FiClipboard size={14} /> },
    { action: 'Interview scheduled', detail: 'Sarah Chen - Tomorrow 2:00 PM', time: '30 min ago', icon: <FiCalendar size={14} /> },
    { action: 'Interview analyzed', detail: 'Score: 89/100 - Strongly Recommend', time: '15 min ago', icon: <FiFileText size={14} /> },
  ] : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Recruitment pipeline overview</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m, i) => (
          <GlassCard key={i} className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-muted-foreground text-sm font-medium">{m.label}</span>
              <div className={`p-2 rounded-xl bg-gradient-to-br ${m.color} text-white`}>{m.icon}</div>
            </div>
            <div className="text-3xl font-bold">{m.value}</div>
          </GlassCard>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <GlassCard className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><FiTrendingUp size={18} /> Pipeline Progress</h3>
            <div className="space-y-4">
              {stages.map((s, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{s.name}</span>
                    <span className="text-muted-foreground">{s.count}</span>
                  </div>
                  <div className="h-3 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-700 ${s.color}`} style={{ width: `${s.total > 0 ? (s.count / s.total) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        <GlassCard className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><FiClock size={18} /> Recent Activity</h3>
          {activities.length === 0 ? (
            <p className="text-muted-foreground text-sm py-8 text-center">No activity yet. Start by sourcing candidates.</p>
          ) : (
            <div className="space-y-4">
              {activities.map((a, i) => (
                <div key={i} className="flex gap-3">
                  <div className="mt-0.5 p-1.5 rounded-lg bg-muted text-muted-foreground">{a.icon}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{a.action}</p>
                    <p className="text-xs text-muted-foreground">{a.detail}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{a.time}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}

// --- SCREEN: SOURCING ---
function SourcingScreen({
  jobDescription, setJobDescription, sourcedCandidates, setSourcedCandidates, selectedForMatching, setSelectedForMatching, setActiveAgent, sampleMode
}: {
  jobDescription: any; setJobDescription: (v: any) => void; sourcedCandidates: Candidate[]; setSourcedCandidates: (v: Candidate[]) => void; selectedForMatching: string[]; setSelectedForMatching: (v: string[]) => void; setActiveAgent: (v: string | null) => void; sampleMode: boolean
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [skillInput, setSkillInput] = useState('')
  const [searchSummary, setSearchSummary] = useState('')

  const candidates = sampleMode ? SAMPLE_CANDIDATES : sourcedCandidates

  const addSkill = () => {
    const s = skillInput.trim()
    if (s && !jobDescription.skills.includes(s)) {
      setJobDescription((prev: any) => ({ ...prev, skills: [...prev.skills, s] }))
      setSkillInput('')
    }
  }

  const removeSkill = (skill: string) => {
    setJobDescription((prev: any) => ({ ...prev, skills: prev.skills.filter((sk: string) => sk !== skill) }))
  }

  const handleSource = async () => {
    if (!jobDescription.title && !jobDescription.description) {
      setError('Please provide at least a job title or description.')
      return
    }
    setLoading(true)
    setError(null)
    setSuccess(null)
    setActiveAgent(AGENT_IDS.sourcing)

    const message = `Find candidates for the following role:\n\nJob Title: ${jobDescription.title}\nDepartment: ${jobDescription.department}\nLocation: ${jobDescription.location}\n\nJob Description:\n${jobDescription.description}\n\nKey Skills Required: ${jobDescription.skills.join(', ')}`

    try {
      const result = await callAIAgent(message, AGENT_IDS.sourcing)
      if (result.success) {
        const data = parseAgentData(result)
        if (data) {
          const cands = Array.isArray(data?.candidates) ? data.candidates : []
          setSourcedCandidates(cands)
          setSearchSummary(data?.search_summary ?? '')
          setSuccess(`Found ${data?.total_found ?? cands.length} candidates successfully.`)
        }
      } else {
        setError(result.error ?? 'Failed to source candidates.')
      }
    } catch (e: any) {
      setError(e?.message ?? 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }

  const toggleCandidate = (name: string) => {
    setSelectedForMatching(
      selectedForMatching.includes(name)
        ? selectedForMatching.filter(n => n !== name)
        : [...selectedForMatching, name]
    )
  }

  const selectAll = () => {
    setSelectedForMatching(candidates.map(c => c.name))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Candidate Sourcing</h1>
        <p className="text-muted-foreground text-sm mt-1">Define the role and find matching candidates</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <GlassCard className="p-6 space-y-4">
            <h3 className="font-semibold flex items-center gap-2"><FiBriefcase size={16} /> Job Description</h3>
            <div className="space-y-3">
              <div>
                <Label htmlFor="jd-title">Job Title</Label>
                <Input id="jd-title" placeholder="e.g. Senior Software Engineer" value={jobDescription.title} onChange={e => setJobDescription((prev: any) => ({ ...prev, title: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="jd-dept">Department</Label>
                  <Input id="jd-dept" placeholder="e.g. Engineering" value={jobDescription.department} onChange={e => setJobDescription((prev: any) => ({ ...prev, department: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="jd-loc">Location</Label>
                  <Input id="jd-loc" placeholder="e.g. Remote" value={jobDescription.location} onChange={e => setJobDescription((prev: any) => ({ ...prev, location: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label htmlFor="jd-desc">Full Description</Label>
                <Textarea id="jd-desc" placeholder="Paste the full job description here..." rows={6} value={jobDescription.description} onChange={e => setJobDescription((prev: any) => ({ ...prev, description: e.target.value }))} />
              </div>
              <div>
                <Label>Key Skills</Label>
                <div className="flex gap-2">
                  <Input placeholder="Add a skill..." value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }} />
                  <Button variant="outline" size="sm" onClick={addSkill}><FiPlus size={16} /></Button>
                </div>
                {jobDescription.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {jobDescription.skills.map((skill: string, i: number) => (
                      <Badge key={i} variant="secondary" className="flex items-center gap-1 pr-1">
                        {skill}
                        <button onClick={() => removeSkill(skill)} className="ml-0.5 hover:text-destructive"><FiX size={12} /></button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <Button onClick={handleSource} disabled={loading} className="w-full">
              {loading ? <><FiLoader className="animate-spin mr-2" size={16} /> Sourcing candidates...</> : <><FiSearch className="mr-2" size={16} /> Source Candidates</>}
            </Button>
          </GlassCard>
          {error && <StatusMessage type="error" message={error} />}
          {success && <StatusMessage type="success" message={success} />}
          {searchSummary && !sampleMode && (
            <GlassCard className="p-4">
              <h4 className="text-sm font-semibold mb-2">Search Summary</h4>
              {renderMarkdown(searchSummary)}
            </GlassCard>
          )}
        </div>

        <div className="lg:col-span-3">
          {loading ? (
            <LoadingSkeleton message="Sourcing candidates from job boards..." />
          ) : candidates.length === 0 ? (
            <EmptyState icon={<FiSearch size={28} />} title="No candidates sourced yet" description="Enter a job description and click Source Candidates to find matching profiles from job boards." />
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{candidates.length} candidates found</span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={selectAll}>Select All</Button>
                  <Badge variant="outline">{selectedForMatching.length} selected</Badge>
                </div>
              </div>
              <ScrollArea className="h-[600px] pr-2">
                <div className="space-y-3">
                  {candidates.map((c, i) => (
                    <GlassCard key={i} className="p-4">
                      <div className="flex items-start gap-3">
                        <Checkbox checked={selectedForMatching.includes(c.name)} onCheckedChange={() => toggleCandidate(c.name)} className="mt-1" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-semibold">{c.name}</h4>
                            <ScoreBadge score={c.relevance_score} size="sm" />
                          </div>
                          <p className="text-sm text-muted-foreground">{c.current_title} at {c.company}</p>
                          <p className="text-xs text-muted-foreground mb-2">{c.years_of_experience} years experience</p>
                          <p className="text-sm mb-2">{c.experience_summary}</p>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {Array.isArray(c.key_skills) && c.key_skills.map((s, j) => (
                              <Badge key={j} variant="secondary" className="text-xs">{s}</Badge>
                            ))}
                          </div>
                          <Badge variant="outline" className="text-xs">{c.source_platform}</Badge>
                        </div>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// --- SCREEN: MATCHING ---
function MatchingScreen({
  jobDescription, sourcedCandidates, rankedCandidates, setRankedCandidates, selectedForMatching, selectedForEvaluation, setSelectedForEvaluation, setActiveAgent, sampleMode
}: {
  jobDescription: any; sourcedCandidates: Candidate[]; rankedCandidates: RankedCandidate[]; setRankedCandidates: (v: RankedCandidate[]) => void; selectedForMatching: string[]; selectedForEvaluation: string[]; setSelectedForEvaluation: (v: string[]) => void; setActiveAgent: (v: string | null) => void; sampleMode: boolean
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analysisSummary, setAnalysisSummary] = useState('')
  const [topRec, setTopRec] = useState('')
  const [expandedRow, setExpandedRow] = useState<number | null>(null)

  const ranked = sampleMode ? SAMPLE_RANKED : rankedCandidates

  const handleMatch = async () => {
    const selectedCands = sourcedCandidates.filter(c => selectedForMatching.includes(c.name))
    if (selectedCands.length === 0 && !sampleMode) {
      setError('Please source and select candidates first.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgent(AGENT_IDS.matching)

    const candidateProfiles = selectedCands.map(c => `Name: ${c.name}, Title: ${c.current_title}, Company: ${c.company}, Experience: ${c.years_of_experience} years, Skills: ${Array.isArray(c.key_skills) ? c.key_skills.join(', ') : ''}, Summary: ${c.experience_summary}`).join('\n\n')

    const message = `Match and rank the following candidates against this job:\n\nJob Title: ${jobDescription.title}\nDescription: ${jobDescription.description}\nRequired Skills: ${jobDescription.skills.join(', ')}\n\nCandidates:\n${candidateProfiles}`

    try {
      const result = await callAIAgent(message, AGENT_IDS.matching)
      if (result.success) {
        const data = parseAgentData(result)
        if (data) {
          setRankedCandidates(Array.isArray(data?.ranked_candidates) ? data.ranked_candidates : [])
          setAnalysisSummary(data?.analysis_summary ?? '')
          setTopRec(data?.top_recommendation ?? '')
        }
      } else {
        setError(result.error ?? 'Failed to rank candidates.')
      }
    } catch (e: any) {
      setError(e?.message ?? 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }

  const toggleEval = (name: string) => {
    setSelectedForEvaluation(
      selectedForEvaluation.includes(name) ? selectedForEvaluation.filter(n => n !== name) : [...selectedForEvaluation, name]
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Candidate Matching</h1>
          <p className="text-muted-foreground text-sm mt-1">AI-powered ranking against job requirements</p>
        </div>
        <Button onClick={handleMatch} disabled={loading}>
          {loading ? <><FiLoader className="animate-spin mr-2" size={16} /> Matching...</> : <><FiBarChart2 className="mr-2" size={16} /> Match & Rank</>}
        </Button>
      </div>

      {error && <StatusMessage type="error" message={error} />}

      {loading ? (
        <LoadingSkeleton message="Analyzing candidate profiles against job requirements..." />
      ) : ranked.length === 0 ? (
        <EmptyState icon={<FiBarChart2 size={28} />} title="No rankings yet" description="Source candidates first, then click Match & Rank to see AI-powered rankings." />
      ) : (
        <div className="space-y-4">
          {topRec && (
            <GlassCard className="p-4 border-l-4 border-l-emerald-500">
              <div className="flex items-center gap-2 mb-1">
                <FiAward className="text-emerald-600" size={16} />
                <span className="font-semibold text-sm">Top Recommendation</span>
              </div>
              <p className="text-sm">{topRec}</p>
            </GlassCard>
          )}

          {analysisSummary && (
            <GlassCard className="p-4">
              <h4 className="text-sm font-semibold mb-2">Analysis Summary</h4>
              {renderMarkdown(analysisSummary)}
            </GlassCard>
          )}

          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{ranked.length} candidates ranked</span>
            <Badge variant="outline">{selectedForEvaluation.length} selected for evaluation</Badge>
          </div>

          <div className="space-y-2">
            {ranked.map((c, i) => (
              <GlassCard key={i} className="overflow-hidden">
                <div className="p-4 flex items-center gap-4 cursor-pointer" onClick={() => setExpandedRow(expandedRow === i ? null : i)}>
                  <Checkbox checked={selectedForEvaluation.includes(c.name)} onCheckedChange={(e) => { e; toggleEval(c.name) }} onClick={(e) => e.stopPropagation()} />
                  <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">#{c.rank ?? i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold">{c.name}</h4>
                    <p className="text-sm text-muted-foreground">{c.experience_alignment}</p>
                  </div>
                  <ScoreBadge score={c.match_score} />
                  <div className="flex flex-wrap gap-1 max-w-[200px]">
                    {Array.isArray(c.matching_skills) && c.matching_skills.slice(0, 3).map((s, j) => (
                      <Badge key={j} variant="secondary" className="text-xs">{s}</Badge>
                    ))}
                  </div>
                  {expandedRow === i ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
                </div>
                {expandedRow === i && (
                  <div className="px-4 pb-4 pt-0 border-t border-border">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                      <div>
                        <h5 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Matching Skills</h5>
                        <div className="flex flex-wrap gap-1.5">
                          {Array.isArray(c.matching_skills) && c.matching_skills.map((s, j) => (
                            <Badge key={j} className="bg-emerald-100 text-emerald-700 text-xs">{s}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h5 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Missing Skills</h5>
                        <div className="flex flex-wrap gap-1.5">
                          {Array.isArray(c.missing_skills) && c.missing_skills.map((s, j) => (
                            <Badge key={j} className="bg-red-100 text-red-700 text-xs">{s}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3">
                      <h5 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Match Rationale</h5>
                      <p className="text-sm">{c.match_rationale}</p>
                    </div>
                  </div>
                )}
              </GlassCard>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// --- SCREEN: EVALUATION ---
function EvaluationScreen({
  jobDescription, sourcedCandidates, selectedForEvaluation, evaluationResults, setEvaluationResults, setActiveAgent, sampleMode
}: {
  jobDescription: any; sourcedCandidates: Candidate[]; selectedForEvaluation: string[]; evaluationResults: any; setEvaluationResults: (v: any) => void; setActiveAgent: (v: string | null) => void; sampleMode: boolean
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedEval, setSelectedEval] = useState(0)

  const evals: EvaluationResult[] = sampleMode ? SAMPLE_EVALUATIONS : (Array.isArray(evaluationResults?.evaluations) ? evaluationResults.evaluations : [])
  const questions: ScreeningQuestion[] = sampleMode
    ? [
        { question_number: 1, question: 'Describe a time you architected a system to handle 10x traffic growth.', category: 'Technical', expected_competency: 'System Design' },
        { question_number: 2, question: 'How do you approach code review feedback from junior engineers?', category: 'Leadership', expected_competency: 'Communication' },
        { question_number: 3, question: 'Walk me through your debugging process for a production incident.', category: 'Problem Solving', expected_competency: 'Problem Solving' },
      ]
    : (Array.isArray(evaluationResults?.screening_questions) ? evaluationResults.screening_questions : [])
  const summary = sampleMode ? 'Both candidates show strong potential. Sarah Chen leads with superior technical depth, while Priya Patel excels in leadership and communication.' : (evaluationResults?.summary ?? '')

  const handleEvaluate = async () => {
    const selectedCands = sourcedCandidates.filter(c => selectedForEvaluation.includes(c.name))
    if (selectedCands.length === 0 && !sampleMode) {
      setError('Please select candidates from the matching screen first.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgent(AGENT_IDS.evaluation)

    const candidateProfiles = selectedCands.map(c => `Name: ${c.name}, Title: ${c.current_title}, Skills: ${Array.isArray(c.key_skills) ? c.key_skills.join(', ') : ''}, Summary: ${c.experience_summary}`).join('\n\n')

    const message = `Evaluate the following candidates for this role:\n\nJob Title: ${jobDescription.title}\nDescription: ${jobDescription.description}\nRequired Skills: ${jobDescription.skills.join(', ')}\n\nCandidates:\n${candidateProfiles}\n\nPlease generate screening questions and provide evaluations for each candidate.`

    try {
      const result = await callAIAgent(message, AGENT_IDS.evaluation)
      if (result.success) {
        const data = parseAgentData(result)
        if (data) {
          setEvaluationResults(data)
        }
      } else {
        setError(result.error ?? 'Failed to evaluate candidates.')
      }
    } catch (e: any) {
      setError(e?.message ?? 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }

  const currentEval = evals[selectedEval] ?? null

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Candidate Evaluation</h1>
          <p className="text-muted-foreground text-sm mt-1">Screening questions and competency assessments</p>
        </div>
        <Button onClick={handleEvaluate} disabled={loading}>
          {loading ? <><FiLoader className="animate-spin mr-2" size={16} /> Evaluating...</> : <><FiClipboard className="mr-2" size={16} /> Screen Candidates</>}
        </Button>
      </div>

      {error && <StatusMessage type="error" message={error} />}

      {loading ? (
        <LoadingSkeleton message="Generating screening questions and evaluating candidates..." />
      ) : evals.length === 0 && questions.length === 0 ? (
        <EmptyState icon={<FiClipboard size={28} />} title="No evaluations yet" description="Select candidates from the matching screen and click Screen Candidates." />
      ) : (
        <div className="space-y-6">
          {questions.length > 0 && (
            <GlassCard className="p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><FiMessageSquare size={16} /> Screening Questions</h3>
              <div className="space-y-3">
                {questions.map((q, i) => (
                  <div key={i} className="flex gap-3 p-3 rounded-xl bg-muted/50">
                    <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">{q.question_number ?? i + 1}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{q.question}</p>
                      <div className="flex gap-2 mt-1.5">
                        <Badge variant="outline" className="text-xs">{q.category}</Badge>
                        <Badge variant="secondary" className="text-xs">{q.expected_competency}</Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {summary && (
            <GlassCard className="p-4">
              <h4 className="text-sm font-semibold mb-2">Evaluation Summary</h4>
              {renderMarkdown(summary)}
            </GlassCard>
          )}

          {evals.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-muted-foreground uppercase">Candidates</h4>
                {evals.map((ev, i) => (
                  <button key={i} onClick={() => setSelectedEval(i)} className={`w-full text-left p-3 rounded-xl border transition-all ${selectedEval === i ? 'bg-primary text-primary-foreground border-primary' : 'bg-white/50 border-border hover:bg-accent'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{ev.candidate_name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${selectedEval === i ? 'bg-white/20' : scoreColor(ev.overall_score)}`}>{ev.overall_score}</span>
                    </div>
                    <p className={`text-xs mt-0.5 ${selectedEval === i ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{ev.recommendation}</p>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-3">
                {currentEval && (
                  <GlassCard className="p-6 space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">{currentEval.candidate_name}</h3>
                      <div className="flex items-center gap-3">
                        <ScoreBadge score={currentEval.overall_score} size="lg" />
                        <Badge className={`${currentEval.recommendation?.toLowerCase().includes('strong') ? 'bg-emerald-100 text-emerald-700' : currentEval.recommendation?.toLowerCase().includes('not') ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{currentEval.recommendation}</Badge>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold mb-3">Competency Scores</h4>
                      <div className="space-y-3">
                        <CompetencyBar label="Technical Skills" score={currentEval.competency_scores?.technical_skills ?? 0} />
                        <CompetencyBar label="Communication" score={currentEval.competency_scores?.communication ?? 0} />
                        <CompetencyBar label="Problem Solving" score={currentEval.competency_scores?.problem_solving ?? 0} />
                        <CompetencyBar label="Leadership" score={currentEval.competency_scores?.leadership ?? 0} />
                        <CompetencyBar label="Cultural Fit" score={currentEval.competency_scores?.cultural_fit ?? 0} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><FiCheck className="text-emerald-600" size={14} /> Strengths</h4>
                        <ul className="space-y-1.5">
                          {Array.isArray(currentEval.strengths) && currentEval.strengths.map((s, i) => (
                            <li key={i} className="text-sm flex items-start gap-2"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />{s}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><FiAlertCircle className="text-amber-600" size={14} /> Gaps</h4>
                        <ul className="space-y-1.5">
                          {Array.isArray(currentEval.gaps) && currentEval.gaps.map((g, i) => (
                            <li key={i} className="text-sm flex items-start gap-2"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />{g}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </GlassCard>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// --- SCREEN: SCHEDULING ---
function SchedulingScreen({
  sourcedCandidates, evaluationResults, scheduledInterviews, setScheduledInterviews, setActiveAgent, sampleMode
}: {
  sourcedCandidates: Candidate[]; evaluationResults: any; scheduledInterviews: ScheduledInterview[]; setScheduledInterviews: (v: ScheduledInterview[]) => void; setActiveAgent: (v: string | null) => void; sampleMode: boolean
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [emailsSent, setEmailsSent] = useState<EmailSent[]>([])
  const [schedulingSummary, setSchedulingSummary] = useState('')

  const [formData, setFormData] = useState({
    candidateName: '',
    candidateEmail: '',
    interviewerEmails: '',
    dateStart: '',
    dateEnd: '',
    duration: '60',
  })

  const interviews = sampleMode
    ? [
        { candidate_name: 'Sarah Chen', candidate_email: 'sarah.chen@email.com', interviewer_email: 'hiring.manager@company.com', date: '2025-01-20', time: '2:00 PM', duration_minutes: 60, calendar_event_link: 'https://calendar.google.com/event/abc123', status: 'Scheduled' },
        { candidate_name: 'Priya Patel', candidate_email: 'priya.patel@email.com', interviewer_email: 'tech.lead@company.com', date: '2025-01-21', time: '10:00 AM', duration_minutes: 45, calendar_event_link: 'https://calendar.google.com/event/def456', status: 'Scheduled' },
      ]
    : scheduledInterviews

  const handleSchedule = async () => {
    if (!formData.candidateName || !formData.candidateEmail || !formData.interviewerEmails) {
      setError('Please fill in candidate name, email, and interviewer emails.')
      return
    }
    setLoading(true)
    setError(null)
    setSuccess(null)
    setActiveAgent(AGENT_IDS.scheduler)

    const message = `Schedule an interview with the following details:\n\nCandidate Name: ${formData.candidateName}\nCandidate Email: ${formData.candidateEmail}\nInterviewer Email(s): ${formData.interviewerEmails}\nPreferred Date Range: ${formData.dateStart} to ${formData.dateEnd}\nMeeting Duration: ${formData.duration} minutes\nRole: ${sampleMode ? 'Senior Software Engineer' : 'Open Position'}\n\nPlease create calendar events and send email invitations to all participants.`

    try {
      const result = await callAIAgent(message, AGENT_IDS.scheduler)
      if (result.success) {
        const data = parseAgentData(result)
        if (data) {
          const newInterviews = Array.isArray(data?.scheduled_interviews) ? data.scheduled_interviews : []
          setScheduledInterviews([...scheduledInterviews, ...newInterviews])
          setEmailsSent(Array.isArray(data?.emails_sent) ? data.emails_sent : [])
          setSchedulingSummary(data?.scheduling_summary ?? '')
          setSuccess('Interview(s) scheduled successfully.')
        }
      } else {
        setError(result.error ?? 'Failed to schedule interviews.')
      }
    } catch (e: any) {
      setError(e?.message ?? 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Interview Scheduling</h1>
        <p className="text-muted-foreground text-sm mt-1">Schedule interviews and send invitations</p>
      </div>

      {error && <StatusMessage type="error" message={error} />}
      {success && <StatusMessage type="success" message={success} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="p-6 space-y-4">
          <h3 className="font-semibold flex items-center gap-2"><FiCalendar size={16} /> Schedule New Interview</h3>
          <div className="space-y-3">
            <div>
              <Label htmlFor="sched-name">Candidate Name</Label>
              <Input id="sched-name" placeholder="e.g. Sarah Chen" value={formData.candidateName} onChange={e => setFormData(prev => ({ ...prev, candidateName: e.target.value }))} />
            </div>
            <div>
              <Label htmlFor="sched-email">Candidate Email</Label>
              <Input id="sched-email" type="email" placeholder="candidate@email.com" value={formData.candidateEmail} onChange={e => setFormData(prev => ({ ...prev, candidateEmail: e.target.value }))} />
            </div>
            <div>
              <Label htmlFor="sched-interviewers">Interviewer Email(s)</Label>
              <Input id="sched-interviewers" placeholder="interviewer1@company.com, interviewer2@company.com" value={formData.interviewerEmails} onChange={e => setFormData(prev => ({ ...prev, interviewerEmails: e.target.value }))} />
              <p className="text-xs text-muted-foreground mt-1">Separate multiple emails with commas</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="sched-start">Start Date</Label>
                <Input id="sched-start" type="date" value={formData.dateStart} onChange={e => setFormData(prev => ({ ...prev, dateStart: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="sched-end">End Date</Label>
                <Input id="sched-end" type="date" value={formData.dateEnd} onChange={e => setFormData(prev => ({ ...prev, dateEnd: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label htmlFor="sched-dur">Duration (minutes)</Label>
              <Input id="sched-dur" type="number" value={formData.duration} onChange={e => setFormData(prev => ({ ...prev, duration: e.target.value }))} />
            </div>
          </div>
          <Button onClick={handleSchedule} disabled={loading} className="w-full">
            {loading ? <><FiLoader className="animate-spin mr-2" size={16} /> Scheduling...</> : <><FiCalendar className="mr-2" size={16} /> Schedule Interview</>}
          </Button>
        </GlassCard>

        <div className="space-y-4">
          {schedulingSummary && (
            <GlassCard className="p-4">
              <h4 className="text-sm font-semibold mb-2">Scheduling Summary</h4>
              {renderMarkdown(schedulingSummary)}
            </GlassCard>
          )}

          {interviews.length === 0 ? (
            <EmptyState icon={<FiCalendar size={28} />} title="No interviews scheduled" description="Fill in the form and click Schedule Interview to set up meetings." />
          ) : (
            <GlassCard className="p-6">
              <h3 className="font-semibold mb-4">Scheduled Interviews</h3>
              <div className="space-y-3">
                {interviews.map((iv, i) => (
                  <div key={i} className="p-3 rounded-xl bg-muted/50 border border-border">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-sm">{iv.candidate_name}</h4>
                      <Badge className="bg-emerald-100 text-emerald-700 text-xs">{iv.status}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><FiCalendar size={12} /> {iv.date}</span>
                      <span className="flex items-center gap-1"><FiClock size={12} /> {iv.time}</span>
                      <span className="flex items-center gap-1"><FiMail size={12} /> {iv.candidate_email}</span>
                      <span className="flex items-center gap-1"><FiUsers size={12} /> {iv.interviewer_email}</span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-muted-foreground">{iv.duration_minutes} min</span>
                      {iv.calendar_event_link && (
                        <a href={iv.calendar_event_link} target="_blank" rel="noopener noreferrer" className="text-xs flex items-center gap-1 text-blue-600 hover:underline">
                          <FiExternalLink size={12} /> Calendar Link
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {emailsSent.length > 0 && (
            <GlassCard className="p-4">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><FiMail size={14} /> Emails Sent</h4>
              <div className="space-y-2">
                {emailsSent.map((em, i) => (
                  <div key={i} className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted/30">
                    <div>
                      <span className="font-medium">{em.recipient}</span>
                      <p className="text-xs text-muted-foreground">{em.subject}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">{em.status}</Badge>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  )
}

// --- SCREEN: ANALYSIS ---
function AnalysisScreen({
  analysisResults, setAnalysisResults, setActiveAgent, sampleMode
}: {
  analysisResults: AnalysisResult[]; setAnalysisResults: (v: AnalysisResult[]) => void; setActiveAgent: (v: string | null) => void; sampleMode: boolean
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [candidateName, setCandidateName] = useState('')
  const [transcript, setTranscript] = useState('')
  const [currentResult, setCurrentResult] = useState<AnalysisResult | null>(sampleMode ? SAMPLE_ANALYSIS : null)

  const handleAnalyze = async () => {
    if (!candidateName || !transcript) {
      setError('Please enter both candidate name and interview transcript.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgent(AGENT_IDS.analysis)

    const message = `Analyze the following interview transcript:\n\nCandidate Name: ${candidateName}\n\nInterview Transcript:\n${transcript}`

    try {
      const result = await callAIAgent(message, AGENT_IDS.analysis)
      if (result.success) {
        const data = parseAgentData(result)
        if (data) {
          const analysis: AnalysisResult = {
            candidate_name: data?.candidate_name ?? candidateName,
            overall_score: data?.overall_score ?? 0,
            competency_scores: data?.competency_scores ?? { technical_skills: 0, communication: 0, problem_solving: 0, leadership_potential: 0, cultural_fit: 0, domain_expertise: 0 },
            key_observations: Array.isArray(data?.key_observations) ? data.key_observations : [],
            strengths: Array.isArray(data?.strengths) ? data.strengths : [],
            concerns: Array.isArray(data?.concerns) ? data.concerns : [],
            recommendation: data?.recommendation ?? '',
            recommendation_justification: data?.recommendation_justification ?? '',
          }
          setCurrentResult(analysis)
          setAnalysisResults([...analysisResults, analysis])
        }
      } else {
        setError(result.error ?? 'Failed to analyze interview.')
      }
    } catch (e: any) {
      setError(e?.message ?? 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }

  const displayResult = sampleMode ? SAMPLE_ANALYSIS : currentResult

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Interview Analysis</h1>
        <p className="text-muted-foreground text-sm mt-1">AI-powered transcript analysis and scoring</p>
      </div>

      {error && <StatusMessage type="error" message={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <GlassCard className="p-6 space-y-4">
            <h3 className="font-semibold flex items-center gap-2"><FiFileText size={16} /> Interview Input</h3>
            <div>
              <Label htmlFor="an-name">Candidate Name</Label>
              <Input id="an-name" placeholder="e.g. Sarah Chen" value={candidateName} onChange={e => setCandidateName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="an-transcript">Interview Transcript / Notes</Label>
              <Textarea id="an-transcript" placeholder="Paste the interview transcript or detailed notes here..." rows={14} value={transcript} onChange={e => setTranscript(e.target.value)} />
            </div>
            <Button onClick={handleAnalyze} disabled={loading} className="w-full">
              {loading ? <><FiLoader className="animate-spin mr-2" size={16} /> Analyzing...</> : <><FiFileText className="mr-2" size={16} /> Analyze Interview</>}
            </Button>
          </GlassCard>
        </div>

        <div>
          {loading ? (
            <LoadingSkeleton message="Analyzing interview transcript for insights..." />
          ) : !displayResult ? (
            <EmptyState icon={<FiFileText size={28} />} title="No analysis yet" description="Enter a candidate name and paste interview transcript, then click Analyze Interview." />
          ) : (
            <div className="space-y-4">
              <GlassCard className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">{displayResult.candidate_name}</h3>
                  <ScoreBadge score={displayResult.overall_score} size="lg" />
                </div>

                <div className="space-y-3">
                  <CompetencyBar label="Technical Skills" score={displayResult.competency_scores?.technical_skills ?? 0} />
                  <CompetencyBar label="Communication" score={displayResult.competency_scores?.communication ?? 0} />
                  <CompetencyBar label="Problem Solving" score={displayResult.competency_scores?.problem_solving ?? 0} />
                  <CompetencyBar label="Leadership Potential" score={displayResult.competency_scores?.leadership_potential ?? 0} />
                  <CompetencyBar label="Cultural Fit" score={displayResult.competency_scores?.cultural_fit ?? 0} />
                  <CompetencyBar label="Domain Expertise" score={displayResult.competency_scores?.domain_expertise ?? 0} />
                </div>
              </GlassCard>

              {Array.isArray(displayResult.key_observations) && displayResult.key_observations.length > 0 && (
                <GlassCard className="p-6">
                  <h4 className="text-sm font-semibold mb-3">Key Observations</h4>
                  <div className="space-y-3">
                    {displayResult.key_observations.map((obs, i) => (
                      <div key={i} className="p-3 rounded-xl bg-muted/50">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium">{obs.observation}</span>
                          <Badge variant="outline" className={`text-xs ${obs.sentiment === 'positive' ? 'border-emerald-300 text-emerald-700' : obs.sentiment === 'negative' ? 'border-red-300 text-red-700' : 'border-gray-300 text-gray-600'}`}>{obs.sentiment}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{obs.evidence}</p>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              )}

              <div className="grid grid-cols-2 gap-4">
                <GlassCard className="p-4">
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><FiCheck className="text-emerald-600" size={14} /> Strengths</h4>
                  <ul className="space-y-1.5">
                    {Array.isArray(displayResult.strengths) && displayResult.strengths.map((s, i) => (
                      <li key={i} className="text-sm flex items-start gap-2"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />{s}</li>
                    ))}
                  </ul>
                </GlassCard>
                <GlassCard className="p-4">
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><FiAlertCircle className="text-amber-600" size={14} /> Concerns</h4>
                  <ul className="space-y-1.5">
                    {Array.isArray(displayResult.concerns) && displayResult.concerns.map((c, i) => (
                      <li key={i} className="text-sm flex items-start gap-2"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />{c}</li>
                    ))}
                  </ul>
                </GlassCard>
              </div>

              <GlassCard className="p-4 border-l-4 border-l-primary">
                <h4 className="text-sm font-semibold mb-1">Recommendation: {displayResult.recommendation}</h4>
                <p className="text-sm text-muted-foreground">{displayResult.recommendation_justification}</p>
              </GlassCard>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// --- SCREEN: NEGOTIATION ---
function NegotiationScreen({
  negotiationResult, setNegotiationResult, setActiveAgent, sampleMode
}: {
  negotiationResult: NegotiationData | null; setNegotiationResult: (v: NegotiationData | null) => void; setActiveAgent: (v: string | null) => void; sampleMode: boolean
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    candidateName: '',
    roleTitle: '',
    minSalary: '',
    maxSalary: '',
    equityRange: '',
    benefits: ['Health Insurance', 'Dental', '401k Match', 'Remote Work', 'PTO 20 days'],
    expectedSalary: '',
    noticePeriod: '',
    specialRequests: '',
  })

  const [enabledBenefits, setEnabledBenefits] = useState<Record<string, boolean>>({
    'Health Insurance': true, 'Dental': true, '401k Match': true, 'Remote Work': true, 'PTO 20 days': true
  })

  const sampleNeg: NegotiationData = {
    recommended_offer: { base_salary: 185000, equity: '0.15% over 4 years', benefits: ['Health Insurance', 'Dental', '401k Match', 'Remote Work', '20 PTO days'], total_compensation: 265000, justification: 'Based on market rates for senior engineers in the Bay Area and the candidate\'s 8 years of experience at top-tier companies.' },
    talking_points: ['Emphasize the equity upside with current company growth trajectory', 'Highlight the comprehensive benefits package including remote work flexibility', 'Reference the learning and growth opportunities within the team', 'Mention the company\'s recent Series C funding and market position'],
    counter_offer_scenarios: [
      { scenario: 'Conservative', base_salary: 175000, total_compensation: 245000, pros: ['Within budget', 'Room for raise after probation'], cons: ['Below candidate expectations', 'May lose to competing offers'] },
      { scenario: 'Target', base_salary: 185000, total_compensation: 265000, pros: ['Competitive with market', 'Strong equity component'], cons: ['Near upper budget range'] },
      { scenario: 'Aggressive', base_salary: 200000, total_compensation: 290000, pros: ['Exceeds expectations', 'Locks in top talent quickly'], cons: ['Over budget', 'Sets high precedent'] },
    ],
    final_package: { base_salary: 185000, equity: '0.15% vesting over 4 years', benefits_summary: 'Full health, dental, 401k matching, remote work, 20 PTO days', total_value: 265000, acceptance_likelihood: 'High (85%)' },
    negotiation_summary: 'Recommended a target offer of $185,000 base with 0.15% equity. This positions us competitively while staying within budget. The comprehensive benefits package adds significant value beyond base compensation.',
  }

  const data = sampleMode ? sampleNeg : negotiationResult

  const handleNegotiate = async () => {
    if (!formData.candidateName && !formData.roleTitle) {
      setError('Please provide candidate name and role title.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgent(AGENT_IDS.negotiation)

    const activeBenefits = Object.entries(enabledBenefits).filter(([, v]) => v).map(([k]) => k)

    const message = `Develop a compensation negotiation strategy:\n\nCandidate: ${formData.candidateName}\nRole: ${formData.roleTitle}\nBudget Range: ${formData.minSalary} - ${formData.maxSalary}\nEquity Budget: ${formData.equityRange}\nBenefits Available: ${activeBenefits.join(', ')}\n\nCandidate Expectations:\nExpected Salary: ${formData.expectedSalary}\nNotice Period: ${formData.noticePeriod}\nSpecial Requests: ${formData.specialRequests}`

    try {
      const result = await callAIAgent(message, AGENT_IDS.negotiation)
      if (result.success) {
        const parsed = parseAgentData(result)
        if (parsed) setNegotiationResult(parsed)
      } else {
        setError(result.error ?? 'Failed to generate negotiation strategy.')
      }
    } catch (e: any) {
      setError(e?.message ?? 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Compensation Negotiation</h1>
        <p className="text-muted-foreground text-sm mt-1">AI-powered negotiation strategy and offer modeling</p>
      </div>

      {error && <StatusMessage type="error" message={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <GlassCard className="p-6 space-y-4">
            <h3 className="font-semibold flex items-center gap-2"><FiDollarSign size={16} /> Budget & Expectations</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Candidate Name</Label>
                <Input placeholder="e.g. Sarah Chen" value={formData.candidateName} onChange={e => setFormData(prev => ({ ...prev, candidateName: e.target.value }))} />
              </div>
              <div>
                <Label>Role Title</Label>
                <Input placeholder="e.g. Senior SWE" value={formData.roleTitle} onChange={e => setFormData(prev => ({ ...prev, roleTitle: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Min Salary ($)</Label>
                <Input type="number" placeholder="160000" value={formData.minSalary} onChange={e => setFormData(prev => ({ ...prev, minSalary: e.target.value }))} />
              </div>
              <div>
                <Label>Max Salary ($)</Label>
                <Input type="number" placeholder="210000" value={formData.maxSalary} onChange={e => setFormData(prev => ({ ...prev, maxSalary: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Equity Range</Label>
              <Input placeholder="e.g. 0.1% - 0.2% over 4 years" value={formData.equityRange} onChange={e => setFormData(prev => ({ ...prev, equityRange: e.target.value }))} />
            </div>

            <div>
              <Label className="mb-2 block">Benefits</Label>
              <div className="space-y-2">
                {formData.benefits.map((b, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Checkbox checked={enabledBenefits[b] ?? false} onCheckedChange={(checked) => setEnabledBenefits(prev => ({ ...prev, [b]: !!checked }))} />
                    <span className="text-sm">{b}</span>
                  </div>
                ))}
              </div>
            </div>

            <Separator />
            <h4 className="text-sm font-semibold">Candidate Expectations</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Expected Salary ($)</Label>
                <Input type="number" placeholder="190000" value={formData.expectedSalary} onChange={e => setFormData(prev => ({ ...prev, expectedSalary: e.target.value }))} />
              </div>
              <div>
                <Label>Notice Period</Label>
                <Input placeholder="e.g. 2 weeks" value={formData.noticePeriod} onChange={e => setFormData(prev => ({ ...prev, noticePeriod: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Special Requests</Label>
              <Textarea placeholder="Any special requirements..." rows={3} value={formData.specialRequests} onChange={e => setFormData(prev => ({ ...prev, specialRequests: e.target.value }))} />
            </div>
            <Button onClick={handleNegotiate} disabled={loading} className="w-full">
              {loading ? <><FiLoader className="animate-spin mr-2" size={16} /> Analyzing...</> : <><FiDollarSign className="mr-2" size={16} /> Start Negotiation</>}
            </Button>
          </GlassCard>
        </div>

        <div>
          {loading ? (
            <LoadingSkeleton message="Building negotiation strategy and offer models..." />
          ) : !data ? (
            <EmptyState icon={<FiDollarSign size={28} />} title="No negotiation data yet" description="Fill in the budget and expectations form, then click Start Negotiation." />
          ) : (
            <ScrollArea className="h-[800px] pr-2">
              <div className="space-y-4">
                <GlassCard className="p-6">
                  <h3 className="font-semibold mb-3 flex items-center gap-2"><FiStar size={16} /> Recommended Offer</h3>
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div className="p-3 rounded-xl bg-muted/50 text-center">
                      <p className="text-xs text-muted-foreground">Base Salary</p>
                      <p className="text-xl font-bold">{formatCurrency(data.recommended_offer?.base_salary)}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/50 text-center">
                      <p className="text-xs text-muted-foreground">Total Compensation</p>
                      <p className="text-xl font-bold">{formatCurrency(data.recommended_offer?.total_compensation)}</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Equity:</span> {data.recommended_offer?.equity}</p>
                    <div>
                      <span className="font-medium">Benefits:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {Array.isArray(data.recommended_offer?.benefits) && data.recommended_offer.benefits.map((b, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">{b}</Badge>
                        ))}
                      </div>
                    </div>
                    <p className="text-muted-foreground">{data.recommended_offer?.justification}</p>
                  </div>
                </GlassCard>

                {Array.isArray(data.talking_points) && data.talking_points.length > 0 && (
                  <GlassCard className="p-6">
                    <h3 className="font-semibold mb-3 flex items-center gap-2"><FiMessageSquare size={16} /> Talking Points</h3>
                    <ul className="space-y-2">
                      {data.talking_points.map((tp, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />{tp}</li>
                      ))}
                    </ul>
                  </GlassCard>
                )}

                {Array.isArray(data.counter_offer_scenarios) && data.counter_offer_scenarios.length > 0 && (
                  <GlassCard className="p-6">
                    <h3 className="font-semibold mb-3">Counter-Offer Scenarios</h3>
                    <div className="grid grid-cols-1 gap-3">
                      {data.counter_offer_scenarios.map((sc, i) => (
                        <div key={i} className="p-4 rounded-xl border border-border bg-white/50">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold text-sm">{sc.scenario}</h4>
                            <span className="font-bold">{formatCurrency(sc.base_salary)}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mb-2">Total: {formatCurrency(sc.total_compensation)}</p>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <span className="font-medium text-emerald-700">Pros:</span>
                              <ul className="mt-1 space-y-0.5">
                                {Array.isArray(sc.pros) && sc.pros.map((p, j) => (
                                  <li key={j} className="flex items-start gap-1"><FiCheck size={10} className="text-emerald-600 mt-0.5 shrink-0" />{p}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <span className="font-medium text-red-700">Cons:</span>
                              <ul className="mt-1 space-y-0.5">
                                {Array.isArray(sc.cons) && sc.cons.map((c, j) => (
                                  <li key={j} className="flex items-start gap-1"><FiX size={10} className="text-red-600 mt-0.5 shrink-0" />{c}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                )}

                {data.final_package && (
                  <GlassCard className="p-6 border-l-4 border-l-emerald-500">
                    <h3 className="font-semibold mb-3">Final Package</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Base Salary</span><span className="font-bold">{formatCurrency(data.final_package.base_salary)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Equity</span><span className="font-medium">{data.final_package.equity}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Total Value</span><span className="font-bold text-lg">{formatCurrency(data.final_package.total_value)}</span></div>
                      <Separator />
                      <p className="text-muted-foreground">{data.final_package.benefits_summary}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-muted-foreground">Acceptance Likelihood:</span>
                        <Badge className="bg-emerald-100 text-emerald-700">{data.final_package.acceptance_likelihood}</Badge>
                      </div>
                    </div>
                  </GlassCard>
                )}

                {data.negotiation_summary && (
                  <GlassCard className="p-4">
                    <h4 className="text-sm font-semibold mb-2">Negotiation Summary</h4>
                    {renderMarkdown(data.negotiation_summary)}
                  </GlassCard>
                )}
              </div>
            </ScrollArea>
          )}
        </div>
      </div>
    </div>
  )
}

// --- SCREEN: OFFERS ---
function OffersScreen({
  offerResult, setOfferResult, setActiveAgent, sampleMode
}: {
  offerResult: OfferData | null; setOfferResult: (v: OfferData | null) => void; setActiveAgent: (v: string | null) => void; sampleMode: boolean
}) {
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)

  const [formData, setFormData] = useState({
    candidateName: '',
    candidateEmail: '',
    roleTitle: '',
    department: '',
    startDate: '',
    baseSalary: '',
    equity: '',
    benefits: '',
  })

  const sampleOffer: OfferData = {
    offer_letter: {
      candidate_name: 'Sarah Chen',
      position_title: 'Senior Software Engineer',
      department: 'Engineering',
      start_date: '2025-02-15',
      letter_content: 'Dear Sarah Chen,\n\nWe are thrilled to extend this offer for the position of Senior Software Engineer in our Engineering department at TechCorp.\n\nAfter our interview process, we are highly impressed with your technical expertise, leadership abilities, and the innovative approach you bring to software development. We believe you will be an invaluable addition to our team.\n\nYour compensation package includes:\n- Base Salary: $185,000 per annum\n- Equity: 0.15% vesting over 4 years\n- Comprehensive health and dental insurance\n- 401(k) with company match\n- Flexible remote work arrangement\n- 20 days paid time off\n\nYour anticipated start date is February 15, 2025. This offer is contingent upon successful completion of a background check.\n\nPlease confirm your acceptance by January 30, 2025.\n\nWe look forward to welcoming you aboard!\n\nBest regards,\nHiring Team\nTechCorp',
      compensation_summary: { base_salary: 185000, equity: '0.15% over 4 years', benefits: ['Health Insurance', 'Dental', '401k Match', 'Remote Work', '20 PTO days'], total_compensation: 265000 },
      acceptance_deadline: '2025-01-30',
    },
    email_status: { sent: false, recipient_email: '', sent_at: '', message: 'Offer letter generated but not yet sent.' },
  }

  const data = sampleMode ? sampleOffer : offerResult

  const handleGenerate = async () => {
    if (!formData.candidateName || !formData.roleTitle) {
      setError('Please provide at least candidate name and role title.')
      return
    }
    setLoading(true)
    setError(null)
    setSuccess(null)
    setActiveAgent(AGENT_IDS.offer)

    const message = `Generate an offer letter with the following details:\n\nCandidate Name: ${formData.candidateName}\nCandidate Email: ${formData.candidateEmail}\nRole Title: ${formData.roleTitle}\nDepartment: ${formData.department}\nStart Date: ${formData.startDate}\nBase Salary: $${formData.baseSalary}\nEquity: ${formData.equity}\nBenefits: ${formData.benefits}\n\nPlease generate a professional offer letter. Do NOT send the email yet.`

    try {
      const result = await callAIAgent(message, AGENT_IDS.offer)
      if (result.success) {
        const parsed = parseAgentData(result)
        if (parsed) {
          setOfferResult(parsed)
          setSuccess('Offer letter generated successfully.')
        }
      } else {
        setError(result.error ?? 'Failed to generate offer letter.')
      }
    } catch (e: any) {
      setError(e?.message ?? 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }

  const handleSendOffer = async () => {
    setShowConfirm(false)
    setSending(true)
    setError(null)
    setActiveAgent(AGENT_IDS.offer)

    const email = data?.offer_letter?.candidate_name ? formData.candidateEmail || 'candidate@email.com' : ''
    const letterContent = data?.offer_letter?.letter_content ?? ''

    const message = `Send the following offer letter via email:\n\nRecipient Email: ${email}\nCandidate Name: ${data?.offer_letter?.candidate_name}\nPosition: ${data?.offer_letter?.position_title}\n\nOffer Letter Content:\n${letterContent}\n\nPlease send this offer letter to the candidate via Gmail now.`

    try {
      const result = await callAIAgent(message, AGENT_IDS.offer)
      if (result.success) {
        const parsed = parseAgentData(result)
        if (parsed) {
          setOfferResult(parsed)
          setSuccess('Offer letter sent successfully!')
        }
      } else {
        setError(result.error ?? 'Failed to send offer letter.')
      }
    } catch (e: any) {
      setError(e?.message ?? 'An unexpected error occurred.')
    } finally {
      setSending(false)
      setActiveAgent(null)
    }
  }

  const offerStatus = data?.email_status?.sent ? 'Sent' : data?.offer_letter ? 'Draft' : 'Not Created'
  const statusColor = data?.email_status?.sent ? 'bg-emerald-100 text-emerald-700' : data?.offer_letter ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Offer Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Generate and send professional offer letters</p>
        </div>
        <Badge className={`${statusColor} text-sm px-3 py-1`}>Status: {offerStatus}</Badge>
      </div>

      {error && <StatusMessage type="error" message={error} />}
      {success && <StatusMessage type="success" message={success} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <GlassCard className="p-6 space-y-4">
            <h3 className="font-semibold flex items-center gap-2"><FiSend size={16} /> Offer Details</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Candidate Name</Label>
                <Input placeholder="e.g. Sarah Chen" value={formData.candidateName} onChange={e => setFormData(prev => ({ ...prev, candidateName: e.target.value }))} />
              </div>
              <div>
                <Label>Candidate Email</Label>
                <Input type="email" placeholder="candidate@email.com" value={formData.candidateEmail} onChange={e => setFormData(prev => ({ ...prev, candidateEmail: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Role Title</Label>
                <Input placeholder="Senior Software Engineer" value={formData.roleTitle} onChange={e => setFormData(prev => ({ ...prev, roleTitle: e.target.value }))} />
              </div>
              <div>
                <Label>Department</Label>
                <Input placeholder="Engineering" value={formData.department} onChange={e => setFormData(prev => ({ ...prev, department: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Start Date</Label>
              <Input type="date" value={formData.startDate} onChange={e => setFormData(prev => ({ ...prev, startDate: e.target.value }))} />
            </div>
            <Separator />
            <h4 className="text-sm font-semibold">Compensation</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Base Salary ($)</Label>
                <Input type="number" placeholder="185000" value={formData.baseSalary} onChange={e => setFormData(prev => ({ ...prev, baseSalary: e.target.value }))} />
              </div>
              <div>
                <Label>Equity</Label>
                <Input placeholder="0.15% over 4 years" value={formData.equity} onChange={e => setFormData(prev => ({ ...prev, equity: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Benefits</Label>
              <Textarea placeholder="Health insurance, dental, 401k, remote work, PTO..." rows={2} value={formData.benefits} onChange={e => setFormData(prev => ({ ...prev, benefits: e.target.value }))} />
            </div>
            <Button onClick={handleGenerate} disabled={loading} className="w-full">
              {loading ? <><FiLoader className="animate-spin mr-2" size={16} /> Generating...</> : <><FiFileText className="mr-2" size={16} /> Generate Offer Letter</>}
            </Button>
          </GlassCard>
        </div>

        <div>
          {loading ? (
            <LoadingSkeleton message="Generating professional offer letter..." />
          ) : !data?.offer_letter ? (
            <EmptyState icon={<FiSend size={28} />} title="No offer letter yet" description="Fill in the candidate and compensation details, then click Generate Offer Letter." />
          ) : (
            <div className="space-y-4">
              <GlassCard className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Offer Letter Preview</h3>
                  <div className="flex gap-2">
                    <Badge variant="outline">{data.offer_letter.position_title}</Badge>
                    <Badge variant="outline">{data.offer_letter.department}</Badge>
                  </div>
                </div>

                <div className="p-6 rounded-xl bg-white border border-border shadow-sm">
                  <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed">
                    {data.offer_letter.letter_content}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground">Base Salary</p>
                    <p className="font-bold">{formatCurrency(data.offer_letter.compensation_summary?.base_salary)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground">Total Comp</p>
                    <p className="font-bold">{formatCurrency(data.offer_letter.compensation_summary?.total_compensation)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground">Deadline</p>
                    <p className="font-bold text-sm">{data.offer_letter.acceptance_deadline}</p>
                  </div>
                </div>

                {Array.isArray(data.offer_letter.compensation_summary?.benefits) && data.offer_letter.compensation_summary.benefits.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {data.offer_letter.compensation_summary.benefits.map((b, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{b}</Badge>
                    ))}
                  </div>
                )}
              </GlassCard>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setShowConfirm(true)} disabled={sending || data.email_status?.sent}>
                  {sending ? <><FiLoader className="animate-spin mr-2" size={16} /> Sending...</> : data.email_status?.sent ? <><FiCheck className="mr-2" size={16} /> Sent</> : <><FiSend className="mr-2" size={16} /> Send Offer</>}
                </Button>
              </div>

              {data.email_status && (
                <GlassCard className="p-4">
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><FiMail size={14} /> Email Status</h4>
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between"><span className="text-muted-foreground">Sent</span><Badge variant="outline">{data.email_status.sent ? 'Yes' : 'No'}</Badge></div>
                    {data.email_status.recipient_email && <div className="flex justify-between"><span className="text-muted-foreground">Recipient</span><span>{data.email_status.recipient_email}</span></div>}
                    {data.email_status.sent_at && <div className="flex justify-between"><span className="text-muted-foreground">Sent At</span><span>{data.email_status.sent_at}</span></div>}
                    {data.email_status.message && <p className="text-muted-foreground text-xs mt-1">{data.email_status.message}</p>}
                  </div>
                </GlassCard>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={showConfirm}
        title="Send Offer Letter"
        message={`Are you sure you want to send the offer letter to ${data?.offer_letter?.candidate_name ?? 'the candidate'}? This will send the email via Gmail.`}
        onConfirm={handleSendOffer}
        onCancel={() => setShowConfirm(false)}
      />
    </div>
  )
}

// --- MAIN PAGE ---
export default function Page() {
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('dashboard')
  const [sampleMode, setSampleMode] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Pipeline state
  const [jobDescription, setJobDescription] = useState({ title: '', department: '', location: '', description: '', skills: [] as string[] })
  const [sourcedCandidates, setSourcedCandidates] = useState<Candidate[]>([])
  const [selectedForMatching, setSelectedForMatching] = useState<string[]>([])
  const [rankedCandidates, setRankedCandidates] = useState<RankedCandidate[]>([])
  const [selectedForEvaluation, setSelectedForEvaluation] = useState<string[]>([])
  const [evaluationResults, setEvaluationResults] = useState<any>(null)
  const [scheduledInterviews, setScheduledInterviews] = useState<ScheduledInterview[]>([])
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([])
  const [negotiationResult, setNegotiationResult] = useState<NegotiationData | null>(null)
  const [offerResult, setOfferResult] = useState<OfferData | null>(null)

  // Badge counts
  const getCounts = useCallback(() => {
    return {
      sourcing: sampleMode ? SAMPLE_CANDIDATES.length : sourcedCandidates.length,
      matching: sampleMode ? SAMPLE_RANKED.length : rankedCandidates.length,
      evaluation: sampleMode ? SAMPLE_EVALUATIONS.length : (Array.isArray(evaluationResults?.evaluations) ? evaluationResults.evaluations.length : 0),
      scheduling: sampleMode ? 2 : scheduledInterviews.length,
      analysis: sampleMode ? 1 : analysisResults.length,
      negotiation: sampleMode ? 1 : (negotiationResult ? 1 : 0),
      offers: sampleMode ? 1 : (offerResult ? 1 : 0),
      dashboard: 0,
    }
  }, [sampleMode, sourcedCandidates, rankedCandidates, evaluationResults, scheduledInterviews, analysisResults, negotiationResult, offerResult])

  const counts = getCounts()

  const renderScreen = () => {
    switch (activeScreen) {
      case 'dashboard':
        return <DashboardScreen sourcedCandidates={sourcedCandidates} rankedCandidates={rankedCandidates} evaluationResults={evaluationResults} scheduledInterviews={scheduledInterviews} analysisResults={analysisResults} negotiationResult={negotiationResult} offerResult={offerResult} sampleMode={sampleMode} />
      case 'sourcing':
        return <SourcingScreen jobDescription={jobDescription} setJobDescription={setJobDescription} sourcedCandidates={sourcedCandidates} setSourcedCandidates={setSourcedCandidates} selectedForMatching={selectedForMatching} setSelectedForMatching={setSelectedForMatching} setActiveAgent={setActiveAgentId} sampleMode={sampleMode} />
      case 'matching':
        return <MatchingScreen jobDescription={jobDescription} sourcedCandidates={sourcedCandidates} rankedCandidates={rankedCandidates} setRankedCandidates={setRankedCandidates} selectedForMatching={selectedForMatching} selectedForEvaluation={selectedForEvaluation} setSelectedForEvaluation={setSelectedForEvaluation} setActiveAgent={setActiveAgentId} sampleMode={sampleMode} />
      case 'evaluation':
        return <EvaluationScreen jobDescription={jobDescription} sourcedCandidates={sourcedCandidates} selectedForEvaluation={selectedForEvaluation} evaluationResults={evaluationResults} setEvaluationResults={setEvaluationResults} setActiveAgent={setActiveAgentId} sampleMode={sampleMode} />
      case 'scheduling':
        return <SchedulingScreen sourcedCandidates={sourcedCandidates} evaluationResults={evaluationResults} scheduledInterviews={scheduledInterviews} setScheduledInterviews={setScheduledInterviews} setActiveAgent={setActiveAgentId} sampleMode={sampleMode} />
      case 'analysis':
        return <AnalysisScreen analysisResults={analysisResults} setAnalysisResults={setAnalysisResults} setActiveAgent={setActiveAgentId} sampleMode={sampleMode} />
      case 'negotiation':
        return <NegotiationScreen negotiationResult={negotiationResult} setNegotiationResult={setNegotiationResult} setActiveAgent={setActiveAgentId} sampleMode={sampleMode} />
      case 'offers':
        return <OffersScreen offerResult={offerResult} setOfferResult={setOfferResult} setActiveAgent={setActiveAgentId} sampleMode={sampleMode} />
      default:
        return null
    }
  }

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 text-foreground font-sans">
        <div className="flex h-screen overflow-hidden">
          {/* Sidebar */}
          <aside className={`${sidebarOpen ? 'w-64' : 'w-0 -ml-1'} transition-all duration-300 flex-shrink-0 overflow-hidden`}>
            <div className="h-full w-64 flex flex-col border-r border-border bg-white/60 backdrop-blur-xl">
              {/* Logo */}
              <div className="p-5 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-primary text-primary-foreground">
                    <FiZap size={20} />
                  </div>
                  <div>
                    <h1 className="text-lg font-bold tracking-tight">TalentFlow</h1>
                    <p className="text-xs text-muted-foreground">AI Recruitment</p>
                  </div>
                </div>
              </div>

              {/* Nav */}
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeScreen === item.key
                  const count = counts[item.key]
                  return (
                    <button
                      key={item.key}
                      onClick={() => setActiveScreen(item.key)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive ? 'bg-primary text-primary-foreground shadow-md' : 'text-foreground/70 hover:bg-accent hover:text-foreground'}`}
                    >
                      {item.icon}
                      <span className="flex-1 text-left">{item.label}</span>
                      {count > 0 && (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{count}</span>
                      )}
                    </button>
                  )
                })}
              </nav>

              {/* Agent Status */}
              <div className="p-4 border-t border-border">
                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">AI Agents</h4>
                <div className="space-y-1.5">
                  {AGENTS_INFO.map((a) => (
                    <div key={a.id} className="flex items-center gap-2 text-xs">
                      <div className={`w-2 h-2 rounded-full ${activeAgentId === a.id ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
                      <span className="truncate text-muted-foreground" title={a.purpose}>{a.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Top Bar */}
            <header className="h-14 border-b border-border bg-white/60 backdrop-blur-xl flex items-center justify-between px-4 flex-shrink-0">
              <div className="flex items-center gap-3">
                <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-accent transition-colors">
                  <FiMenu size={18} />
                </button>
                <h2 className="text-sm font-semibold text-muted-foreground">{NAV_ITEMS.find(n => n.key === activeScreen)?.label ?? 'Dashboard'}</h2>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="sample-toggle" className="text-sm text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
            </header>

            {/* Screen Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {renderScreen()}
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
