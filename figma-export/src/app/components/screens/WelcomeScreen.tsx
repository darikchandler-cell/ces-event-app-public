import { motion } from 'motion/react';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

export function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {
  return (
    <div className="h-screen w-full bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 dark:from-black dark:via-gray-950 dark:to-black relative overflow-hidden">
      {/* Animated background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute -top-20 -left-20 w-80 h-80 bg-gray-700/20 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute -bottom-20 -right-20 w-96 h-96 bg-gray-800/20 rounded-full blur-3xl"
        />
      </div>

      <div className="h-full flex flex-col items-center justify-center p-6 w-full relative">
        <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 0.6,
          ease: [0.16, 1, 0.3, 1],
          staggerChildren: 0.1
        }}
        className="text-center relative z-10"
      >
        {/* Logo */}
        <motion.div
          initial={{ scale: 0, opacity: 0, rotate: -180 }}
          animate={{ 
            scale: 1, 
            opacity: 1, 
            rotate: 0,
            y: [0, -10, 0]
          }}
          transition={{ 
            scale: {
              duration: 0.8,
              delay: 0.1,
              ease: [0.34, 1.56, 0.64, 1]
            },
            opacity: {
              duration: 0.6,
              delay: 0.1
            },
            rotate: {
              duration: 0.8,
              delay: 0.1,
              ease: [0.34, 1.56, 0.64, 1]
            },
            y: {
              duration: 2,
              delay: 1,
              repeat: Infinity,
              ease: "easeInOut"
            }
          }}
          className="mb-8"
        >
          <motion.div 
            className="w-[97px] h-[97px] bg-white rounded-full flex items-center justify-center mx-auto shadow-2xl overflow-hidden relative"
            whileHover={{ scale: 1.05, rotate: 5 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <motion.img 
              src="/logo.png" 
              alt="CES Navigator Logo" 
              className="w-full h-full rounded-full object-cover" 
              style={{ objectPosition: 'center top' }}
              animate={{
                scale: [1, 1.05, 1]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                // Fallback to favicon if logo fails
                if (target.src !== '/favicon-256x256.png') {
                  target.src = '/favicon-256x256.png';
                }
              }}
              loading="eager"
            />
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ 
            delay: 0.2,
            duration: 0.5,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="text-4xl font-bold text-white mb-3"
        >
          Partylist Navigator
        </motion.h1>

        {/* CTA Button */}
        <motion.button
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ 
            delay: 0.8,
            duration: 0.5,
            ease: [0.16, 1, 0.3, 1]
          }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onGetStarted}
          className="w-full bg-gradient-to-r from-purple-950 via-purple-900 to-purple-950 text-white font-semibold py-4 px-8 rounded-full shadow-lg hover:shadow-xl hover:from-purple-900 hover:via-purple-800 hover:to-purple-900 transition-all"
        >
          Go Party
        </motion.button>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ 
            opacity: [0, 1, 1, 0],
            y: 0
          }}
          transition={{ 
            delay: 0.9,
            duration: 3,
            ease: "easeInOut",
            repeat: Infinity,
            repeatDelay: 1
          }}
          className="text-gray-300 text-xs mt-6"
        >
          Sponsored by CESbible.com
        </motion.p>
      </motion.div>
      </div>
    </div>
  );
}