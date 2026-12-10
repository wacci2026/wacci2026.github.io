'use client';

import { useId, useState } from 'react';
import { FIELD_LIMITS, REGISTRATION_ENDPOINT, REGISTRATION_INFO, isValidRegistrationEndpoint, type PaymentDetails } from '@/lib/registration';

export default function ReceiptRecovery({ onRecovered }: { onRecovered: (details: PaymentDetails) => void }) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [actionInProgress, setActionInProgress] = useState<'resume' | 'confirm' | null>(null);
  const [error, setError] = useState('');
  const [requested, setRequested] = useState(false);

  async function recover(action: 'resume' | 'confirm') {
    if (actionInProgress) return;
    setError('');
    setRequested(false);
    if (!isValidRegistrationEndpoint(REGISTRATION_ENDPOINT)) {
      setError(`Receipt recovery is unavailable. Please contact ${REGISTRATION_INFO.contactEmail}.`);
      return;
    }

    const registeredEmail = email.trim().toLowerCase();
    setActionInProgress(action);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);
    try {
      const response = await fetch(REGISTRATION_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: action === 'confirm' ? 'requestReceiptConfirmation' : 'resumeReceiptUpload',
          email: registeredEmail,
        }),
        signal: controller.signal,
      });
      const result = await response.json();
      if (result.code === 'BAD_REQUEST') {
        setError(`This request is unavailable. Please contact ${REGISTRATION_INFO.contactEmail}.`);
      } else if (!result.ok) {
        setError(result.message || 'We could not complete your request. Please try again.');
      } else if (action === 'confirm') {
        setRequested(true);
      } else if (result.submissionId && result.receiptToken) {
        onRecovered({ submissionId: result.submissionId, receiptToken: result.receiptToken, email: registeredEmail });
      } else {
        setError('We could not resume your receipt upload. Please try again.');
      }
    } catch {
      setError(`We could not reach the registration server. Please try again or contact ${REGISTRATION_INFO.contactEmail}.`);
    } finally {
      clearTimeout(timeout);
      setActionInProgress(null);
    }
  }

  return (
    <details className="mt-2">
      <summary className="cursor-pointer font-semibold text-primary-500 underline underline-offset-4 hover:text-primary-700">
        Resume receipt upload or request confirmation
      </summary>
      <form
        className="mt-3 space-y-3 text-sm"
        aria-busy={Boolean(actionInProgress)}
        onSubmit={(event) => {
          event.preventDefault();
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          void recover(submitter?.getAttribute('value') === 'confirm' ? 'confirm' : 'resume');
        }}
      >
        <label htmlFor={`${id}-email`} className="block font-semibold">Email used to register</label>
        <input
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          maxLength={FIELD_LIMITS.email}
          required
          disabled={Boolean(actionInProgress)}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
        />
        {error && <p role="alert" className="text-red-600">{error}</p>}
        {requested && <p role="status">If a receipt is saved and its confirmation is still pending, we will retry sending it to the registered email address.</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={Boolean(actionInProgress)} className="rounded-lg bg-primary-500 px-4 py-2 font-semibold text-white disabled:opacity-60">
            {actionInProgress === 'resume' ? 'Checking registration…' : 'Continue to payment and receipt'}
          </button>
          <button type="submit" value="confirm" disabled={Boolean(actionInProgress)} className="rounded-lg border border-primary-100 px-4 py-2 font-semibold text-primary-600 disabled:opacity-60">
            {actionInProgress === 'confirm' ? 'Requesting confirmation…' : 'Request confirmation email'}
          </button>
        </div>
      </form>
    </details>
  );
}
