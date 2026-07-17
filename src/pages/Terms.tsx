import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const Terms = () => {
  const location = useLocation();
  const termsRef = useRef<HTMLDivElement>(null);
  const privacyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Handle hash navigation
    const hash = location.hash.slice(1);
    if (hash === 'terms' && termsRef.current) {
      termsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (hash === 'privacy' && privacyRef.current) {
      privacyRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Terms and Conditions Section */}
      <div ref={termsRef} className="mb-16 pt-16 -mt-16" id="terms">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Terms and Conditions</h1>
        
        <div className="prose prose-green max-w-none">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">1. Acceptance of Terms</h2>
          <p className="mb-6">
            By accessing and using this website, you accept and agree to be bound by the terms and provision of this agreement.
          </p>

          <h2 className="text-2xl font-semibold text-gray-800 mb-4">2. Use License</h2>
          <p className="mb-6">
            Permission is granted to temporarily download one copy of the materials (information or software) on MedicsHelp's website for personal, non-commercial transitory viewing only.
          </p>

          <h2 className="text-2xl font-semibold text-gray-800 mb-4">3. Healthcare Services</h2>
          <p className="mb-6">
            The healthcare services provided through this platform are subject to professional medical standards and regulations. Users must provide accurate information and follow prescribed treatments.
          </p>

          <h2 className="text-2xl font-semibold text-gray-800 mb-4">4. User Responsibilities</h2>
          <ul className="list-disc pl-6 mb-6">
            <li className="mb-2">Provide accurate and complete information</li>
            <li className="mb-2">Maintain the confidentiality of your account</li>
            <li className="mb-2">Comply with all applicable laws and regulations</li>
            <li>Use the services responsibly and ethically</li>
          </ul>

          <h2 className="text-2xl font-semibold text-gray-800 mb-4">5. Disclaimer</h2>
          <p className="mb-6">
            The materials on MedicsHelp's website are provided on an 'as is' basis. MedicsHelp makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.
          </p>
        </div>
      </div>

      {/* Privacy Policy Section */}
      <div ref={privacyRef} className="mb-16 pt-16 -mt-16" id="privacy">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Privacy Policy</h1>
        
        <div className="prose prose-green max-w-none">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">1. Information Collection</h2>
          <p className="mb-6">
            We collect information that you provide directly to us, including but not limited to:
          </p>
          <ul className="list-disc pl-6 mb-6">
            <li className="mb-2">Personal identification information</li>
            <li className="mb-2">Medical history and health information</li>
            <li className="mb-2">Payment and insurance information</li>
            <li>Communication preferences</li>
          </ul>

          <h2 className="text-2xl font-semibold text-gray-800 mb-4">2. Use of Information</h2>
          <p className="mb-6">
            We use the information we collect to:
          </p>
          <ul className="list-disc pl-6 mb-6">
            <li className="mb-2">Provide and maintain our services</li>
            <li className="mb-2">Process your transactions</li>
            <li className="mb-2">Send you important information</li>
            <li>Improve our services</li>
          </ul>

          <h2 className="text-2xl font-semibold text-gray-800 mb-4">3. Information Protection</h2>
          <p className="mb-6">
            We implement appropriate data collection, storage and processing practices and security measures to protect against unauthorized access, alteration, disclosure or destruction of your personal information, username, password, transaction information and data stored on our site.
          </p>

          <h2 className="text-2xl font-semibold text-gray-800 mb-4">4. Information Sharing</h2>
          <p className="mb-6">
            We do not sell, trade, or rent users' personal identification information to others. We may share generic aggregated demographic information not linked to any personal identification information regarding visitors and users with our business partners, trusted affiliates and advertisers.
          </p>

          <h2 className="text-2xl font-semibold text-gray-800 mb-4">5. Third-party Websites</h2>
          <p className="mb-6">
            Users may find advertising or other content on our Site that link to the sites and services of our partners, suppliers, advertisers, sponsors, licensors and other third parties. We do not control the content or links that appear on these sites and are not responsible for the practices employed by websites linked to or from our Site.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Terms;