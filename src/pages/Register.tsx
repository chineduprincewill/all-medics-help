import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { Eye, EyeOff } from 'lucide-react';

const Register = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [fullName, setFullName] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateName = (name: string, field: string): boolean => {
    if (!name.trim()) {
      toast.error(`${field} is required`);
      return false;
    }
    if (name.length < 2) {
      toast.error(`${field} must be at least 2 characters long`);
      return false;
    }
    if (!/^[A-Za-z\-\s]+$/.test(name)) {
      toast.error(`${field} can only contain letters, hyphens, and spaces`);
      return false;
    }
    if (name.length > 250) {
      toast.error(`${field} must be less than 250 characters`);
      return false;
    }
    return true;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!role) {
      toast.error('Please select your role');
      return;
    }

    let isValid = true;
    if (role === 'customer') {
      isValid = validateName(firstName, 'First Name') && validateName(lastName, 'Last Name');
    } else {
      isValid = validateName(fullName, 'Full Name');
    }

    if (!isValid) return;

    if (!termsAccepted) {
      toast.error('Please accept the Terms and Conditions');
      return;
    }

    try {
      setLoading(true);

      const finalFullName = role === 'customer' ? `${firstName} ${lastName}`.trim() : fullName.trim();
      const userFirstName = role === 'customer' ? firstName : finalFullName;
      const userLastName = role === 'customer' ? lastName : '';

      // Create the auth user with all necessary metadata
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role: role,
            full_name: finalFullName,
            first_name: userFirstName,
            last_name: userLastName,
            terms_accepted: termsAccepted,
            terms_accepted_at: new Date().toISOString(),
            email_verified: false,
            account_status: 'active',
            verification_status: 'pending'
          }
        }
      });

      if (signUpError) {
        if (signUpError.message.includes('User already registered')) {
          toast.error('An account with this email already exists. Please sign in instead.');
          navigate('/login');
          return;
        }
        throw signUpError;
      }

      if (!authData?.user) {
        throw new Error('Registration failed. Please try again.');
      }

      toast.success('Account created successfully! Please check your email to verify your account.');
      navigate('/login');

    } catch (error) {
      console.error('Registration error:', error);

      let errorMessage = 'Failed to create account. Please try again later.';

      if (error instanceof Error) {
        if (error.message.includes('Database error')) {
          errorMessage = 'We\'re experiencing technical difficulties. Please try again in a few minutes.';
        } else if (error.message.includes('Failed to fetch') || error.message.includes('Network')) {
          errorMessage = 'Network error. Please check your connection and try again.';
        } else if (error.message.includes('AbortError') || error.message.includes('timeout')) {
          errorMessage = 'Request timed out. Please try again.';
        } else if (error.message.includes('already registered')) {
          errorMessage = 'An account with this email already exists. Please sign in instead.';
        } else {
          errorMessage = error.message;
        }
      }

      toast.error(errorMessage);
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  const handleTermsClick = () => {
    sessionStorage.setItem('registrationData', JSON.stringify({
      email,
      role,
      firstName,
      lastName,
      fullName,
      termsAccepted
    }));
    window.open('/terms#terms', '_blank');
  };

  useEffect(() => {
    const savedData = sessionStorage.getItem('registrationData');
    if (savedData) {
      const data = JSON.parse(savedData);
      setEmail(data.email || '');
      setRole(data.role || '');
      setFirstName(data.firstName || '');
      setLastName(data.lastName || '');
      setFullName(data.fullName || '');
      setTermsAccepted(data.termsAccepted || false);
      sessionStorage.removeItem('registrationData');
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Create your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Or{' '}
            <Link to="/login" className="font-medium text-green-600 hover:text-green-500">
              sign in to your existing account
            </Link>
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleRegister}>
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="role" className="sr-only">
                Role
              </label>
              <select
                id="role"
                name="role"
                required
                className="appearance-none rounded-t-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="">Select your role</option>
                <option value="customer">Customer</option>
                <option value="healthcare">Healthcare Provider</option>
                <option value="regulator">Regulator</option>
              </select>
            </div>

            {role === 'customer' ? (
              <>
                <div>
                  <label htmlFor="firstName" className="sr-only">
                    First Name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    value={firstName}
                    placeholder="First Name"
                    onChange={(e) => setFirstName(e.target.value)}
                    className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="lastName" className="sr-only">
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    value={lastName}
                    placeholder="Last Name"
                    onChange={(e) => setLastName(e.target.value)}
                    className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
                  />
                </div>
              </>
            ) : (role === 'healthcare' || role === 'regulator') && (
              <div>
                <label htmlFor="fullName" className="sr-only">
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  placeholder="Full Name"
                  onChange={(e) => setFullName(e.target.value)}
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                placeholder="Email address"
                onChange={(e) => setEmail(e.target.value)}
                className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
              />
            </div>

            <div className="relative">
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={password}
                placeholder="Password"
                onChange={(e) => setPassword(e.target.value)}
                className="appearance-none rounded-b-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5 text-gray-400\" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5 text-gray-400\" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center">
            <input
              id="terms"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
            />
            <label htmlFor="terms" className="ml-2 block text-sm text-gray-900">
              I accept the{' '}
              <button
                type="button"
                onClick={handleTermsClick}
                className="text-green-600 hover:text-green-500 underline"
              >
                Terms and Conditions
              </button>
            </label>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;