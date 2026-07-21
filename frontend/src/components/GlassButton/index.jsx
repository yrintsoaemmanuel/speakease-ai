import { motion } from 'framer-motion';

export const GlassButton = ({ children, onClick, className, type = 'button', disabled = false, ...props }) => {
  return (
    <motion.button
      type={type}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      disabled={disabled}
      className={`
        glass-card px-6 py-3 rounded-2xl font-bold text-white 
        bg-gradient-to-r from-purple-600 via-cyan-400 to-orange-500 
        hover:shadow-2xl transition-all duration-300 
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
      {...props}
    >
      {children}
    </motion.button>
  );
};

export default GlassButton;
