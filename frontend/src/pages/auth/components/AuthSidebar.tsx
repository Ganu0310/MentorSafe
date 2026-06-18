import React from 'react';
import { Shield } from 'lucide-react';

interface AuthSidebarProps {
  role: 'USER' | 'RESPONDER';
}

export const AuthSidebar: React.FC<AuthSidebarProps> = ({ role }) => {
  return (
    <div className="hidden lg:flex flex-1 bg-navy-900 items-center justify-center p-12 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-32 right-20 w-48 h-48 rounded-full bg-success-400/30 blur-3xl" />
        <div className="absolute bottom-32 left-20 w-56 h-56 rounded-full bg-navy-400/30 blur-3xl" />
      </div>
      <div className="relative z-10 text-center max-w-md">
        <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-8">
          <Shield className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">
          {role === 'RESPONDER'
            ? 'Join as a verified responder'
            : 'Create your safety profile'}
        </h2>
        <p className="text-charcoal-300 leading-relaxed">
          {role === 'RESPONDER'
            ? 'Help women in your community by joining the verified responder network. Get verified, receive alerts, and make a difference.'
            : 'Set up your emergency contacts, configure alerts, and access verified safety resources in minutes.'}
        </p>
      </div>
    </div>
  );
};
