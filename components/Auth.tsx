
import React, { useState } from 'react';
import { auth, db } from '../services/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { TrendingUp, Mail, Lock, User, ArrowRight, AlertCircle, MailCheck, KeyRound, CheckCircle2, ChevronLeft, Eye, EyeOff, Star, X } from 'lucide-react';
import { Logo } from './Logo';
import { Button } from './Button';

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

type AuthView = 'login' | 'signup' | 'verification' | 'forgotPassword' | 'resetSent';

interface AuthProps {
  onOpenFAQ?: () => void;
  onClose?: () => void;
}

export const Auth: React.FC<AuthProps> = ({ onOpenFAQ, onClose }) => {
  const [view, setView] = useState<AuthView>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const ensureUserDocument = async (uid: string, userData: { name: string; email: string }) => {
    const userDocRef = doc(db, 'users', uid);
    const userDoc = await getDoc(userDocRef);
    if (!userDoc.exists()) {
      await setDoc(userDocRef, {
        ...userData,
        subscription: 'no subscription',
        createdAt: new Date().toISOString()
      });
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      await ensureUserDocument(user.uid, {
        name: user.displayName || 'Trader',
        email: user.email || ''
      });
    } catch (err: any) {
      console.error("Google Sign In Error:", err);
      setError(err.message || "Failed to sign in with Google.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (view === 'login') {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        // Ensure firestore doc exists (for older users or external sign-ins)
        await ensureUserDocument(user.uid, { 
          name: user.displayName || 'Trader', 
          email: user.email || '' 
        });

        if (!user.emailVerified) {
          setRegisteredEmail(user.email || '');
          await signOut(auth);
          setView('verification');
          setIsLoading(false);
          return;
        }
      } else if (view === 'signup') {
        if (password !== confirmPassword) {
          setError("Passwords do not match.");
          setIsLoading(false);
          return;
        }
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        await updateProfile(user, { displayName: name });
        
        // Create initial firestore doc
        await setDoc(doc(db, 'users', user.uid), {
          name: name,
          email: email,
          subscription: 'no subscription',
          createdAt: new Date().toISOString()
        });

        await sendEmailVerification(user);
        
        setRegisteredEmail(user.email || '');
        await signOut(auth);
        setView('verification');
      }
    } catch (err: any) {
      if (view === 'login') {
        setError("Password or Email incorrect.");
      } else {
        if (err.code === 'auth/email-already-in-use') {
          setError("User already exits. Sign in?");
        } else {
          setError(err.message || "An error occurred during authentication.");
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setRegisteredEmail(email);
      setView('resetSent');
    } catch (err: any) {
      setError(err.message || "Could not send reset link. Please check the email.");
    } finally {
      setIsLoading(false);
    }
  };

  if (view === 'verification') {
    return (
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl relative text-center">
        {onClose && (
          <button 
            onClick={onClose}
            className="absolute top-6 right-6 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors z-10"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-blue-600/20 rounded-full">
            <MailCheck className="w-12 h-12 text-blue-500" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Verify your email</h2>
        <p className="text-slate-400 mb-8 leading-relaxed">
          We have sent you a verification email to <span className="text-blue-400 font-bold">{registeredEmail}</span>. 
          Verify it and log in.
        </p>
        <Button 
          onClick={() => {
            setView('login');
            setEmail(registeredEmail);
            setPassword('');
          }}
          className="w-full py-4"
        >
          Go to Login
        </Button>
      </div>
    );
  }

  if (view === 'resetSent') {
    return (
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl relative text-center">
        {onClose && (
          <button 
            onClick={onClose}
            className="absolute top-6 right-6 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors z-10"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-emerald-600/20 rounded-full">
            <CheckCircle2 className="w-12 h-12 text-emerald-500" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Link Sent!</h2>
        <p className="text-slate-400 mb-8 leading-relaxed">
          We sent you a password change link to <span className="text-blue-400 font-bold">{registeredEmail}</span>.
        </p>
        <Button 
          onClick={() => {
            setView('login');
            setPassword('');
          }}
          className="w-full py-4"
        >
          Back to Sign In
        </Button>
      </div>
    );
  }

  if (view === 'forgotPassword') {
    return (
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 shadow-2xl relative">
        {onClose && (
          <button 
            onClick={onClose}
            className="absolute top-6 right-6 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors z-10"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        <button 
          onClick={() => setView('login')}
          className="flex items-center gap-2 text-slate-500 hover:text-white text-sm mb-6 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to login
        </button>
        <div className="mb-8 text-center">
          <div className="inline-block p-3 bg-slate-800 rounded-2xl mb-4">
            <KeyRound className="w-8 h-8 text-blue-500" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Forgot Password?</h2>
          <p className="text-slate-400 text-sm">
            Enter your email and we'll send you a link to reset your password.
          </p>
        </div>

        <form onSubmit={handleResetPassword} className="space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-500 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="trader@example.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-700"
              />
            </div>
          </div>

          <Button 
            type="submit" 
            isLoading={isLoading} 
            className="w-full py-4 text-base mt-2"
          >
            Get Reset Link
            <ArrowRight className="w-5 h-5" />
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-[2.5rem] p-6 md:p-8 shadow-2xl relative animate-in zoom-in-95 duration-300">
      {onClose && (
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors z-10"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      <div className="flex flex-col items-center gap-4 mb-6">
        <div className="p-2.5 bg-blue-600 rounded-2xl shadow-lg shadow-blue-900/40">
          <Logo className="text-white w-7 h-7" />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-white tracking-tight leading-none mb-1">TradeTrace</h1>
          <p className="text-slate-400 text-[10px] font-medium uppercase tracking-widest">Pro Journaling</p>
        </div>
      </div>

        <form onSubmit={handleAuth} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-500 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {view === 'signup' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-700"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="trader@example.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-700"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center ml-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Password</label>
              {view === 'login' && (
                <button 
                  type="button"
                  onClick={() => setView('forgotPassword')}
                  className="text-[10px] font-bold text-blue-500 uppercase hover:text-blue-400 transition-colors"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-12 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-700"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {view === 'signup' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-12 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
          )}

          <Button 
            type="submit" 
            isLoading={isLoading} 
            className="w-full py-4 text-base mt-2"
          >
            {view === 'login' ? 'Sign In' : 'Create Account'}
            <ArrowRight className="w-5 h-5" />
          </Button>
        </form>

        <div className="mt-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800"></div>
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Or continue with</span>
          <div className="h-px flex-1 bg-slate-800"></div>
        </div>
        
        <button
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full mt-4 flex items-center justify-center gap-3 py-3 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
        >
          <GoogleIcon />
          <span>Google</span>
        </button>

        <div className="mt-6 text-center flex flex-col items-center gap-3">
          <button 
            onClick={() => {
              setView(view === 'login' ? 'signup' : 'login');
              setError(null);
            }}
            className="text-xs font-medium text-slate-400 hover:text-blue-500 transition-colors"
          >
            {view === 'login' ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
          </button>
          
          <a 
            href="#" 
            onClick={(e) => {
              e.preventDefault();
              onOpenFAQ?.();
            }}
            className="inline-flex items-center gap-2 text-[9px] font-bold text-slate-600 uppercase tracking-widest hover:text-blue-500 transition-colors"
          >
            <Star className="w-3 h-3" />
            View FAQ
          </a>
        </div>
      </div>
    );
  };
