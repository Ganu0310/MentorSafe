import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AuthSidebar } from './components/AuthSidebar';
import { RegisterForm } from './components/RegisterForm';

// Helper function to safely extract and sanitize the initial role parameter from the URL
const sanitizeRole = (roleParam: string | null): 'USER' | 'RESPONDER' => {
  return roleParam === 'responder' ? 'RESPONDER' : 'USER';
};

const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRole = sanitizeRole(searchParams.get('role'));
  const [role, setRole] = useState<'USER' | 'RESPONDER'>(initialRole);

  return (
    <div className="min-h-screen bg-surface-50 flex">
      {/* Left - Decorative Sidebar */}
      <AuthSidebar role={role} />

      {/* Right - Form */}
      <RegisterForm role={role} setRole={setRole} />
    </div>
  );
};

export default RegisterPage;
