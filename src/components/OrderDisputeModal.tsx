import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { X, AlertTriangle, Send, Loader2 } from 'lucide-react';

const DISPUTE_TYPES = [
  { value: 'item_not_received', label: 'Item Not Received' },
  { value: 'item_damaged', label: 'Item Damaged' },
  { value: 'wrong_item', label: 'Wrong Item Received' },
  { value: 'quality_issue', label: 'Quality Issue' },
  { value: 'refund_request', label: 'Refund Request' },
  { value: 'delivery_delay', label: 'Delivery Delay' },
  { value: 'billing_error', label: 'Billing Error' },
  { value: 'other', label: 'Other' },
];

const OrderDisputeModal: React.FC<{
  orderId: string;
  orderNumber: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}> = ({ orderId, orderNumber, isOpen, onClose, onSubmitted }) => {
  const [disputeType, setDisputeType] = useState('');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeType) { toast.error('Please select a dispute type'); return; }
    if (!reason.trim()) { toast.error('Please provide a reason'); return; }
    if (!description.trim()) { toast.error('Please describe the issue'); return; }

    setSubmitting(true);
    try {
      const { error } = await supabase.rpc('create_order_dispute', {
        p_order_id: orderId,
        p_dispute_type: disputeType,
        p_reason: reason.trim(),
        p_description: description.trim(),
      });
      if (error) throw error;
      toast.success('Dispute submitted successfully');
      setDisputeType('');
      setReason('');
      setDescription('');
      onSubmitted?.();
      onClose();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to submit dispute');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">File a Dispute</h2>
              <p className="text-xs text-gray-500">Order {orderNumber}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <X className="h-5 w-5 text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Dispute Type *</label>
            <select
              value={disputeType}
              onChange={e => setDisputeType(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              required
            >
              <option value="">Select a type...</option>
              {DISPUTE_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Reason *</label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="Brief summary of the issue"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Description *</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={5}
              placeholder="Provide a detailed description of the issue..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              required
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white py-2.5 rounded-lg font-medium text-sm transition-colors"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit Dispute
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium text-sm hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderDisputeModal;
