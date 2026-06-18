import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import { Shield, Mail, Lock, Eye, EyeOff, User, Phone, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { APP_NAME } from '@/utils/constants';
import type { ResponderType } from '@/types';

interface RegisterFormProps {
  role: 'USER' | 'RESPONDER';
  setRole: (role: 'USER' | 'RESPONDER') => void;
}

// Helper validation function outside the component to keep its body size small
const validateRegisterForm = (data: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  role: 'USER' | 'RESPONDER';
  responderType: string;
  codeOfConductAccepted: boolean;
}): string | null => {
  const { fullName, email, phone, password, confirmPassword, role, responderType, codeOfConductAccepted } = data;
  
  if (!fullName || !email || !password) {
    return 'Please fill in all required fields';
  }

  if (password.length < 10) {
    return 'Password must be at least 10 characters';
  }

  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
  }

  if (password !== confirmPassword) {
    return 'Passwords do not match';
  }

  if (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) {
    return 'Phone number must use E.164 format (e.g. +918669075817)';
  }

  if (role === 'RESPONDER') {
    if (!responderType) {
      return 'Please select a responder type';
    }
    if (!codeOfConductAccepted) {
      return 'Please accept the Responder Code of Conduct';
    }
  }

  return null;
};

export const RegisterForm: React.FC<RegisterFormProps> = ({ role, setRole }) => {
  const navigate = useNavigate();
  const { register, isLoading } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Responder specific fields
  const [responderType, setResponderType] = useState<ResponderType | ''>('');
  const [organizationName, setOrganizationName] = useState('');
  const [serviceCity, setServiceCity] = useState('');
  const [codeOfConductAccepted, setCodeOfConductAccepted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const valError = validateRegisterForm({
      fullName,
      email,
      phone,
      password,
      confirmPassword,
      role,
      responderType,
      codeOfConductAccepted,
    });

    if (valError) {
      setError(valError);
      return;
    }

    try {
      await register(
        fullName,
        email,
        password,
        phone || undefined,
        role,
        role === 'RESPONDER' ? responderType as ResponderType : undefined,
        role === 'RESPONDER' ? organizationName || undefined : undefined,
        role === 'RESPONDER' ? serviceCity || undefined : undefined,
        role === 'RESPONDER' ? codeOfConductAccepted : undefined
      );
      navigate(role === 'RESPONDER' ? '/responder' : '/dashboard', { replace: true });
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { message?: string; errors?: Array<{ field: string; message: string }> } } };
        const validationErrors = axiosErr.response?.data?.errors;
        if (validationErrors && validationErrors.length > 0) {
          setError(validationErrors.map(e => `${e.field}: ${e.message}`).join(', '));
        } else {
          setError(axiosErr.response?.data?.message || 'Registration failed');
        }
      } else {
        setError('Registration failed. Please try again.');
      }
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 sm:p-8 overflow-y-auto">
      <m.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md py-8"
      >
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 mb-8 group">
          <div className="w-9 h-9 bg-navy-900 rounded-lg flex items-center justify-center group-hover:bg-navy-800 transition-colors">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-charcoal-900 tracking-tight">{APP_NAME}</span>
        </Link>

        <h1 className="text-2xl sm:text-3xl font-bold text-charcoal-900 mb-2">
          Create your account
        </h1>
        <p className="text-charcoal-500 mb-6">
          Start your safety journey in a few minutes.
        </p>

        {/* Role Toggle */}
        <div className="flex bg-surface-100 rounded-button p-1 mb-6">
          <button
            type="button"
            onClick={() => setRole('USER')}
            className={`flex-1 py-2.5 text-sm font-medium rounded-[10px] transition-all ${
              role === 'USER'
                ? 'bg-white text-charcoal-900 shadow-sm'
                : 'text-charcoal-500 hover:text-charcoal-700'
            }`}
          >
            User
          </button>
          <button
            type="button"
            onClick={() => setRole('RESPONDER')}
            className={`flex-1 py-2.5 text-sm font-medium rounded-[10px] transition-all ${
              role === 'RESPONDER'
                ? 'bg-white text-charcoal-900 shadow-sm'
                : 'text-charcoal-500 hover:text-charcoal-700'
            }`}
          >
            Responder
          </button>
        </div>

        {error && (
          <m.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-3 bg-emergency-50 border border-emergency-200 rounded-button text-sm text-emergency-700"
            role="alert"
          >
            {error}
          </m.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
            leftIcon={<User className="w-4 h-4" />}
            autoComplete="name"
            required
          />

          <Input
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            leftIcon={<Mail className="w-4 h-4" />}
            autoComplete="email"
            required
          />

          <Input
            label="Phone number"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 XXXXX XXXXX"
            leftIcon={<Phone className="w-4 h-4" />}
            hint="Optional but recommended for SMS alerts"
            autoComplete="tel"
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            leftIcon={<Lock className="w-4 h-4" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-charcoal-400 hover:text-charcoal-600 transition-colors"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
            autoComplete="new-password"
            required
          />

          <Input
            label="Confirm password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            leftIcon={<Lock className="w-4 h-4" />}
            autoComplete="new-password"
            required
          />

          {role === 'RESPONDER' && (
            <m.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-4 pt-2 border-t border-charcoal-100"
            >
              <div>
                <label htmlFor="responderType" className="input-label">
                  Responder Type <span className="text-emergency-500">*</span>
                </label>
                <select
                  id="responderType"
                  value={responderType}
                  onChange={(e) => setResponderType(e.target.value as ResponderType)}
                  className="input w-full"
                  required
                >
                  <option value="" disabled>Select responder type</option>
                  <option value="VOLUNTEER">Volunteer</option>
                  <option value="NGO">NGO member</option>
                  <option value="CAMPUS_SECURITY">Campus Security</option>
                  <option value="CORPORATE_SECURITY">Corporate Security</option>
                  <option value="COMMUNITY_TEAM">Community Safety Team</option>
                </select>
              </div>

              <Input
                label="Organization / Affiliation"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g. Red Cross, Campus Guard"
                hint="Optional. Organization you represent."
              />

              <Input
                label="Service City"
                value={serviceCity}
                onChange={(e) => setServiceCity(e.target.value)}
                placeholder="e.g. Mumbai, New York"
                hint="Optional. Main city you cover."
              />

              <label className="flex items-start gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={codeOfConductAccepted}
                  onChange={(e) => setCodeOfConductAccepted(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-charcoal-300 text-navy-600 focus:ring-navy-500"
                  required
                />
                <span className="text-sm text-charcoal-500">
                  I agree to the{' '}
                  <a href="#" className="text-navy-600 hover:underline">Responder Code of Conduct</a>
                  {' '}and promise to act responsibly in assisting women in emergency situations.
                </span>
              </label>
            </m.div>
          )}

          <label className="flex items-start gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-charcoal-300 text-navy-600 focus:ring-navy-500"
            />
            <span className="text-sm text-charcoal-500">
              I agree to the{' '}
              <a href="#" className="text-navy-600 hover:underline">Terms of Service</a>
              {' '}and{' '}
              <a href="#" className="text-navy-600 hover:underline">Privacy Policy</a>
            </span>
          </label>

          <Button
            type="submit"
            fullWidth
            size="lg"
            isLoading={isLoading}
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="!mt-6"
          >
            {role === 'RESPONDER' ? 'Register as Responder' : 'Create Safety Profile'}
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-charcoal-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-navy-600 hover:text-navy-700">
            Sign in
          </Link>
        </p>
      </m.div>
    </div>
  );
};
