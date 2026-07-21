import { motion } from 'framer-motion';
import { FaRobot, FaMicrophone, FaBrain, FaBolt } from 'react-icons/fa';

const icons = [FaRobot, FaMicrophone, FaBrain, FaBolt];

export const FloatingIcons = ({ count = 4 }) => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {icons.slice(0, count).map((Icon, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{
            opacity: [0.2, 0.8, 0.2],
            y: [20, -20, 20],
            x: [0, 10, 0],
          }}
          transition={{
            duration: 6 + i * 2,
            repeat: Infinity,
            delay: i * 1.5,
          }}
          className="absolute text-cyan-400/20"
          style={{
            top: `${10 + i * 25}%`,
            left: `${5 + i * 20}%`,
            fontSize: `${30 + i * 10}px`,
          }}
        >
          <Icon />
        </motion.div>
      ))}
    </div>
  );
};

export default FloatingIcons;
