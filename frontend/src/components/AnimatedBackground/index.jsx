import { motion } from 'framer-motion';

export const AnimatedBackground = ({ children }) => {
  return (
    <div className="relative min-h-screen overflow-hidden bg-black/90">
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-purple-600/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-cyan-500/20 rounded-full blur-[120px] animate-pulse delay-1000" />
      </motion.div>
      <div className="relative z-10">{children}</div>
    </div>
  );
};

export default AnimatedBackground;
