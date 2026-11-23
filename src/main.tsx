import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import 'katex/dist/katex.min.css';

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Clear potentially corrupted or quota-overflowed storage keys so the app recovers immediately
    try {
      localStorage.removeItem('yourgpt_conversations_v2');
      localStorage.removeItem('yourgpt_library_v2');
    } catch {}
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen bg-[#121316] text-white flex flex-col items-center justify-center p-6 text-center">
          <h2 className="text-xl font-semibold mb-2">Restoring StudyMate Workspace...</h2>
          <p className="text-sm text-[#9B9B9B] mb-4">
            Storage cache was refreshed to prevent quota errors.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-[#4D6BFE] text-white text-sm font-medium cursor-pointer"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);


// Hide the opening splash after a short minimum display time
const splashStart = (window as any).__splashStart ?? performance.now();
const hideSplash = () => {
  const el = document.getElementById('splash');
  if (!el) return;
  const wait = Math.max(0, 1400 - (performance.now() - splashStart));
  setTimeout(() => {
    el.classList.add('hide');
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', '#121316');
    setTimeout(() => el.remove(), 500);
  }, wait);
};
hideSplash();
