/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Analytics } from '@vercel/analytics/react';
import { DemoSection } from './components/DemoSection';
import { FaqAndClosing } from './components/FaqAndClosing';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { WhatYouCouldBuild } from './components/WhatYouCouldBuild';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#161D26]">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <WhatYouCouldBuild />
        <DemoSection />
        <FaqAndClosing />
      </main>
      <Analytics />
    </div>
  );
}
