import { motion } from 'framer-motion';

export const NeonBorder = ({ children, color = '#00E5FF', className = '' }) => {
  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className={`relative p-[2px] rounded-2xl bg-gradient-to-r from-purple-500 via-cyan-400 to-orange-500 ${className}`}
    >
      <div className="absolute inset-0 rounded-2xl blur-md bg-gradient-to-r from-purple-500 via-cyan-400 to-orange-500 opacity-50" />
      <div className="relative bg-black/80 rounded-2xl p-4">{children}</div>
    </motion.div>
  );
};

export default NeonBorder;
