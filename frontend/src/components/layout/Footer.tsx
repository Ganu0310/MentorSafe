import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Heart, ExternalLink } from 'lucide-react';
import { APP_NAME, EMERGENCY_DISCLAIMER, EMERGENCY_NUMBERS } from '@/utils/constants';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-charcoal-900 text-charcoal-300" id="resources">
      {/* Emergency Banner */}
      <div className="bg-emergency-600 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-2 text-white text-sm text-center">
          <span className="font-semibold">Emergency?</span>
          <span>
            Call {EMERGENCY_NUMBERS.EMERGENCY} (Emergency) · {EMERGENCY_NUMBERS.WOMEN_HELPLINE} (Women Helpline) · {EMERGENCY_NUMBERS.POLICE} (Police)
          </span>
        </div>
      </div>

      <div className="section-container py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4 group">
              <div className="w-9 h-9 bg-white/10 rounded-lg flex items-center justify-center group-hover:bg-white/15 transition-colors">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">{APP_NAME}</span>
            </Link>
            <p className="text-sm text-charcoal-400 leading-relaxed max-w-xs">
              A safety coordination platform for women, trusted contacts, verified responders, and support teams.
            </p>
          </div>

          {/* Platform */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Platform</h4>
            <ul className="space-y-2.5">
              {[
                { label: 'Features', href: '#features' },
                { label: 'How It Works', href: '#how-it-works' },
                { label: 'Safety Network', href: '#safety-network' },
                { label: 'Join as Responder', href: '/register?role=responder' },
              ].map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="text-sm text-charcoal-400 hover:text-white transition-colors">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Support</h4>
            <ul className="space-y-2.5">
              {[
                { label: 'Help Center', href: '#' },
                { label: 'Safety Guidelines', href: '#' },
                { label: 'Privacy Policy', href: '#' },
                { label: 'Terms of Service', href: '#' },
              ].map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="text-sm text-charcoal-400 hover:text-white transition-colors">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Emergency Resources */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Emergency Numbers</h4>
            <ul className="space-y-2.5">
              <li className="text-sm">
                <span className="text-charcoal-400">Emergency: </span>
                <a href="tel:112" className="text-white font-semibold hover:text-emergency-300 transition-colors">{EMERGENCY_NUMBERS.EMERGENCY}</a>
              </li>
              <li className="text-sm">
                <span className="text-charcoal-400">Women Helpline: </span>
                <a href="tel:181" className="text-white font-semibold hover:text-emergency-300 transition-colors">{EMERGENCY_NUMBERS.WOMEN_HELPLINE}</a>
              </li>
              <li className="text-sm">
                <span className="text-charcoal-400">Police: </span>
                <a href="tel:100" className="text-white font-semibold hover:text-emergency-300 transition-colors">{EMERGENCY_NUMBERS.POLICE}</a>
              </li>
              <li className="text-sm">
                <span className="text-charcoal-400">Ambulance: </span>
                <a href="tel:108" className="text-white font-semibold hover:text-emergency-300 transition-colors">{EMERGENCY_NUMBERS.AMBULANCE}</a>
              </li>
            </ul>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-10 pt-8 border-t border-charcoal-800">
          <div className="flex items-start gap-2 mb-6 p-4 bg-charcoal-800/50 rounded-card">
            <AlertIcon className="w-4 h-4 text-warning-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-charcoal-400 leading-relaxed">
              <span className="font-semibold text-charcoal-300">Important Disclaimer:</span>{' '}
              {EMERGENCY_DISCLAIMER}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-charcoal-500">
              © {currentYear} {APP_NAME}. All rights reserved.
            </p>
            <div className="flex items-center gap-1 text-xs text-charcoal-500">
              <span>Built with</span>
              <Heart className="w-3 h-3 text-emergency-500 fill-current" />
              <span>for safety</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

// Simple alert icon to avoid import from the same lucide set causing confusion
const AlertIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);
