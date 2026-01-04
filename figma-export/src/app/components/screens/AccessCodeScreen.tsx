import { useState } from 'react';
import { ArrowLeft, Loader2, Route, Navigation } from 'lucide-react';
import { motion } from 'motion/react';
import { apiFetch } from '@/utils/api';

interface AccessCodeScreenProps {
  onSubmit: (code: string) => void;
  onBack: () => void;
}

export function AccessCodeScreen({ onSubmit, onBack }: AccessCodeScreenProps) {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!code.trim()) {
      setError('Please enter an access code');
      return;
    }

    if (code.length < 6) {
      setError('Access code must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await apiFetch('/auth/verify-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code: code.toUpperCase().trim(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.valid) {
          onSubmit(code.toUpperCase().trim());
        } else {
          setError('Invalid access code');
        }
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Invalid access code' }));
        setError(errorData.error || 'Invalid access code');
      }
    } catch (err: any) {
      console.error('Access code verification error:', err);
      // Provide more helpful error message for connection issues
      if (err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION_REFUSED') || err.message?.includes('ERR_CONNECTION_RESET')) {
        setError('Unable to connect to the API server. Please ensure the API server is running on localhost:3000. Start it with: ./start-api.sh');
        console.error('[Auth] Connection error - API server may not be running. Start it with: ./start-api.sh');
      } else if (err.message?.includes('Unable to connect to the server')) {
        setError('Unable to connect to the server. Please check your internet connection or try again later.');
      } else {
        setError('Unable to verify code. Please check your connection and try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen bg-gray-50 dark:bg-[#0d1b2a] flex flex-col w-full overflow-hidden">
      {/* Content */}
      <div className="flex-1 p-6 flex flex-col justify-center relative">
        {/* Back Button - Floating Middle Bottom */}
        <button
          onClick={onBack}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 p-3 border border-gray-300 dark:border-gray-600 rounded-full bg-white/80 dark:bg-[#1e2a3a]/80 backdrop-blur-sm hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors z-10 shadow-lg"
        >
          <ArrowLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
        </button>
        
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
            Enter Access Code
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            Please enter your CES event access code to continue
          </p>
        </div>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ 
            delay: 0.2,
            staggerChildren: 0.1,
            delayChildren: 0.2
          }}
          className="space-y-2 mb-4"
        >
          <Feature
            icon={Navigation}
            title="Find Nearest Events"
            description="Discover what's happening nearby"
            index={0}
          />
          <Feature
            icon={Route}
            title="Route Optimization"
            description="Find the fastest path between events"
            index={1}
          />
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="code" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Access Code
            </label>
            <input
              type="text"
              id="code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError('');
              }}
              className="w-full px-4 py-3 border border-gray-300 dark:border-[#1e3a5f] rounded-lg bg-white dark:bg-[#1e2a3a] text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all uppercase tracking-wider text-center text-xl"
              maxLength={8}
              required
            />
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Enter the 6-8 character code provided with your registration
            </p>
            {error && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={code.length < 6 || isLoading}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-500 dark:to-purple-500 text-white py-3 px-4 rounded-lg font-semibold disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed hover:from-indigo-700 hover:to-purple-700 dark:hover:from-indigo-600 dark:hover:to-purple-600 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Validating...
              </>
            ) : (
              'Continue'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function Feature({ icon: Icon, title, description, index = 0 }: { icon: any; title: string; description: string; index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -30, y: 20 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{
        duration: 0.6,
        delay: index * 0.15,
        ease: [0.16, 1, 0.3, 1]
      }}
      whileHover={{ 
        x: 5,
        scale: 1.02,
        transition: { type: "spring", stiffness: 400, damping: 25 }
      }}
      className="flex items-start gap-3 text-left bg-white/10 dark:bg-white/5 backdrop-blur-sm rounded-lg p-3 cursor-pointer border border-white/20 dark:border-white/10"
    >
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ 
          scale: 1, 
          rotate: 0,
          y: [0, -5, 0]
        }}
        transition={{
          scale: {
            duration: 0.6,
            delay: index * 0.15 + 0.2,
            ease: [0.34, 1.56, 0.64, 1]
          },
          rotate: {
            duration: 0.6,
            delay: index * 0.15 + 0.2,
            ease: [0.34, 1.56, 0.64, 1]
          },
          y: {
            duration: 2,
            delay: index * 0.15 + 1.5,
            repeat: Infinity,
            ease: "easeInOut"
          }
        }}
        whileHover={{ 
          rotate: 360,
          scale: 1.1,
          transition: { duration: 0.5 }
        }}
        className="w-8 h-8 bg-white/20 dark:bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0"
      >
        <motion.div
          animate={{
            scale: [1, 1.1, 1]
          }}
          transition={{
            duration: 2,
            delay: index * 0.15 + 1.5,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <Icon className="w-4 h-4 text-gray-700 dark:text-white" />
        </motion.div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: 0.4,
          delay: index * 0.15 + 0.4
        }}
      >
        <h3 className="text-gray-900 dark:text-white font-semibold mb-0.5 text-sm">{title}</h3>
        <p className="text-gray-600 dark:text-gray-400 text-xs">{description}</p>
      </motion.div>
    </motion.div>
  );
}