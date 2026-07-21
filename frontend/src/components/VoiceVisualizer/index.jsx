import { motion } from 'framer-motion';

export const VoiceVisualizer = ({ isRecording = false, level = 0.5, barCount = 12 }) => {
  return (
    <div className="flex items-center justify-center gap-1 h-12">
      {[...Array(barCount)].map((_, i) => {
        const height = isRecording ? 10 + Math.random() * 30 * level : 10;
        return (
          <motion.div
            key={i}
            animate={{ height: isRecording ? height : 10 }}
            transition={{ duration: 0.1 }}
            className="w-1.5 bg-gradient-to-t from-cyan-400 to-purple-500 rounded-full"
            style={{ height: 10 }}
          />
        );
      })}
    </div>
  );
};

export default VoiceVisualizer;
