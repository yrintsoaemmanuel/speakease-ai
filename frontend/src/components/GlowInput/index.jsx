import { useState } from 'react';
import { motion } from 'framer-motion';

export const GlowInput = ({ icon, placeholder, value, onChange, type = 'text', className = '', ...props }) => {
  const [focused, setFocused] = useState(false);

  return (
    <motion.div
      animate={{ scale: focused ? 1.02 : 1 }}
      transition={{ duration: 0.2 }}
      className={`relative w-full ${className}`}
    >
      <div className={`absolute inset-0 rounded-2xl transition-all duration-300 ${focused ? 'shadow-[0_0_30px_rgba(0,229,255,0.3)]' : ''}`} />
      <div className="relative flex items-center bg-black/40 backdrop-blur-sm border border-cyan-500/30 rounded-2xl px-4 py-3 focus-within:border-cyan-400 transition-all duration-300">
        {icon && <span className="text-cyan-400 mr-3 text-xl">{icon}</span>}
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="w-full bg-transparent text-white placeholder-gray-400 outline-none text-base"
          {...props}
        />
      </div>
    </motion.div>
  );
};

export default GlowInput;
