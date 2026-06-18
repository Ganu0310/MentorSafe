import React, { useEffect, useRef, useState } from 'react';
import { m, AnimatePresence, useInView } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Shield, ShieldCheck, MapPin, Users, Radio, Bell, Settings,
  ArrowRight, CheckCircle, Clock, Phone, Lock, Eye, UserCheck,
  ChevronDown, ChevronUp, Zap, Heart, Globe, AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { APP_NAME, EMERGENCY_DISCLAIMER } from '@/utils/constants';

// ===== ANIMATED BACKGROUND CANVAS =====
const HeroBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    const particles: Array<{
      x: number; y: number;
      vx: number; vy: number;
      radius: number; opacity: number;
    }> = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    const initParticles = () => {
      const count = Math.min(60, Math.floor((canvas.offsetWidth * canvas.offsetHeight) / 15000));
      particles.length = 0;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.offsetWidth,
          y: Math.random() * canvas.offsetHeight,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          radius: Math.random() * 2 + 1,
          opacity: Math.random() * 0.3 + 0.1,
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(15, 23, 42, ${0.04 * (1 - dist / 150)})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw particles
      for (const p of particles) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(15, 23, 42, ${p.opacity})`;
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > canvas.offsetWidth) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.offsetHeight) p.vy *= -1;
      }

      animationId = requestAnimationFrame(draw);
    };

    resize();
    initParticles();
    draw();

    window.addEventListener('resize', () => { resize(); initParticles(); });
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
};

// ===== FADE-IN WRAPPER =====
const FadeInSection: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className, delay = 0 }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <m.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </m.div>
  );
};

// ===== LANDING PAGE =====
const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="overflow-hidden">
      {/* ====== HERO SECTION ====== */}
      <section className="relative min-h-screen flex items-center bg-gradient-to-b from-surface-50 to-surface-100 pt-24">
        <HeroBackground />
        
        <div className="section-container relative z-10 py-20 sm:py-24">
          <div className="max-w-4xl mx-auto text-center">
            <m.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Badge variant="navy" dot className="mb-6">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Safety Network
              </Badge>
            </m.div>

            <m.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-charcoal-900 tracking-tight leading-[1.1] mb-6"
            >
              Instant SOS, live location sharing, and{' '}
              <span className="text-gradient">verified nearby help</span>{' '}
              when safety cannot wait.
            </m.h1>

            <m.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg sm:text-xl text-charcoal-500 max-w-2xl mx-auto mb-10 leading-relaxed"
            >
              A safety coordination platform for women, trusted contacts, verified responders, and support teams.
            </m.p>

            <m.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4"
            >
              <Button
                size="lg"
                onClick={() => navigate('/register')}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Create Safety Profile
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate('/register?role=responder')}
                rightIcon={<Shield className="w-4 h-4" />}
              >
                Join as Responder
              </Button>
            </m.div>
          </div>

          {/* Scroll indicator */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-charcoal-400"
          >
            <span className="text-xs font-medium">Scroll to explore</span>
            <m.div
              animate={{ y: [0, 6, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              <ChevronDown className="w-4 h-4" />
            </m.div>
          </m.div>
        </div>
      </section>

      {/* ====== PROBLEM SECTION ====== */}
      <section className="section-padding bg-white" id="about">
        <div className="section-container">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <FadeInSection>
              <Badge variant="red" dot className="mb-4">The Problem</Badge>
              <h2 className="text-3xl sm:text-4xl font-bold text-charcoal-900 mb-6">
                When every second counts, coordination cannot be manual.
              </h2>
              <div className="space-y-4 text-charcoal-600 leading-relaxed">
                <p>
                  During emergencies, making repeated phone calls, describing locations verbally, and hoping someone is nearby costs critical time. Most existing systems lack live location sharing with trusted contacts and verified responder coordination.
                </p>
                <p>
                  MentorSafe automates the emergency coordination chain — from a single tap to notifying your trusted circle, nearby verified responders, and support teams with your live location.
                </p>
              </div>
              <Button
                variant="outline"
                className="mt-8"
                onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Learn how MentorSafe works
              </Button>
            </FadeInSection>

            <FadeInSection delay={0.2}>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-surface-50 rounded-card-lg p-6 flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-emergency-100 rounded-xl flex items-center justify-center mb-3">
                    <Clock className="w-6 h-6 text-emergency-600" />
                  </div>
                  <p className="text-2xl font-bold text-charcoal-900">7+ min</p>
                  <p className="text-xs text-charcoal-500 mt-1">Average delay in manual emergency coordination</p>
                </div>
                <div className="bg-surface-50 rounded-card-lg p-6 flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-warning-100 rounded-xl flex items-center justify-center mb-3">
                    <Phone className="w-6 h-6 text-warning-600" />
                  </div>
                  <p className="text-2xl font-bold text-charcoal-900">5+ calls</p>
                  <p className="text-xs text-charcoal-500 mt-1">Typically made to notify family and seek help</p>
                </div>
                <div className="bg-surface-50 rounded-card-lg p-6 flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-navy-100 rounded-xl flex items-center justify-center mb-3">
                    <MapPin className="w-6 h-6 text-navy-600" />
                  </div>
                  <p className="text-2xl font-bold text-charcoal-900">83%</p>
                  <p className="text-xs text-charcoal-500 mt-1">Cannot share accurate location during stress</p>
                </div>
                <div className="bg-surface-50 rounded-card-lg p-6 flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-success-100 rounded-xl flex items-center justify-center mb-3">
                    <Zap className="w-6 h-6 text-success-600" />
                  </div>
                  <p className="text-2xl font-bold text-charcoal-900">&lt;10s</p>
                  <p className="text-xs text-charcoal-500 mt-1">MentorSafe SOS trigger to notification delivery</p>
                </div>
              </div>
            </FadeInSection>
          </div>
        </div>
      </section>

      {/* ====== FEATURES GRID ====== */}
      <section className="section-padding bg-surface-50" id="features">
        <div className="section-container">
          <FadeInSection className="text-center mb-12 sm:mb-16">
            <Badge variant="navy" dot className="mb-4">Core Safety Modules</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-charcoal-900 mb-4">
              Everything you need for emergency coordination
            </h2>
            <p className="text-charcoal-500 max-w-2xl mx-auto">
              Six integrated modules that work together to create a comprehensive safety network.
            </p>
          </FadeInSection>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[
              {
                icon: Radio,
                title: 'One-Click SOS',
                description: 'Trigger an emergency alert instantly or with a 3-second hold confirmation. Works even under stress.',
                color: 'bg-emergency-100 text-emergency-600',
              },
              {
                icon: MapPin,
                title: 'Live Location Sharing',
                description: 'Automatically share your live GPS coordinates with trusted contacts and assigned responders during an active alert.',
                color: 'bg-navy-100 text-navy-600',
              },
              {
                icon: Bell,
                title: 'Trusted Contact Alerts',
                description: 'Notify your emergency contacts via SMS, email, or WhatsApp automatically when you trigger SOS.',
                color: 'bg-warning-100 text-warning-600',
              },
              {
                icon: UserCheck,
                title: 'Verified Responders',
                description: 'Connect with nearby verified volunteers, NGO workers, campus security, or community team members.',
                color: 'bg-success-100 text-success-600',
              },
              {
                icon: ShieldCheck,
                title: 'Safe Zones & Resources',
                description: 'Find nearby police stations, hospitals, helplines, and safe zones on an interactive map with verified data.',
                color: 'bg-navy-100 text-navy-600',
              },
              {
                icon: Settings,
                title: 'Admin Coordination',
                description: 'Administrators verify responders, monitor incidents, manage resources, and generate safety reports.',
                color: 'bg-charcoal-100 text-charcoal-600',
              },
            ].map((feature, i) => (
              <FadeInSection key={feature.title} delay={i * 0.1}>
                <Card hover padding="large" className="h-full group">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${feature.color} transition-transform group-hover:scale-110 duration-300`}>
                    <feature.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-charcoal-900 mb-2">{feature.title}</h3>
                  <p className="text-sm text-charcoal-500 leading-relaxed">{feature.description}</p>
                </Card>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ====== HOW IT WORKS ====== */}
      <section className="section-padding bg-white" id="how-it-works">
        <div className="section-container">
          <FadeInSection className="text-center mb-12 sm:mb-16">
            <Badge variant="navy" dot className="mb-4">How It Works</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-charcoal-900 mb-4">
              From registration to resolution in five steps
            </h2>
          </FadeInSection>

          <div className="max-w-3xl mx-auto">
            {[
              {
                step: '01',
                title: 'Create your safety profile',
                description: 'Register with your basic details. Add optional medical info, blood group, and set your default city for resource lookup.',
                icon: Users,
              },
              {
                step: '02',
                title: 'Add trusted contacts',
                description: 'Add family, friends, or mentors as emergency contacts. Set their notification channels and priority order.',
                icon: Heart,
              },
              {
                step: '03',
                title: 'Trigger SOS when needed',
                description: 'Press or hold the SOS button. Your live location, along with emergency details, is captured and shared instantly.',
                icon: Radio,
              },
              {
                step: '04',
                title: 'Responder accepts and navigates',
                description: 'Nearby verified responders receive your alert. One accepts and gets navigation to your live location.',
                icon: Shield,
              },
              {
                step: '05',
                title: 'Incident resolved and logged',
                description: 'Once safe, the incident is closed. A full timeline is stored for your records and admin review.',
                icon: CheckCircle,
              },
            ].map((item, i) => (
              <FadeInSection key={item.step} delay={i * 0.1}>
                <div className="flex gap-6 mb-8 last:mb-0">
                  {/* Timeline line */}
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full bg-navy-900 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
                      {item.step}
                    </div>
                    {i < 4 && <div className="w-px flex-1 bg-charcoal-200 mt-2" />}
                  </div>

                  <div className="pb-8">
                    <h3 className="text-lg font-semibold text-charcoal-900 mb-1">{item.title}</h3>
                    <p className="text-sm text-charcoal-500 leading-relaxed">{item.description}</p>
                  </div>
                </div>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ====== PRIVACY & VERIFICATION ====== */}
      <section className="section-padding bg-surface-50" id="safety-network">
        <div className="section-container">
          <FadeInSection className="text-center mb-12 sm:mb-16">
            <Badge variant="green" dot className="mb-4">Privacy & Trust</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-charcoal-900 mb-4">
              Built on verification, not assumptions
            </h2>
            <p className="text-charcoal-500 max-w-2xl mx-auto">
              Your safety data is protected. Every responder is verified. Every action is audited.
            </p>
          </FadeInSection>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Lock,
                title: 'Location only during emergencies',
                description: 'Your location is shared only during an active alert and with authorized parties. It stops when the incident closes.',
              },
              {
                icon: UserCheck,
                title: 'Verified responders only',
                description: 'Every responder goes through admin verification before they can receive emergency alerts or user locations.',
              },
              {
                icon: Eye,
                title: 'Full audit trail',
                description: 'Every action — from alert creation to closure — is logged with timestamps, actors, and outcomes.',
              },
              {
                icon: Shield,
                title: 'Consent-based sharing',
                description: 'You control what gets shared: location, contact details, medical notes. All configurable in your settings.',
              },
              {
                icon: Globe,
                title: 'Sourced safety data',
                description: 'All safety resources include source URL, publisher, and verification date. No unverified data is shown as trusted.',
              },
              {
                icon: AlertTriangle,
                title: 'Abuse prevention',
                description: 'Hold-to-trigger confirmation, cancellation with reason logging, and abuse monitoring protect the network.',
              },
            ].map((item, i) => (
              <FadeInSection key={item.title} delay={i * 0.08}>
                <Card padding="large" hover className="h-full">
                  <item.icon className="w-5 h-5 text-navy-600 mb-4" />
                  <h3 className="text-base font-semibold text-charcoal-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-charcoal-500 leading-relaxed">{item.description}</p>
                </Card>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ====== RESPONDER CTA ====== */}
      <section className="section-padding bg-navy-900 text-white">
        <div className="section-container text-center">
          <FadeInSection>
            <Badge variant="navy" className="mb-6 !bg-white/10 !text-white">
              <Shield className="w-3.5 h-3.5" />
              Join the Safety Network
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Are you a volunteer, NGO worker, or security professional?
            </h2>
            <p className="text-charcoal-300 max-w-2xl mx-auto mb-8 leading-relaxed">
              Register as a verified responder. Get trained, get verified, and help women in your community when they need it most.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                size="lg"
                className="!bg-white !text-navy-900 hover:!bg-charcoal-100"
                onClick={() => navigate('/register?role=responder')}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Register as Responder
              </Button>
              <Button
                variant="ghost"
                size="lg"
                className="!text-charcoal-300 hover:!text-white hover:!bg-white/10"
              >
                Learn More
              </Button>
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* ====== FAQ ====== */}
      <section className="section-padding bg-white">
        <div className="section-container">
          <FadeInSection className="text-center mb-12">
            <Badge variant="gray" dot className="mb-4">FAQ</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-charcoal-900">
              Frequently asked questions
            </h2>
          </FadeInSection>

          <div className="max-w-2xl mx-auto">
            {[
              {
                q: 'Does MentorSafe replace official emergency services?',
                a: 'No. MentorSafe is a safety coordination platform. In life-threatening emergencies, always call official emergency numbers (112, 100, 181). MentorSafe complements official services by coordinating trusted contacts and verified community responders.',
              },
              {
                q: 'How are responders verified?',
                a: 'Every responder submits identity documents, agrees to a code of conduct, and is reviewed by platform administrators before they can receive emergency alerts. Unverified responders cannot access user locations.',
              },
              {
                q: 'Is my location shared all the time?',
                a: 'No. Your location is only shared during an active emergency alert and only with authorized parties (trusted contacts, assigned responders, and administrators). Location sharing stops automatically when the incident is closed.',
              },
              {
                q: 'Can I cancel an accidental SOS?',
                a: 'Yes. You can cancel an alert at any time with a reason. The cancellation is logged for audit purposes. The hold-to-trigger confirmation mode also helps prevent accidental triggers.',
              },
              {
                q: 'What happens if no responder is available?',
                a: 'Your trusted contacts are still notified. The admin dashboard shows unassigned alerts for escalation. Official emergency numbers are always displayed for direct contact.',
              },
              {
                q: 'Is this platform free?',
                a: 'The core safety features are free. MentorSafe is designed for deployment in campuses, communities, NGO networks, and corporate environments.',
              },
            ].map((faq, i) => (
              <FadeInSection key={i} delay={i * 0.05}>
                <FAQItem question={faq.q} answer={faq.a} />
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ====== FINAL CTA ====== */}
      <section className="py-20 bg-surface-50">
        <div className="section-container text-center">
          <FadeInSection>
            <h2 className="text-3xl sm:text-4xl font-bold text-charcoal-900 mb-4">
              Ready to create your safety profile?
            </h2>
            <p className="text-charcoal-500 max-w-xl mx-auto mb-8">
              Set up in minutes. Add your trusted contacts. Know that help is nearby when you need it.
            </p>
            <Button
              size="lg"
              onClick={() => navigate('/register')}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Get Started for Free
            </Button>
          </FadeInSection>
        </div>
      </section>
    </div>
  );
};

// ===== FAQ ITEM =====
const FAQItem: React.FC<{ question: string; answer: string }> = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-surface-200">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-4 py-5 text-left group"
        aria-expanded={isOpen}
      >
        <span className="text-base font-medium text-charcoal-800 group-hover:text-charcoal-900 transition-colors">
          {question}
        </span>
        <span className="flex-shrink-0 text-charcoal-400">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </span>
      </button>
      <AnimatePresence>
        {isOpen && (
          <m.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="pb-5 text-sm text-charcoal-500 leading-relaxed pr-8">
              {answer}
            </p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LandingPage;
