import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'حدث خطأ غير متوقع' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#070917] text-white flex items-center justify-center p-6 text-center"
        >
          <div className="max-w-md rounded-2xl bg-[#0e1329] border border-rose-400/30 p-6 flex flex-col gap-4">
            <h1 className="text-xl font-bold text-rose-300">حدث خطأ مؤقت في الواجهة</h1>
            <p className="text-xs text-slate-300 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="py-2.5 px-4 rounded-xl bg-amber-400 text-[#1d1300] font-bold text-sm cursor-pointer"
            >
              إعادة تحميل اللعبة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
