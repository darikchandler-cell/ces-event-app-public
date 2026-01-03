import { motion } from 'motion/react';
import { MapPin, Route, Navigation, CloudOff } from 'lucide-react';
import appLogo from '@/assets/701ba633f5b64b9f3ecc3834da078f839c192663.png';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

export function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 dark:from-slate-900 dark:via-purple-900 dark:to-slate-900 flex flex-col items-center justify-center p-6 max-w-md mx-auto relative overflow-hidden">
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
          className="absolute -top-20 -left-20 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl"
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
          className="absolute -bottom-20 -right-20 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"
        />
      </div>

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
            className="w-[97px] h-[97px] bg-white rounded-3xl flex items-center justify-center mx-auto shadow-2xl overflow-hidden relative"
            whileHover={{ scale: 1.05, rotate: 5 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <motion.img 
              src={appLogo} 
              alt="CES Navigator Logo" 
              className="w-full h-full rounded-3xl object-cover" 
              style={{ objectPosition: 'center top' }}
              animate={{
                scale: [1, 1.05, 1]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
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

        {/* Features */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ 
            delay: 0.4,
            staggerChildren: 0.15,
            delayChildren: 0.4
          }}
          className="space-y-4 mb-12"
        >
          <Feature
            icon={Route}
            title="Route Optimization"
            description="Find the fastest path between events"
            index={0}
          />
          <Feature
            icon={Navigation}
            title="Find Nearest Events"
            description="Discover what's happening nearby"
            index={1}
          />
          <Feature
            icon={MapPin}
            title="Skip Unwanted Events"
            description="Customize your schedule on the go"
            index={2}
          />
          <Feature
            icon={CloudOff}
            title="Offline Support"
            description="Access your schedule anytime"
            index={3}
          />
        </motion.div>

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
          Get Started
        </motion.button>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ 
            delay: 0.9,
            duration: 0.5,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="text-blue-100 text-sm mt-6"
        >
          Sponsored by CESbible.com
        </motion.p>
      </motion.div>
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
      className="flex items-start gap-4 text-left bg-white/10 backdrop-blur-sm rounded-xl p-4 cursor-pointer"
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
        className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0"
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
          <Icon className="w-5 h-5 text-white" />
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
        <h3 className="text-white font-semibold mb-1">{title}</h3>
        <p className="text-blue-100 text-sm">{description}</p>
      </motion.div>
    </motion.div>
  );
}