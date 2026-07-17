import React, { useState } from 'react';
import {
  AlertTriangle, X, CheckSquare, Square, User, Phone, Mail,
  FileText, ShieldCheck, Save,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { toast } from 'sonner';

interface MinorStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStatusSet: (status: string) => void;
  age: number;
  userName?: string;
}

export const MinorStatusModal: React.FC<MinorStatusModalProps> = ({
  isOpen, onClose, onStatusSet, age, userName,
}) => {
  const { user } = useAuthStore();

  const [isEmancipated, setIsEmancipated] = useState(false);
  const [isMatureMinor, setIsMatureMinor] = useState(false);
  const [caregiverName, setCaregiverName] = useState('');
  const [caregiverRelationship, setCaregiverRelationship] = useState('');
  const [caregiverPhone, setCaregiverPhone] = useState('');
  const [caregiverEmail, setCaregiverEmail] = useState('');
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const selfDeclared = isEmancipated || isMatureMinor;

  const caregiverFormValid =
    caregiverName.trim() !== '' &&
    caregiverRelationship.trim() !== '' &&
    caregiverPhone.trim() !== '' &&
    declarationAccepted;

  const canSave = selfDeclared || caregiverFormValid;

  const handleToggleEmancipated = () => {
    setIsEmancipated((v) => !v);
    if (!isEmancipated) setIsMatureMinor(false);
  };

  const handleToggleMature = () => {
    setIsMatureMinor((v) => !v);
    if (!isMatureMinor) setIsEmancipated(false);
  };

  const handleSave = async () => {
    if (!user || !canSave) return;
    setSaving(true);

    const status = isEmancipated
      ? 'emancipated'
      : isMatureMinor
      ? 'mature'
      : 'caregiver_declaration';

    const update: Record<string, unknown> = { minor_status: status };

    if (status === 'caregiver_declaration') {
      update.caregiver_name = caregiverName.trim();
      update.caregiver_relationship = caregiverRelationship.trim();
      update.caregiver_phone = caregiverPhone.trim();
      update.caregiver_email = caregiverEmail.trim() || null;
      update.caregiver_declaration_accepted = true;
      update.caregiver_declaration_date = new Date().toISOString();
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update(update)
        .eq('id', user.id);
      if (error) throw error;
      toast.success('Minor status recorded successfully');
      onStatusSet(status);
    } catch (err) {
      console.error('Error saving minor status:', err);
      toast.error('Failed to save minor status');
    } finally {
      setSaving(false);
    }
  };

  const CheckboxRow = ({
    checked,
    onToggle,
    label,
    description,
  }: {
    checked: boolean;
    onToggle: () => void;
    label: string;
    description: string;
  }) => (
    <button
      type="button"
      onClick={onToggle}
      className={`w-full flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-colors ${
        checked
          ? 'border-green-500 bg-green-50'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
      }`}
    >
      {checked ? (
        <CheckSquare className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
      ) : (
        <Square className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
      )}
      <div>
        <p className={`text-sm font-semibold ${checked ? 'text-green-800' : 'text-gray-800'}`}>
          {label}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
    </button>
  );

  const req = selfDeclared
    ? <span className="text-gray-400 text-xs font-normal">(optional)</span>
    : <span className="text-red-500">*</span>;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Minor Authorization Required</h2>
              <p className="text-xs text-gray-500">Age {age} — consent must be recorded</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Explanation */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
            Your date of birth indicates you are under 18. To comply with healthcare
            privacy regulations, we need to record your legal status or obtain authorization
            from your caregiver or legally authorized representative.
          </div>

          {/* Self-declaration options */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-green-600" />
              If any of the following applies to you, tick it:
            </p>
            <div className="space-y-2">
              <CheckboxRow
                checked={isEmancipated}
                onToggle={handleToggleEmancipated}
                label="I am an emancipated minor"
                description="A court has granted me full legal independence from my parents or guardians."
              />
              <CheckboxRow
                checked={isMatureMinor}
                onToggle={handleToggleMature}
                label="I am a mature minor"
                description="I have the maturity and capacity to understand and consent to healthcare decisions without parental involvement."
              />
            </div>
          </div>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-gray-400 font-medium">
                {selfDeclared
                  ? 'Caregiver / Legally Authorized Representative (Optional)'
                  : 'OR — Caregiver / Legally Authorized Representative'}
              </span>
            </div>
          </div>

          {/* Caregiver form */}
          <div className="space-y-4">
              <p className="text-xs text-gray-500">
                {selfDeclared
                  ? 'You may optionally provide caregiver or legally authorized representative details below.'
                  : 'If neither option above applies, please provide details of your parent, legal guardian, or legally authorized representative.'}
              </p>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    <User className="w-3.5 h-3.5 inline mr-1 text-gray-400" />
                    Full Name of Caregiver{' '}
                    {req}
                  </label>
                  <input
                    type="text"
                    value={caregiverName}
                    onChange={(e) => setCaregiverName(e.target.value)}
                    placeholder="e.g. Jane Doe"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Relationship to Minor{' '}
                    {req}
                  </label>
                  <select
                    value={caregiverRelationship}
                    onChange={(e) => setCaregiverRelationship(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-white"
                  >
                    <option value="">Select relationship</option>
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Legal Guardian">Legal Guardian</option>
                    <option value="Grandparent">Grandparent</option>
                    <option value="Older Sibling">Older Sibling (18+)</option>
                    <option value="Aunt/Uncle">Aunt / Uncle</option>
                    <option value="Foster Parent">Foster Parent</option>
                    <option value="Legally Authorized Representative">
                      Legally Authorized Representative
                    </option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    <Phone className="w-3.5 h-3.5 inline mr-1 text-gray-400" />
                    Phone Number{' '}
                    {req}
                  </label>
                  <input
                    type="tel"
                    value={caregiverPhone}
                    onChange={(e) => setCaregiverPhone(e.target.value)}
                    placeholder="+1 555 000 0000"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    <Mail className="w-3.5 h-3.5 inline mr-1 text-gray-400" />
                    Email Address <span className="text-gray-400 text-xs">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={caregiverEmail}
                    onChange={(e) => setCaregiverEmail(e.target.value)}
                    placeholder="caregiver@example.com"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                  />
                </div>
              </div>

              {/* Declaration */}
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <div className="flex items-start gap-2 mb-3">
                  <FileText className="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                    Caregiver Declaration
                  </p>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed mb-4">
                  I, <strong>{caregiverName || '[Caregiver Name]'}</strong>, declare that I am
                  the {caregiverRelationship || 'parent/legal guardian'} or legally authorized
                  representative of{' '}
                  <strong>{userName || 'the account holder'}</strong>. I have reviewed and agree to
                  the Terms of Service and Privacy Policy on their behalf, and I authorize their
                  access to and use of this healthcare platform. I accept responsibility for
                  overseeing their use of the platform in accordance with applicable laws.
                </p>
                <button
                  type="button"
                  onClick={() => setDeclarationAccepted((v) => !v)}
                  className="flex items-start gap-2.5 w-full text-left"
                >
                  {declarationAccepted ? (
                    <CheckSquare className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                  )}
                  <span className={`text-xs font-medium ${declarationAccepted ? 'text-green-700' : 'text-gray-600'}`}>
                    I confirm the above declaration and accept responsibility as the caregiver
                    or legally authorized representative.{' '}
                    {!selfDeclared && <span className="text-red-500">*</span>}
                  </span>
                </button>
              </div>
            </div>

          {/* Confirmation when self-declared */}
          {selfDeclared && (
            <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-800">
              <ShieldCheck className="w-4 h-4 inline mr-1.5 mb-0.5" />
              <strong>
                {isEmancipated ? 'Emancipated minor' : 'Mature minor'}
              </strong>{' '}
              status selected. Caregiver details above are optional. Click{' '}
              <strong>Save Status</strong> to continue.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4 flex items-center justify-between rounded-b-2xl gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Set Later
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave || saving}
            className="flex items-center gap-2 px-5 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save Status'}
          </button>
        </div>
      </div>
    </div>
  );
};
