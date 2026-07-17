import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { CreditCard, Save } from 'lucide-react';

interface BillingInformationProps {
  profileId: string;
  billingInfo: any;
  onUpdate: (billingInfo: any) => void;
}

export const BillingInformationSection: React.FC<BillingInformationProps> = ({
  profileId,
  billingInfo,
  onUpdate
}) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    cardholderName: '',
    billingAddress: '',
    billingCity: '',
    billingState: '',
    billingZip: '',
    billingCountry: '',
    preferredPaymentMethod: 'card',
    ...billingInfo
  });

  useEffect(() => {
    if (billingInfo) {
      setFormData({
        cardholderName: billingInfo.cardholderName || '',
        billingAddress: billingInfo.billingAddress || '',
        billingCity: billingInfo.billingCity || '',
        billingState: billingInfo.billingState || '',
        billingZip: billingInfo.billingZip || '',
        billingCountry: billingInfo.billingCountry || '',
        preferredPaymentMethod: billingInfo.preferredPaymentMethod || 'card'
      });
    }
  }, [billingInfo]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          billing_information: formData
        })
        .eq('id', profileId);

      if (error) throw error;
      
      onUpdate(formData);
      toast.success('Billing information updated successfully');
    } catch (error) {
      console.error('Error updating billing information:', error);
      toast.error('Failed to update billing information');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
      <h3 className="text-lg font-semibold mb-6 flex items-center">
        <CreditCard className="h-5 w-5 mr-2 text-green-600" />
        Billing Information
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Preferred Payment Method
            </label>
            <div className="flex space-x-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="preferredPaymentMethod"
                  value="card"
                  checked={formData.preferredPaymentMethod === 'card'}
                  onChange={handleChange}
                  className="mr-2"
                />
                Credit/Debit Card
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="preferredPaymentMethod"
                  value="bank"
                  checked={formData.preferredPaymentMethod === 'bank'}
                  onChange={handleChange}
                  className="mr-2"
                />
                Bank Transfer
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="preferredPaymentMethod"
                  value="mobile"
                  checked={formData.preferredPaymentMethod === 'mobile'}
                  onChange={handleChange}
                  className="mr-2"
                />
                Mobile Money
              </label>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cardholder Name
            </label>
            <input
              type="text"
              name="cardholderName"
              value={formData.cardholderName}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Name as it appears on card"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Billing Address
            </label>
            <input
              type="text"
              name="billingAddress"
              value={formData.billingAddress}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Street address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              City
            </label>
            <input
              type="text"
              name="billingCity"
              value={formData.billingCity}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="City"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              State/Province
            </label>
            <input
              type="text"
              name="billingState"
              value={formData.billingState}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="State/Province"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Postal/Zip Code
            </label>
            <input
              type="text"
              name="billingZip"
              value={formData.billingZip}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Postal/Zip code"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Country
            </label>
            <input
              type="text"
              name="billingCountry"
              value={formData.billingCountry}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Country"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
          >
            <Save className="h-4 w-4 mr-2" />
            {loading ? 'Saving...' : 'Save Billing Information'}
          </button>
        </div>
      </form>
    </div>
  );
};