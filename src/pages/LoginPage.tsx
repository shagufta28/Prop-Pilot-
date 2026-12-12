import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Building2, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserRole } from '../types';

export function LoginPage() {
  const navigate = useNavigate();
  const { loginWithEmail, signInWithGoogle, switchRolePersona } = useAuth();
  const { success, error, info } = useToast();

  const [email, setEmail] = useState('admin@proppilot.ae');
  const [password, setPassword] = useState('PropPilot@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      error('Validation Error', 'Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      success('Authentication Successful', `Welcome back to PropPilot`);
      navigate('/app/dashboard');
    } catch (err: any) {
      error('Authentication Failed', err.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (role: UserRole, demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('PropPilot@2026');
    setLoading(true);
    try {
      await switchRolePersona(role);
      success('Demo Persona Loaded', `Signed in as ${role.replace('_', ' ')}`);
      if (role === 'TENANT') {
        navigate('/tenant/dashboard');
      } else if (role === 'TECHNICIAN') {
        navigate('/technician/dashboard');
      } else {
        navigate('/app/dashboard');
      }
    } catch (err: any) {
      error('Demo Error', err.message || 'Unable to switch demo persona');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white dark:bg-[#0B111E] text-slate-900 dark:text-slate-100 font-sans transition-colors">
      {/* Left Branding Showcase Column (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#101B2D] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
            <div className="w-9 h-9 rounded-lg bg-[#16A6A0] text-white flex items-center justify-center font-extrabold text-base shadow-sm">
              P
            </div>
            <span>PropPilot</span>
          </Link>
          <div className="mt-16">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#16A6A0] bg-[#16A6A0]/10 px-2 py-1 rounded">
              Dubai Enterprise Edition
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight mt-4 leading-tight">
              Intelligent property, unit & maintenance operations.
            </h2>
            <p className="text-slate-400 text-sm mt-4 leading-relaxed">
              Serving premier residential towers in Downtown Dubai, Marina Gate, and commercial assets across the Dubai International Financial Centre.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-3 pt-8 border-t border-[#1E2D42] text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A6A0]" />
            <span>Role-Based Multi-Tenant Isolation</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A6A0]" />
            <span>Gemini AI Facility Diagnostics & Skill Matching</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A6A0]" />
            <span>UAE Federal Tax Authority (FTA) 5% VAT Compliance</span>
          </div>
        </div>
      </div>

      {/* Right Login Form Column */}
      <div className="col-span-12 lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="max-w-md w-full">
          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Sign in to PropPilot
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Enter your corporate credentials or pick a demo persona below.
            </p>
          </div>

          {/* Quick Demo Persona Pickers for reviewers */}
          <div className="mb-6 p-4 rounded-xl bg-slate-50 dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Quick Portfolio Demo Login
              </span>
              <span className="text-[10px] text-[#16A6A0] font-semibold">1-Click</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-left">
              <button
                type="button"
                onClick={() => handleQuickDemo('SUPER_ADMIN', 'admin@proppilot.ae')}
                className="p-2 bg-white dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 hover:border-[#16A6A0] rounded-lg transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-white">Tariq (Admin)</p>
                <p className="text-[10px] text-slate-400">admin@proppilot.ae</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('PROPERTY_MANAGER', 'manager@proppilot.ae')}
                className="p-2 bg-white dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 hover:border-[#16A6A0] rounded-lg transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-white">Elena (Manager)</p>
                <p className="text-[10px] text-slate-400">manager@proppilot.ae</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('TECHNICIAN', 'tech@proppilot.ae')}
                className="p-2 bg-white dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 hover:border-[#16A6A0] rounded-lg transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-white">Rashid (MEP Tech)</p>
                <p className="text-[10px] text-slate-400">tech@proppilot.ae</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('TENANT', 'tenant@proppilot.ae')}
                className="p-2 bg-white dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 hover:border-[#16A6A0] rounded-lg transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-white">Marcus (Tenant)</p>
                <p className="text-[10px] text-slate-400">Penthouse 4201</p>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Business Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@company.ae"
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => info('Password Assistance', 'For demo environment accounts, use password: PropPilot@2026')}
                  className="text-xs text-[#16A6A0] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-9 pr-10 py-2 text-sm bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 absolute right-3 top-2.5"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-400 select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-[#16A6A0] focus:ring-[#16A6A0]"
                />
                <span>Remember me on this workstation</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In to Workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Social or Google Sign-In */}
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 text-center">
            <button
              type="button"
              onClick={async () => {
                try {
                  await signInWithGoogle();
                  navigate('/app/dashboard');
                } catch (e: any) {
                  error('Google Sign-In', e.message);
                }
              }}
              className="w-full py-2 px-4 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#18263B] text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Sign in with Google Account</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
