'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/providers/auth-provider';
import { Eye, EyeOff, Zap, Shield, Activity, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    
    console.log('=== LOGIN SUBMIT ===');
    console.log('Email:', email);
    console.log('Password:', password ? '****' : 'empty');
    
    try {
      console.log('Calling login function...');
      await login(email, password);
      console.log('Login succeeded! Navigating to dashboard...');
      router.push('/dashboard');
    } catch (err: any) {
      console.error('=== LOGIN ERROR ===');
      console.error('Error:', err);
      console.error('Error type:', err?.constructor?.name);
      console.error('Error message:', err?.message);
      console.error('Error response:', err?.response?.data);
      console.error('Error isAxiosError:', err?.isAxiosError);
      
      let errorMessage = 'Login failed. Please check your credentials and try again.';
      
      if (err?.isAxiosError) {
        if (err?.code === 'ERR_NETWORK' || err?.message === 'Network Error') {
          errorMessage = 'Cannot connect to server. Please ensure the backend is running on http://localhost:3001';
        } else if (err?.response?.data?.message) {
          errorMessage = err.response.data.message;
        } else if (err?.response?.data?.error) {
          errorMessage = err.response.data.error;
        } else if (err?.message) {
          errorMessage = err.message;
        }
      } else if (err?.message) {
        errorMessage = err.message;
      }
      
      setLocalError(errorMessage);
      console.log('Error message set:', errorMessage);
    }
  };

  const features = [
    { icon: Zap, title: 'Lightning Fast', description: 'Execute workflows in milliseconds' },
    { icon: Shield, title: 'Enterprise Security', description: 'Bank-grade encryption & compliance' },
    { icon: Activity, title: 'Real-time Tracking', description: 'Monitor every execution live' },
  ];

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-[480px] relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 -left-20 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-violet-500/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl"></div>
        </div>

        {/* Dotted Grid Pattern */}
        <div className="absolute inset-0 opacity-10" style={{ 
          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)',
          backgroundSize: '32px 32px'
        }}></div>

        <div className="relative z-10 flex flex-col justify-center px-12 py-12">
          {/* Logo */}
          <div className="flex items-center space-x-3 mb-12">
            <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/20">
              <Zap className="w-7 h-7 text-white" />
            </div>
            <span className="text-3xl font-bold text-white tracking-tight">FlowForge</span>
          </div>

          {/* Hero Content */}
          <h1 className="text-4xl font-bold text-white leading-tight mb-6">
            Design, automate,<br />
            <span className="text-indigo-300">and track workflows</span>
          </h1>
          <p className="text-lg text-slate-300 mb-10 max-w-md leading-relaxed">
            Build powerful automation workflows that streamline your business processes. 
            From simple approvals to complex multi-step pipelines.
          </p>

          {/* Features */}
          <div className="space-y-5">
            {features.map((feature, index) => (
              <div key={index} className="flex items-center space-x-4 text-slate-200">
                <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center border border-white/10">
                  <feature.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-semibold text-white">{feature.title}</div>
                  <div className="text-sm text-slate-400">{feature.description}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Trust Badge */}
          <div className="mt-12 pt-8 border-t border-white/10">
            <p className="text-sm text-slate-500 mb-4">Trusted by innovative teams worldwide</p>
            <div className="flex space-x-6 opacity-40">
              <div className="h-8 w-24 bg-white/30 rounded"></div>
              <div className="h-8 w-24 bg-white/30 rounded"></div>
              <div className="h-8 w-24 bg-white/30 rounded"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center space-x-2 mb-8">
            <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center shadow-lg shadow-slate-900/20">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-slate-900">FlowForge</span>
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-slate-200/60 p-8">
            {/* Header */}
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
              <p className="text-slate-500 mt-2">Enter your credentials to access your account</p>
            </div>

            {/* Demo Credentials Banner */}
            <div className="bg-amber-50/70 border border-amber-200/60 rounded-xl p-4 mb-6">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
                <p className="text-sm font-semibold text-amber-800">Demo Credentials</p>
              </div>
              <div className="space-y-1 text-sm text-amber-700">
                <p><span className="font-medium">Admin:</span> admin@flowforge.com / Admin@123</p>
                <p><span className="font-medium">User:</span> user@flowforge.com / User@123</p>
              </div>
            </div>

            {/* Error Message */}
            {(error || localError) && (
              <div className="bg-red-50/80 border border-red-200/60 text-red-700 px-4 py-3.5 rounded-xl mb-6 text-sm flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                {localError || error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email Field */}
              <div>
                <label htmlFor="email" className="input-label">
                  Email Address
                </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-modern"
                    placeholder="you@example.com"
                    required
                  />
              </div>

              {/* Password Field */}
              <div>
                <label htmlFor="password" className="input-label">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-modern pr-12"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/20"
                  />
                  <span className="ml-2 text-sm text-slate-600">Remember me</span>
                </label>
                <a href="#" className="text-sm text-primary font-medium hover:text-primary-hover transition-colors">
                  Forgot password?
                </a>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary w-full py-3"
              >
                {isLoading ? (
                  <>
                    <div className="spinner mr-2"></div>
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-slate-500">Or</span>
              </div>
            </div>

            {/* Register Link */}
            <p className="text-center text-slate-600">
              Don't have an account?{' '}
              <Link href="/register" className="text-primary font-semibold hover:text-primary-hover transition-colors">
                Create one
              </Link>
            </p>
          </div>

          {/* Footer */}
          <p className="text-center text-sm text-slate-500 mt-8">
            © 2024 FlowForge. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
