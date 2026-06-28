import { Link } from 'react-router-dom';

export function ForgotPasswordPage() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">Reset password</h1>
      <p className="mt-2 text-sm text-slate-600">
        Password reset email delivery will be available in a future phase.
      </p>
      <Link
        to="/login"
        className="mt-6 inline-block text-sm font-medium text-brand-600 hover:text-brand-700"
      >
        Back to sign in
      </Link>
    </div>
  );
}
