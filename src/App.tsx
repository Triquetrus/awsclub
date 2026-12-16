/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ApplyPage } from './components/ApplyPage';
import { DemoSection } from './components/DemoSection';
import { FaqAndClosing } from './components/FaqAndClosing';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { WhatYouCouldBuild } from './components/WhatYouCouldBuild';

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleBackHome = (e?: React.MouseEvent<HTMLAnchorElement>) => {
    if (e) e.preventDefault();
    window.history.pushState({}, '', '/');
    setPathname('/');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const isApplyRoute = pathname === '/apply' || pathname === '/apply/';

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#161D26]">
      <Header />
      {isApplyRoute ? (
        <ApplyPage onBackHome={handleBackHome} />
      ) : (
        <main className="flex-1">
          <HeroSection />
          <WhatYouCouldBuild />
          <DemoSection />
          <FaqAndClosing />
        </main>
      )}
    </div>
  );
}
