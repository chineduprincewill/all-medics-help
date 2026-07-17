import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Phone, Plus, Trash2, CheckCircle } from 'lucide-react';

interface PhoneNumber {
  id: string;
  phone_number: string;
  type: string;
  is_primary: boolean;
  is_verified: boolean;
}

interface PhoneNumberManagerProps {
  profileId: string;
}

export const PhoneNumberManager: React.FC<PhoneNumberManagerProps> = ({ profileId }) => {
  const [phoneNumbers, setPhoneNumbers] = useState<PhoneNumber[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPhone, setNewPhone] = useState({ phone_number: '', type: 'mobile' });

  useEffect(() => {
    fetchPhoneNumbers();
  }, [profileId]);

  const fetchPhoneNumbers = async () => {
    try {
      const { data, error } = await supabase
        .from('phone_numbers')
        .select('*')
        .eq('profile_id', profileId)
        .order('is_primary', { ascending: false });

      if (error) throw error;
      setPhoneNumbers(data || []);
    } catch (error) {
      console.error('Error fetching phone numbers:', error);
      toast.error('Failed to load phone numbers');
    } finally {
      setLoading(false);
    }
  };

  const addPhoneNumber = async () => {
    if (!newPhone.phone_number.trim()) return;

    try {
      const { error } = await supabase
        .from('phone_numbers')
        .insert([{
          profile_id: profileId,
          phone_number: newPhone.phone_number,
          type: newPhone.type,
          is_primary: phoneNumbers.length === 0,
          is_verified: true
        }]);

      if (error) throw error;

      setNewPhone({ phone_number: '', type: 'mobile' });
      await fetchPhoneNumbers();
      toast.success('Phone number added');
    } catch (error) {
      console.error('Error adding phone number:', error);
      toast.error('Failed to add phone number');
    }
  };

  const removePhoneNumber = async (id: string) => {
    try {
      const { error } = await supabase
        .from('phone_numbers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      await fetchPhoneNumbers();
      toast.success('Phone number removed');
    } catch (error) {
      console.error('Error removing phone number:', error);
      toast.error('Failed to remove phone number');
    }
  };

  const setPrimary = async (id: string) => {
    try {
      // First, set all to non-primary
      await supabase
        .from('phone_numbers')
        .update({ is_primary: false })
        .eq('profile_id', profileId);

      // Then set the selected one as primary
      const { error } = await supabase
        .from('phone_numbers')
        .update({ is_primary: true })
        .eq('id', id);

      if (error) throw error;
      
      await fetchPhoneNumbers();
      toast.success('Primary phone number updated');
    } catch (error) {
      console.error('Error setting primary phone:', error);
      toast.error('Failed to update primary phone');
    }
  };

  if (loading) {
    return (
      <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-2">
            <div className="h-10 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
      <h3 className="text-lg font-semibold mb-6 flex items-center">
        <Phone className="h-5 w-5 mr-2 text-green-600" />
        Phone Numbers
      </h3>

      {/* Existing Phone Numbers */}
      <div className="space-y-3 mb-6">
        {phoneNumbers.map((phone) => (
          <div key={phone.id} className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <span className="font-medium">{phone.phone_number}</span>
                <span className="text-sm text-gray-500 capitalize">({phone.type})</span>
                {phone.is_primary && (
                  <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                    Primary
                  </span>
                )}
                {phone.is_verified && (
                  <CheckCircle className="h-4 w-4 text-green-600" title="Verified" />
                )}
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {!phone.is_primary && (
                <button
                  onClick={() => setPrimary(phone.id)}
                  className="text-sm text-green-600 hover:text-green-700"
                >
                  Set Primary
                </button>
              )}
              <button
                onClick={() => removePhoneNumber(phone.id)}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add New Phone Number */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Add Phone Number</h4>
        <div className="flex space-x-2">
          <input
            type="tel"
            value={newPhone.phone_number}
            onChange={(e) => setNewPhone({ ...newPhone, phone_number: e.target.value })}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            placeholder="Enter phone number"
          />
          <select
            value={newPhone.type}
            onChange={(e) => setNewPhone({ ...newPhone, type: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
          >
            <option value="mobile">Mobile</option>
            <option value="home">Home</option>
            <option value="work">Work</option>
            <option value="fax">Fax</option>
          </select>
          <button
            onClick={addPhoneNumber}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};