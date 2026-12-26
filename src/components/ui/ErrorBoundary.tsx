import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="shell py-24" role="alert">
        <h1 className="text-3xl">Trang này gặp lỗi</h1>
        <p className="mt-3 max-w-prose text-ink-2">Dữ liệu đã lưu của bạn không bị ảnh hưởng. Hãy tải lại trang để thử lần nữa.</p>
        <button type="button" className="btn btn-ink mt-6" onClick={() => window.location.reload()}>Tải lại trang</button>
      </div>
    );
  }
}
