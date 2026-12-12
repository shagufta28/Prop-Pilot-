import React from 'react';
import { Outlet } from 'react-router-dom';
import { AppSidebar } from './AppSidebar';
import { TopNavbar } from './TopNavbar';

export function AppLayout() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F6F8FB] dark:bg-[#0B111E] text-slate-900 dark:text-slate-100 font-sans transition-colors">
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopNavbar />
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
