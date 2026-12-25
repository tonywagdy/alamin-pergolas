import React from 'react';
import {
  ExternalLink,
  LogOut,
  LayoutDashboard,
  Users,
  ImagePlus,
  ArrowLeftRight,
  History
} from 'lucide-react';
import { LOGO_URL } from '../../data';

export type AdminTab = 'dashboard' | 'leads' | 'gallery' | 'beforeAfter' | 'activity';

interface AdminHeaderProps {
  userEmail: string | null | undefined;
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  newLeadsCount: number;
  projectsCount: number;
  activitiesCount: number;
  onBackToPublicSite: () => void;
  onLogout: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  userEmail,
  activeTab,
  onSelectTab,
  newLeadsCount,
  projectsCount,
  activitiesCount,
  onBackToPublicSite,
  onLogout
}) => (
  <header className="bg-slate-900/90 border-b border-slate-800 sticky top-0 z-50 backdrop-blur-xl">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <div className="bg-white p-2 rounded-xl shadow-xs">
          <img src={LOGO_URL} alt="الأمين" className="h-8 w-auto" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-black text-base sm:text-lg text-white">لوحة تحكم الأمين</span>
            <span className="hidden sm:inline-flex items-center gap-1 bg-emerald-950/80 border border-emerald-800/60 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              متصل ومؤمّن
            </span>
          </div>
          <span className="text-xs text-slate-400 hidden md:block">
            مرحباً بك، <strong className="text-slate-200">{userEmail}</strong>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          onClick={onBackToPublicSite}
          className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
          title="تصفح الموقع الرئيسي"
        >
          <ExternalLink size={14} />
          <span className="hidden sm:inline">معاينة الموقع</span>
        </button>

        <button
          onClick={onLogout}
          className="bg-red-950/50 hover:bg-red-900/80 border border-red-800/60 text-red-300 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          title="تسجيل الخروج من لوحة التحكم"
        >
          <LogOut size={14} />
          <span>خروج</span>
        </button>
      </div>
    </div>

    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex border-t border-slate-800/80 gap-2 overflow-x-auto py-2">
      <button
        onClick={() => onSelectTab('dashboard')}
        className={`py-2 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'dashboard'
            ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
        }`}
      >
        <LayoutDashboard size={16} />
        <span>الرئيسية</span>
      </button>

      <button
        onClick={() => onSelectTab('leads')}
        className={`py-2 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'leads'
            ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
        }`}
      >
        <Users size={16} />
        <span>طلبات واستفسارات العملاء</span>
        {newLeadsCount > 0 && (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
            activeTab === 'leads' ? 'bg-slate-950 text-amber-400' : 'bg-amber-500 text-slate-950'
          }`}>
            {newLeadsCount} جديد
          </span>
        )}
      </button>

      <button
        onClick={() => onSelectTab('gallery')}
        className={`py-2 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'gallery'
            ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
        }`}
      >
        <ImagePlus size={16} />
        <span>معرض المشروعات</span>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
          activeTab === 'gallery' ? 'bg-slate-950 text-amber-400' : 'bg-slate-800 text-slate-400'
        }`}>
          {projectsCount}
        </span>
      </button>

      <button
        onClick={() => onSelectTab('beforeAfter')}
        className={`py-2 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'beforeAfter'
            ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
        }`}
      >
        <ArrowLeftRight size={16} />
        <span>قبل وبعد</span>
      </button>

      <button
        onClick={() => onSelectTab('activity')}
        className={`py-2 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'activity'
            ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
        }`}
      >
        <History size={16} />
        <span>سجل النشاط</span>
        {activitiesCount > 0 && (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            activeTab === 'activity' ? 'bg-slate-950 text-amber-400' : 'bg-slate-800 text-slate-400'
          }`}>
            {activitiesCount}
          </span>
        )}
      </button>
    </div>
  </header>
);
