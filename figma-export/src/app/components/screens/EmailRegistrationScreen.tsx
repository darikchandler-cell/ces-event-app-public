import { useState } from 'react';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/utils/api';

interface EmailRegistrationScreenProps {
  onSubmit: (email: string) => void;
  onBack: () => void;
  accessCode: string;
}

export function EmailRegistrationScreen({ onSubmit, onBack, accessCode }: EmailRegistrationScreenProps) {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      setError('Please enter your email');
      return;
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Try to register first
      const registerResponse = await apiFetch('/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.toLowerCase(),
          accessCode: accessCode,
        }),
      });

      if (registerResponse.ok) {
        // Registration successful
        const data = await registerResponse.json();
        // Store tokens
        if (data.token) {
          localStorage.setItem('authToken', data.token);
        }
        if (data.refreshToken) {
          localStorage.setItem('refreshToken', data.refreshToken);
        }
        toast.success('Account created successfully!');
        onSubmit(email);
        return;
      }

      // If email already exists (409), try to login automatically
      // This is expected behavior - user already registered, so we log them in
      // Note: The 409 in console is normal - it's the browser logging non-2xx responses
      if (registerResponse.status === 409) {
        console.log('[Auth] Email already registered, attempting automatic login...');
        
        try {
          const loginResponse = await apiFetch('/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              email: email.toLowerCase(),
            }),
          });

          if (loginResponse.ok) {
            // Login successful
            const data = await loginResponse.json();
            console.log('[Auth] Login successful');
            // Store tokens
            if (data.token) {
              localStorage.setItem('authToken', data.token);
            }
            if (data.refreshToken) {
              localStorage.setItem('refreshToken', data.refreshToken);
            }
            toast.success('Welcome back!');
            onSubmit(email);
            return;
          } else {
            // Login failed - try to get error message
            let errorMessage = 'Unable to sign in. Please try again.';
            try {
              const errorData = await loginResponse.json();
              errorMessage = errorData.error || errorMessage;
              console.error('[Auth] Login failed:', errorData);
            } catch (parseErr) {
              console.error('[Auth] Login failed with status:', loginResponse.status);
            }
            setError(errorMessage);
            return;
          }
        } catch (loginErr: any) {
          console.error('[Auth] Login error:', loginErr);
          setError('Unable to sign in. Please check your connection and try again.');
          return;
        }
      }

      // Registration failed for other reasons (not 409)
      let errorMessage = 'Registration failed. Please try again.';
      try {
        const errorData = await registerResponse.json();
        errorMessage = errorData.error || errorMessage;
      } catch {
        // If we can't parse the error, use default message
      }
      setError(errorMessage);
    } catch (err: any) {
      console.error('Error:', err);
      // Provide more helpful error message for connection issues
      if (err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION_REFUSED') || err.message?.includes('ERR_CONNECTION_RESET')) {
        setError('Unable to connect to the API server. Please ensure the API server is running on localhost:3000. Start it with: ./start-api.sh');
        console.error('[Auth] Connection error - API server may not be running. Start it with: ./start-api.sh');
      } else if (err.message?.includes('Unable to connect to the server')) {
        setError('Unable to connect to the server. Please check your internet connection or try again later.');
      } else {
        setError(err.message || 'An error occurred. Please try again.');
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
        
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Continue
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Enter your email to access your personalized event schedule
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="your.email@example.com"
                className="w-full pl-11 pr-4 py-3 border border-gray-300 dark:border-[#1e3a5f] rounded-lg bg-white dark:bg-[#1e2a3a] text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all"
                required
              />
            </div>
            {error && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={!isValidEmail(email) || isLoading}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-500 dark:to-purple-500 text-white py-3 px-4 rounded-lg font-semibold disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed hover:from-indigo-700 hover:to-purple-700 dark:hover:from-indigo-600 dark:hover:to-purple-600 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Continuing...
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