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
          initial={{ scale: 0.8, opacity: 0, rotate: -5 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ 
            duration: 0.6,
            delay: 0.1,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="mb-8"
        >
          <div className="w-[97px] h-[97px] bg-white rounded-3xl flex items-center justify-center mx-auto shadow-2xl overflow-hidden relative">
            <img src={appLogo} alt="CES Navigator Logo" className="w-full h-full rounded-3xl object-cover" style={{ objectPosition: 'center top' }} />
          </div>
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
          CES Navigator
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ 
            delay: 0.3,
            duration: 0.5,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="text-blue-100 text-lg mb-12"
        >
          Party List Navigator
        </motion.p>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ 
            delay: 0.4,
            staggerChildren: 0.1,
            delayChildren: 0.4
          }}
          className="space-y-4 mb-12"
        >
          <Feature
            icon={Route}
            title="Route Optimization"
            description="Find the fastest path between events"
          />
          <Feature
            icon={Navigation}
            title="Find Nearest Events"
            description="Discover what's happening nearby"
          />
          <Feature
            icon={MapPin}
            title="Skip Unwanted Events"
            description="Customize your schedule on the go"
          />
          <Feature
            icon={CloudOff}
            title="Offline Support"
            description="Access your schedule anytime"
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
          className="w-full bg-white text-blue-600 font-semibold py-4 px-8 rounded-full shadow-lg hover:shadow-xl transition-shadow"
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

function Feature({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{
        duration: 0.5,
        ease: [0.16, 1, 0.3, 1]
      }}
      className="flex items-start gap-4 text-left bg-white/10 backdrop-blur-sm rounded-xl p-4"
    >
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{
          duration: 0.5,
          ease: [0.16, 1, 0.3, 1]
        }}
        className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0"
      >
        <Icon className="w-5 h-5 text-white" />
      </motion.div>
      <div>
        <h3 className="text-white font-semibold mb-1">{title}</h3>
        <p className="text-blue-100 text-sm">{description}</p>
      </div>
    </motion.div>
  );
}