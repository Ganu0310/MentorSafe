import { AuthProvider } from './stores/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { AppRouter } from './routes';
import { MotionConfig, LazyMotion, domAnimation } from 'framer-motion';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <MotionConfig reducedMotion="user">
          <LazyMotion features={domAnimation} strict>
            <AppRouter />
          </LazyMotion>
        </MotionConfig>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
