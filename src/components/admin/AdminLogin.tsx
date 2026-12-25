import React from 'react';
import { motion } from 'motion/react';
import { Lock, ArrowRight, AlertTriangle, ShieldCheck } from 'lucide-react';
import { LOGO_URL } from '../../data';

interface AdminLoginProps {
  authorizedEmail: string;
  authError: string | null;
  onLogin: () => void;
  onBackToPublicSite: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  authorizedEmail,
  authError,
  onLogin,
  onBackToPublicSite
}) => (
  <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between" dir="rtl">
    <header className="p-6 border-b border-slate-800/80 flex items-center justify-between max-w-6xl w-full mx-auto">
      <div className="flex items-center gap-3">
        <div className="bg-white p-2 rounded-xl">
          <img src={LOGO_URL} alt="الأمين للبرجولات" className="h-9 w-auto" />
        </div>
        <div>
          <span className="font-black text-base sm:text-lg block text-white">الأمين للبرجولات</span>
          <span className="text-[11px] text-amber-400 font-semibold tracking-wide">بوابة الإدارة المركزية</span>
        </div>
      </div>

      <button
        onClick={onBackToPublicSite}
        className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl transition-colors cursor-pointer"
      >
        <span>العودة للموقع الرئيسي</span>
        <ArrowRight size={14} />
      </button>
    </header>

    <div className="max-w-md w-full mx-auto px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-amber-400 to-[#143d6a]" />

        <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner">
          <Lock size={30} />
        </div>

        <h1 className="text-2xl font-black text-center text-white mb-2">تسجيل دخول الإدارة</h1>
        <p className="text-xs text-slate-400 text-center mb-6 leading-relaxed">
          منطقة آمنة ومحمية مخصصة لإدارة طلبات العملاء، معرض الأعمال، وتحديثات صور قبل وبعد.
        </p>

        {authError && (
          <div className="mb-6 p-4 bg-red-950/60 border border-red-800/80 rounded-2xl text-red-300 text-xs leading-relaxed flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl mb-6 text-[11px] text-slate-400 space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <ShieldCheck size={14} />
            <span>حماية مشددة عبر Google Identity</span>
          </div>
          <p className="text-slate-400 leading-normal">
            الوصول مسموح حصرياً للمدير المعتمد:
            <strong className="block text-slate-200 mt-0.5 font-mono text-xs">{authorizedEmail}</strong>
          </p>
        </div>

        <button
          onClick={onLogin}
          className="w-full bg-white hover:bg-slate-100 text-slate-900 py-3.5 px-5 rounded-2xl font-bold text-sm shadow-xl flex items-center justify-center gap-3 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          <span>تسجيل الدخول بحساب Google</span>
        </button>

        <div className="mt-6 pt-6 border-t border-slate-800/80 text-center">
          <button
            onClick={onBackToPublicSite}
            className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            الرجوع لتصفح الموقع كزائر
          </button>
        </div>
      </motion.div>
    </div>

    <footer className="p-6 text-center text-xs text-slate-600 border-t border-slate-900">
      شركة الأمين للبرجولات © {new Date().getFullYear()} — لوحة التحكم الآمنة
    </footer>
  </div>
);
