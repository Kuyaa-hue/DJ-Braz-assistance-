import React, { useEffect, useRef } from 'react';

interface VisualizerProps {
  inputVolume: number;
  outputVolume: number;
  isActive: boolean;
}

const Visualizer: React.FC<VisualizerProps> = ({ inputVolume, outputVolume, isActive }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      if (!isActive) {
        // Idle state - gentle pulse
        const time = Date.now() / 1000;
        const radius = 30 + Math.sin(time * 2) * 2;
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(99, 102, 241, 0.2)'; // Indigo-500 low opacity
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, 5, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(99, 102, 241, 0.8)';
        ctx.fill();
      } else {
        // Active state - responsive orbs
        // User voice (Input) - Green/Teal
        const userRadius = 40 + (inputVolume * 1.5);
        ctx.beginPath();
        ctx.arc(centerX - 50, centerY, userRadius, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(45, 212, 191, ${Math.min(0.8, 0.1 + inputVolume / 200)})`; // Teal-400
        ctx.fill();

        // AI voice (Output) - Indigo/Purple
        const aiRadius = 40 + (outputVolume * 1.5);
        ctx.beginPath();
        ctx.arc(centerX + 50, centerY, aiRadius, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(129, 140, 248, ${Math.min(0.8, 0.1 + outputVolume / 200)})`; // Indigo-400
        ctx.fill();
        
        // Connecting line
        ctx.beginPath();
        ctx.moveTo(centerX - 50, centerY);
        ctx.lineTo(centerX + 50, centerY);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [inputVolume, outputVolume, isActive]);

  return (
    <canvas 
      ref={canvasRef} 
      width={400} 
      height={200} 
      className="w-full h-48 md:h-64 rounded-xl bg-gray-800/50 backdrop-blur-sm border border-gray-700"
    />
  );
};

export default Visualizer;