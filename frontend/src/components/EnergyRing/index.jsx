import { motion } from 'framer-motion';

export const EnergyRing = ({ isActive = false, color = '#00E5FF', size = 120 }) => {
  return (
    <motion.div
      animate={{
        scale: isActive ? [1, 1.1, 1] : 1,
        opacity: isActive ? [0.6, 1, 0.6] : 0.4,
      }}
      transition={{ duration: 1.5, repeat: Infinity }}
      className="relative rounded-full"
      style={{ width: size, height: size }}
    >
      <div className="absolute inset-0 rounded-full border-2 border-cyan-400/30 animate-spin-slow" />
      <div className="absolute inset-2 rounded-full border-2 border-purple-400/20 animate-spin-slow-reverse" />
      <div className="absolute inset-4 rounded-full border border-cyan-400/10" />
      <div className="absolute inset-0 flex items-center justify-center text-cyan-400 text-sm font-bold">
        {isActive ? '⚡' : '○'}
      </div>
    </motion.div>
  );
};

export default EnergyRing;
