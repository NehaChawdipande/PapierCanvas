'use client';

import { Disc3, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const TRACKS = [
  { title: 'Lofi Loop', src: '/music/Lofi%20Loop.mp3' },
  { title: 'Dream Culture', src: '/music/Dream%20Culture.mp3' },
  { title: 'Dreams Become Real', src: '/music/Dreams%20Become%20Real.mp3' },
  { title: 'Mesmerize', src: '/music/Mesmerize.mp3' },
];

export default function MotivationPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const autoPlayAttempted = useRef(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState('');
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [showSourcePopup, setShowSourcePopup] = useState(true);
  const track = TRACKS[trackIndex];

  useEffect(() => {
    const timeout = window.setTimeout(() => setShowSourcePopup(false), 7000);
    if (audioRef.current) audioRef.current.volume = 0.25;

    if (!autoPlayAttempted.current && audioRef.current) {
      autoPlayAttempted.current = true;
      audioRef.current.play().catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'NotAllowedError') {
          setAutoplayBlocked(true);
          return;
        }
        setError('Music could not start. Press Play to try again.');
      });
    }

    return () => window.clearTimeout(timeout);
  }, []);

  const playTrack = (index: number, shouldPlay: boolean) => {
    const audio = audioRef.current;
    const nextTrack = TRACKS[index];
    if (!audio || !nextTrack) return;

    setTrackIndex(index);
    setError('');
    audio.src = nextTrack.src;
    audio.load();
    if (shouldPlay) {
      audio.play().catch(() => {
        setIsPlaying(false);
        setError('Audio could not start. Try pressing play again.');
      });
    }
  };

  const togglePlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;

    setError('');
    setAutoplayBlocked(false);
    if (audio.paused) {
      audio.play().catch(() => {
        setIsPlaying(false);
        setError('Audio could not start. Try pressing play again.');
      });
    } else {
      audio.pause();
    }
  };

  const skipTrack = (direction: -1 | 1) => {
    const nextIndex = (trackIndex + direction + TRACKS.length) % TRACKS.length;
    playTrack(nextIndex, audioRef.current ? !audioRef.current.paused : false);
  };

  return (
    <div className="motivation-player" aria-label="Motivational music player">
      <Disc3 className={`motivation-player-record${isPlaying ? ' is-playing' : ''}`} size={19} />
      <div className="motivation-player-track">
        <span className="motivation-player-title" title={track.title}>{track.title}</span>
        {track.title === 'Lofi Loop' ? (
          <div className="motivation-player-credit" aria-label="Original music created by me in BandLab">
            Created by me · BandLab
          </div>
        ) : (
          <div className="motivation-player-credit" aria-label="Kevin MacLeod, licensed under CC BY 4.0">
            <a href="https://incompetech.com/music/royalty-free/faq.html" target="_blank" rel="noreferrer">
              Kevin MacLeod
            </a>
            <span>·</span>
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              CC BY 4.0
            </a>
          </div>
        )}
      </div>
      <div className="motivation-player-controls">
        <button type="button" onClick={() => skipTrack(-1)} aria-label="Previous track" title="Previous track">
          <SkipBack size={15} />
        </button>
        <button
          className="motivation-player-play"
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? 'Pause music' : 'Play music'}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <button type="button" onClick={() => skipTrack(1)} aria-label="Next track" title="Next track">
          <SkipForward size={15} />
        </button>
      </div>
      {showSourcePopup && (
        <div className="motivation-player-source-popup" role="status">
          <button
            className="motivation-player-source-popup-close"
            type="button"
            onClick={() => setShowSourcePopup(false)}
            aria-label="Dismiss music information"
          >
            <X size={13} />
          </button>
          <strong>Need a little background music?</strong>
          <span>
            {autoplayBlocked || !isPlaying
              ? <>Press the <b>Play</b> button in the player to start a track.</>
              : 'Enjoy the music! You can pause or skip tracks here.'}
          </span>
          <span>
            {track.title === 'Lofi Loop' ? (
              'Original music created by me in BandLab.'
            ) : (
              <>
                Music by{' '}
                <a href="https://incompetech.com/music/royalty-free/faq.html" target="_blank" rel="noreferrer">
                  Kevin MacLeod (incompetech.com)
                </a>
                {' '}·{' '}
                <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                  CC BY 4.0
                </a>
              </>
            )}
          </span>
        </div>
      )}
      <audio
        ref={audioRef}
        src={track.src}
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => playTrack((trackIndex + 1) % TRACKS.length, true)}
        onError={() => {
          setIsPlaying(false);
          setError('This track could not be loaded.');
        }}
      />
      {error && <span className="motivation-player-error" role="status">{error}</span>}
    </div>
  );
}
