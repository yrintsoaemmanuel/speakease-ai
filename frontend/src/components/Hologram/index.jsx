import { motion } from 'framer-motion';

export const Hologram = ({ children, className = '' }) => {
  return (
    <motion.div
      initial={{ opacity: 0, skewX: 5 }}
      animate={{ opacity: 1, skewX: 0 }}
      transition={{ duration: 0.8 }}
      className={`relative p-6 rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-purple-600/10 to-cyan-500/10 backdrop-blur-sm ${className}`}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-400/5 to-transparent animate-pulse" />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
};

export default Hologram;
