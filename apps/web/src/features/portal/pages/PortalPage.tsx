import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  approvePortalQuote,
  getPortalSummary,
  rejectPortalQuote,
  requestPortalOtp,
} from '@/features/portal/services/portal-api';

interface PortalPageProps {
  token: string;
}

export function PortalPage({ token }: PortalPageProps) {
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['portal', token],
    queryFn: () => getPortalSummary(token),
  });

  const otpMutation = useMutation({
    mutationFn: () => requestPortalOtp(token),
    onSuccess: () => setOtpSent(true),
  });

  const approveMutation = useMutation({
    mutationFn: () => approvePortalQuote(token, { otp }),
  });

  const rejectMutation = useMutation({
    mutationFn: () => rejectPortalQuote(token, { otp, reason: 'Client rejected' }),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-red-600">
        Invalid or expired portal link.
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center p-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Quote Review</h1>
        <p className="text-sm text-slate-600">{data.projectName}</p>
        <p className="mt-4 text-sm capitalize text-slate-700">
          Status: {data.quoteStatus.replace(/_/g, ' ')}
        </p>
        <p className="text-lg font-semibold text-slate-900">
          ₹{data.taxableValue?.toFixed(2) ?? '—'}{' '}
          <span className="text-sm font-normal text-slate-500">
            (+ GST ₹{((data.cgst ?? 0) + (data.sgst ?? 0)).toFixed(2)})
          </span>
        </p>
        <p className="text-xs text-slate-500">{data.lineItemCount} line items</p>

        {data.quoteStatus === 'pending_review' && (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => otpMutation.mutate()}
              disabled={otpMutation.isPending}
              className="w-full rounded-lg bg-slate-100 py-2 text-sm font-medium"
            >
              {otpMutation.isPending ? 'Sending…' : 'Send OTP to email'}
            </button>
            {otpSent && (
              <p className="text-xs text-green-700">
                OTP sent to {data.clientEmail} (check server console in dev — GAP-06)
              </p>
            )}
            <label className="block space-y-1 text-sm">
              <span className="text-slate-600">Enter 6-digit OTP</span>
              <input
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded border px-3 py-2"
              />
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => approveMutation.mutate()}
                disabled={otp.length !== 6 || approveMutation.isPending}
                className="flex-1 rounded-lg bg-brand-600 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => rejectMutation.mutate()}
                disabled={otp.length !== 6 || rejectMutation.isPending}
                className="flex-1 rounded-lg border border-red-300 py-2 text-sm text-red-700 disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        )}

        {(approveMutation.isSuccess || rejectMutation.isSuccess) && (
          <p className="mt-4 text-sm text-green-700">Thank you — your response was recorded.</p>
        )}
      </div>
    </div>
  );
}
