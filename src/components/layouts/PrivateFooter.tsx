import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export const PrivateFooter: React.FC = () => {
  const { user } = useAuthStore();
  const role = user?.user_metadata?.role;

  return (
    <footer className="bg-white mt-12">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Quick Links</h3>
            <ul className="mt-4 space-y-4">
              {role === 'customer' && (
                <li><Link to="/personal-account" className="text-base text-gray-500 hover:text-gray-900">Dashboard</Link></li>
              )}
              {role === 'healthcare' && (
                <li><Link to="/healthcare-portal" className="text-base text-gray-500 hover:text-gray-900">Dashboard</Link></li>
              )}
              <li><Link to="/marketplace" className="text-base text-gray-500 hover:text-gray-900">Marketplace</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Support</h3>
            <ul className="mt-4 space-y-4">
              <li><Link to="/support" className="text-base text-gray-500 hover:text-gray-900">Help Center</Link></li>
              <li><Link to="/account" className="text-base text-gray-500 hover:text-gray-900">Account Settings</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Legal</h3>
            <ul className="mt-4 space-y-4">
              <li><Link to="/terms#privacy" className="text-base text-gray-500 hover:text-gray-900">Privacy</Link></li>
              <li><Link to="/terms#terms" className="text-base text-gray-500 hover:text-gray-900">Terms</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Resources</h3>
            <ul className="mt-4 space-y-4">
              <li><Link to="/faq" className="text-base text-gray-500 hover:text-gray-900">FAQ</Link></li>
              <li><Link to="/contact" className="text-base text-gray-500 hover:text-gray-900">Contact</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-gray-200 pt-8">
          <p className="text-base text-gray-400 text-center">&copy; 2024 MedicsHelp Technologies. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};