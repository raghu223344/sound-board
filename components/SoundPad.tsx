import React, { useState, useEffect, useRef } from 'react';
import { Sound } from '../types';
import { Trash2, Settings, Play, Square, Repeat } from 'lucide-react';

interface SoundPadProps {
  sound: Sound;
  isEditMode: boolean;
  onPlay: (id: string) => void;
  onEdit: (sound: Sound) => void;
  onDelete: (id: string) => void;
  audioContext: AudioContext | null;
}

const SoundPad: React.FC<SoundPadProps> = ({ sound, isEditMode, onPlay, onEdit, onDelete, audioContext }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);

  useEffect(() => {
    // Preload audio buffer if blob exists and context is ready
    if (sound.blob && audioContext) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        try {
          // Decode audio data (this handles mp3, wav, etc.)
          const decoded = await audioContext.decodeAudioData(arrayBuffer);
          audioBufferRef.current = decoded;
        } catch (err) {
          console.error("Error decoding audio for pad", sound.name, err);
        }
      };
      reader.readAsArrayBuffer(sound.blob);
    }
  }, [sound.blob, audioContext]);

  const stopSound = () => {
    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
      } catch (e) { /* ignore if already stopped */ }
      sourceRef.current = null;
    }
    setIsPlaying(false);
  };

  const playSound = () => {
    if (!audioContext || !audioBufferRef.current) return;
    
    // Stop if already playing (unless polyphonic? user requested generic soundboard, usually restart)
    stopSound();

    const source = audioContext.createBufferSource();
    source.buffer = audioBufferRef.current;
    source.loop = sound.loop;
    
    // Create gain node for volume
    const gainNode = audioContext.createGain();
    gainNode.gain.value = sound.volume;
    
    source.connect(gainNode);
    gainNode.connect(audioContext.destination);

    source.onended = () => {
      if (!sound.loop) setIsPlaying(false);
    };

    source.start(0);
    sourceRef.current = source;
    setIsPlaying(true);
    onPlay(sound.id);
  };

  const handleClick = () => {
    if (isEditMode) {
      onEdit(sound);
    } else {
      if (isPlaying && !sound.loop) {
        playSound(); // Restart (stutter mode)
      } else if (isPlaying && sound.loop) {
        stopSound(); // Toggle off loop
      } else {
        playSound();
      }
    }
  };

  // Determine border color based on playing state or edit mode
  const borderColor = isPlaying ? `border-${sound.color}-400` : 'border-gray-700';
  const glow = isPlaying ? `shadow-[0_0_15px_rgba(var(--color-${sound.color}-500),0.5)]` : '';

  return (
    <div 
      className={`relative group aspect-square rounded-xl bg-gray-800 border-2 ${borderColor} ${glow} 
      transition-all duration-150 hover:border-gray-500 overflow-hidden cursor-pointer select-none
      flex flex-col items-center justify-center`}
      onClick={handleClick}
      style={{ borderColor: isPlaying ? sound.color : undefined }}
    >
      {/* Visual Indicator of Sound Type */}
      <div className="absolute top-2 right-2 opacity-50 text-xs font-mono uppercase tracking-widest text-gray-400">
        {sound.shortcut}
      </div>

      <div className={`text-3xl mb-2 transition-transform duration-100 ${isPlaying ? 'scale-110' : ''}`} style={{ color: sound.color }}>
        {isPlaying ? <Play fill="currentColor" /> : <Square fill="currentColor" className="opacity-0 group-hover:opacity-100 transition-opacity" />}
      </div>
      
      <div className="text-center px-2">
        <h3 className="text-sm font-bold text-gray-200 truncate w-full">{sound.name}</h3>
        {sound.loop && <Repeat className="w-3 h-3 text-gray-500 mx-auto mt-1" />}
      </div>

      {/* Edit Overlay */}
      {isEditMode && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-2 animate-in fade-in duration-200">
          <Settings className="w-8 h-8 text-white mb-1" />
          <span className="text-xs text-gray-300 font-medium">Edit Sound</span>
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(sound.id); }}
            className="absolute top-2 right-2 p-1.5 hover:bg-red-500/20 rounded-full text-red-400 hover:text-red-200 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
      
      {/* Active Pulse Background */}
      {isPlaying && (
        <div className="absolute inset-0 bg-white/5 pointer-events-none animate-pulse" />
      )}
    </div>
  );
};

export default SoundPad;
