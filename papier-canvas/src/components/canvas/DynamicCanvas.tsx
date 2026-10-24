'use client';

import dynamic from 'next/dynamic';

const CanvasStage = dynamic(() => import('./CanvasStage'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 bg-neutral-950 flex items-center justify-center min-h-screen text-neutral-400 font-mono text-xs">
      Loading Canvas Engine...
    </div>
  ),
});

export default function DynamicCanvas() {
  return <CanvasStage />;
}