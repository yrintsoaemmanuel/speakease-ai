import { motion } from 'framer-motion';

export const TypingIndicator = ({ isTyping = false }) => {
  if (!isTyping) return null;
  return (
    <div className="flex items-center gap-1 px-3 py-2 bg-white/5 rounded-2xl w-fit">
      <motion.span
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
        className="w-2 h-2 bg-cyan-400 rounded-full"
      />
      <motion.span
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, delay: 0.15 }}
        className="w-2 h-2 bg-cyan-400 rounded-full"
      />
      <motion.span
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, delay: 0.3 }}
        className="w-2 h-2 bg-cyan-400 rounded-full"
      />
    </div>
  );
};

export default TypingIndicator;
