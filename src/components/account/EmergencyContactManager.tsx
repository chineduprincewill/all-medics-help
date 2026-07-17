import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { AlertTriangle, Plus, Trash2, Edit } from 'lucide-react';

interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone_number: string;
  email: string;
  address: string;
  is_primary: boolean;
}

interface EmergencyContactManagerProps {
  profileId: string;
}

export const EmergencyContactManager: React.FC<EmergencyContactManagerProps> = ({ profileId }) => {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [newContact, setNewContact] = useState({
    name: '',
    relationship: '',
    phone_number: '',
    email: '',
    address: ''
  });

  useEffect(() => {
    fetchContacts();
  }, [profileId]);

  const fetchContacts = async () => {
    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .select('*')
        .eq('profile_id', profileId)
        .order('is_primary', { ascending: false });

      if (error) throw error;
      setContacts(data || []);
    } catch (error) {
      console.error('Error fetching emergency contacts:', error);
      toast.error('Failed to load emergency contacts');
    } finally {
      setLoading(false);
    }
  };

  const addContact = async () => {
    if (!newContact.name.trim() || !newContact.relationship.trim() || !newContact.phone_number.trim()) {
      toast.error('Name, relationship, and phone number are required');
      return;
    }

    try {
      const { error } = await supabase
        .from('emergency_contacts')
        .insert([{
          profile_id: profileId,
          ...newContact,
          is_primary: contacts.length === 0
        }]);

      if (error) throw error;
      
      setNewContact({
        name: '',
        relationship: '',
        phone_number: '',
        email: '',
        address: ''
      });
      await fetchContacts();
      toast.success('Emergency contact added');
    } catch (error) {
      console.error('Error adding emergency contact:', error);
      toast.error('Failed to add emergency contact');
    }
  };

  const removeContact = async (id: string) => {
    try {
      const { error } = await supabase
        .from('emergency_contacts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      await fetchContacts();
      toast.success('Emergency contact removed');
    } catch (error) {
      console.error('Error removing emergency contact:', error);
      toast.error('Failed to remove emergency contact');
    }
  };

  const setPrimary = async (id: string) => {
    try {
      // First, set all to non-primary
      await supabase
        .from('emergency_contacts')
        .update({ is_primary: false })
        .eq('profile_id', profileId);

      // Then set the selected one as primary
      const { error } = await supabase
        .from('emergency_contacts')
        .update({ is_primary: true })
        .eq('id', id);

      if (error) throw error;
      
      await fetchContacts();
      toast.success('Primary emergency contact updated');
    } catch (error) {
      console.error('Error setting primary contact:', error);
      toast.error('Failed to update primary contact');
    }
  };

  if (loading) {
    return (
      <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-2">
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
      <h3 className="text-lg font-semibold mb-6 flex items-center">
        <AlertTriangle className="h-5 w-5 mr-2 text-green-600" />
        Emergency Contacts
      </h3>

      {/* Existing Contacts */}
      <div className="space-y-4 mb-6">
        {contacts.map((contact) => (
          <div key={contact.id} className="border rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <h4 className="font-medium">{contact.name}</h4>
                  <span className="text-sm text-gray-500">({contact.relationship})</span>
                  {contact.is_primary && (
                    <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full">
                      Primary
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  <p><strong>Phone:</strong> {contact.phone_number}</p>
                  {contact.email && <p><strong>Email:</strong> {contact.email}</p>}
                  {contact.address && <p><strong>Address:</strong> {contact.address}</p>}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {!contact.is_primary && (
                  <button
                    onClick={() => setPrimary(contact.id)}
                    className="text-sm text-green-600 hover:text-green-700"
                  >
                    Set Primary
                  </button>
                )}
                <button
                  onClick={() => removeContact(contact.id)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add New Contact */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Add Emergency Contact</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Name *
            </label>
            <input
              type="text"
              value={newContact.name}
              onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Contact name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Relationship *
            </label>
            <input
              type="text"
              value={newContact.relationship}
              onChange={(e) => setNewContact({ ...newContact, relationship: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g., Spouse, Parent, Sibling"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number *
            </label>
            <input
              type="tel"
              value={newContact.phone_number}
              onChange={(e) => setNewContact({ ...newContact, phone_number: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Phone number"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={newContact.email}
              onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Email address"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address
            </label>
            <input
              type="text"
              value={newContact.address}
              onChange={(e) => setNewContact({ ...newContact, address: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Full address"
            />
          </div>
        </div>
        <div className="mt-4">
          <button
            onClick={addContact}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </button>
        </div>
      </div>
    </div>
  );
};