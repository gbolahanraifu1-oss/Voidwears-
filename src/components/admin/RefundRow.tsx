'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateRefund } from '@/actions/admin-refunds';

export interface RefundRowData {
  id: string;
  orderPurchaseId: string;
  customerName: string;
  customerEmail: string;
  actualPaymentMade: number;
  refundAmountDue: number;
  reason: string | null;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  status: string;
  createdAt: string;
}

const STATUS_OPTIONS = ['pending', 'processing', 'refunded'] as const;

export function RefundRow({ refund }: { refund: RefundRowData }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState(refund.status);
  const [bankName, setBankName] = useState(refund.bankName ?? '');
  const [accountNumber, setAccountNumber] = useState(refund.accountNumber ?? '');
  const [accountName, setAccountName] = useState(refund.accountName ?? '');
  const [saved, setSaved] = useState(false);

  function handleSave(nextStatus?: string) {
    const formData = new FormData();
    formData.set('refundId', refund.id);
    formData.set('status', nextStatus ?? status);
    formData.set('bankName', bankName);
    formData.set('accountNumber', accountNumber);
    formData.set('accountName', accountName);

    startTransition(async () => {
      await updateRefund(formData);
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 1500);
    });
  }

  function handleStatusChange(next: string) {
    setStatus(next);
    handleSave(next);
  }

  return (
    <tr className="border-b border-void-border last:border-0 align-top">
      <td className="px-4 py-3">
        <p className="font-medium">#{refund.orderPurchaseId}</p>
        <p className="text-[11px] text-neutral-500 mt-0.5">{new Date(refund.createdAt).toLocaleDateString()}</p>
      </td>
      <td className="px-4 py-3">
        <p className="font-medium">{refund.customerName}</p>
        <p className="text-[11px] text-neutral-500">{refund.customerEmail}</p>
      </td>
      <td className="px-4 py-3 whitespace-nowrap">${(refund.actualPaymentMade / 100).toFixed(2)}</td>
      <td className="px-4 py-3 whitespace-nowrap text-accent font-semibold">${(refund.refundAmountDue / 100).toFixed(2)}</td>
      <td className="px-4 py-3 max-w-[180px] text-neutral-400">{refund.reason || '—'}</td>
      <td className="px-4 py-3">
        <div className="space-y-1.5 w-40">
          <input
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            placeholder="Bank name"
            className="w-full bg-void-surface border border-void-border rounded-lg px-2 py-1 text-[11px] outline-none focus:border-accent"
          />
          <input
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="Account number"
            className="w-full bg-void-surface border border-void-border rounded-lg px-2 py-1 text-[11px] outline-none focus:border-accent"
          />
          <input
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            placeholder="Account name"
            className="w-full bg-void-surface border border-void-border rounded-lg px-2 py-1 text-[11px] outline-none focus:border-accent"
          />
        </div>
      </td>
      <td className="px-4 py-3">
        <select
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          disabled={isPending}
          className="bg-void-surface border border-void-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-accent capitalize disabled:opacity-50"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s} className="bg-void-card capitalize">
              {s}
            </option>
          ))}
        </select>
      </td>
      <td className="px-4 py-3 text-right">
        <button
          onClick={() => handleSave()}
          disabled={isPending}
          className="rounded-full border border-void-border px-3 py-1.5 text-[11px] uppercase tracking-wider text-neutral-200 hover:border-accent disabled:opacity-40"
        >
          {isPending ? '…' : saved ? 'Saved' : 'Save'}
        </button>
      </td>
    </tr>
  );
}
