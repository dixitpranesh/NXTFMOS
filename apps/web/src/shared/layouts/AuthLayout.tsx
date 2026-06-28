import { Outlet, Link } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-50 to-brand-50">
      <header className="px-6 py-8">
        <Link to="/" className="text-xl font-bold text-brand-700">
          FMOS
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
      <footer className="py-6 text-center text-sm text-slate-500">
        Next Gen Furniture Manufacturing Operating System
      </footer>
    </div>
  );
}
