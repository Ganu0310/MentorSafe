import React from 'react';
import { Link } from 'react-router-dom';
import { m } from 'framer-motion';
import { Home, ArrowLeft, Shield } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-4">
      <m.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md"
      >
        <div className="w-16 h-16 bg-navy-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Shield className="w-8 h-8 text-navy-600" />
        </div>
        <h1 className="text-6xl font-bold text-charcoal-900 mb-2">404</h1>
        <h2 className="text-xl font-semibold text-charcoal-700 mb-3">Page not found</h2>
        <p className="text-charcoal-500 mb-8">
          The page you're looking for doesn't exist or has been moved. Let's get you back to safety.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="secondary"
            onClick={() => window.history.back()}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
          >
            Go Back
          </Button>
          <Link to="/">
            <Button leftIcon={<Home className="w-4 h-4" />}>
              Home
            </Button>
          </Link>
        </div>
      </m.div>
    </div>
  );
};

export default NotFoundPage;
