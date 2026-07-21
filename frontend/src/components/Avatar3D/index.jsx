import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, Environment, Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function FallbackModel() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[1.2, 1.6, 0.8]} />
        <meshStandardMaterial color="#1a1a2e" emissive="#00E5FF" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, 0.6, 0.1]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial color="#E040FB" emissive="#E040FB" emissiveIntensity={0.2} />
      </mesh>
      <Sparkles count={20} scale={[2, 2, 2]} size={0.05} speed={0.3} color="#00E5FF" opacity={0.6} />
    </group>
  );
}

function AvatarModel({ isSpeaking, isThinking, mouthOpen, onReady }) {
  const [loadError, setLoadError] = useState(false);
  const group = useRef();
  const [scene, setScene] = useState(null);
  const mixer = useRef(null);
  const [jawBone, setJawBone] = useState(null);
  const [breath, setBreath] = useState(0);

  useEffect(() => {
    const loadModel = async () => {
      try {
        const { scene: loadedScene } = await useGLTF('/models/assistant.glb');
        setScene(loadedScene);
        if (onReady) onReady();
      } catch (e) {
        console.warn('Modèle 3D non trouvé, utilisation du fallback.');
        setLoadError(true);
        if (onReady) onReady();
      }
    };
    loadModel();
  }, [onReady]);

  useEffect(() => {
    if (scene) {
      const mixerInstance = new THREE.AnimationMixer(scene);
      mixer.current = mixerInstance;
      scene.traverse((child) => {
        if (child.isBone) {
          if (child.name.toLowerCase().includes('jaw') || child.name.toLowerCase().includes('mouth')) {
            setJawBone(child);
          }
        }
      });
    }
  }, [scene]);

  useFrame((state, delta) => {
    if (mixer.current) mixer.current.update(delta);
    setBreath(prev => prev + delta * 1.5);
    const breathOffset = Math.sin(breath) * 0.005;
    if (group.current) {
      group.current.position.y = breathOffset * 0.5;
    }
    if (jawBone && isSpeaking) {
      jawBone.rotation.x = -0.1 - mouthOpen * 0.3;
    } else if (jawBone) {
      jawBone.rotation.x = -0.1;
    }
  });

  if (loadError || !scene) {
    return <FallbackModel />;
  }

  return (
    <group ref={group}>
      <primitive object={scene} scale={1.8} position={[0, -0.5, 0]} />
      <Sparkles count={30} scale={[2, 2, 2]} size={0.05} speed={0.5} color="#00E5FF" opacity={0.5} />
      <pointLight position={[0, 1, 1]} intensity={1.5} color="#00E5FF" />
      <pointLight position={[-1, 0.5, 0]} intensity={0.8} color="#E040FB" />
    </group>
  );
}

export default function Avatar3D({ isSpeaking, isThinking, isListening, emotion, mouthOpen = 0, onReady }) {
  const [modelReady, setModelReady] = useState(false);

  return (
    <div className="avatar-3d-container">
      <Canvas
        camera={{ position: [0, 0.2, 2.5], fov: 35 }}
        gl={{ alpha: true, antialias: true }}
        className="avatar-canvas"
      >
        <ambientLight intensity={0.5} color="#404060" />
        <Environment preset="city" />
        <Float speed={1} rotationIntensity={0.1} floatIntensity={0.2}>
          <AvatarModel
            isSpeaking={isSpeaking}
            isThinking={isThinking}
            mouthOpen={mouthOpen}
            onReady={() => { setModelReady(true); if (onReady) onReady(); }}
          />
        </Float>
      </Canvas>
      {!modelReady && (
        <div className="avatar-loader">
          <div className="loader-spinner"></div>
          <span>Chargement de l'assistant...</span>
        </div>
      )}
    </div>
  );
}
