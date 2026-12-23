import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Web Speech API wrapper for Google Maps voice search interaction.
 */
export function useVoiceSearch() {
  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognition);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (onFinalTranscript) => {
      setError(null);
      setTranscript('');

      if (!SpeechRecognition) {
        setError('Voice search is not supported in this browser. Try Chrome or Edge, or type your search.');
        setIsListening(true);
        return;
      }

      try {
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event) => {
          let combined = '';
          let isFinal = false;
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            combined += event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              isFinal = true;
            }
          }
          setTranscript(combined);
          if (isFinal && combined.trim()) {
            setIsListening(false);
            if (onFinalTranscript) {
              onFinalTranscript(combined.trim());
            }
          }
        };

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed') {
            setError('Microphone permission denied.');
          } else if (event.error === 'no-speech') {
            setError('No speech detected. Try speaking again.');
          } else {
            setError(`Voice error: ${event.error}`);
          }
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setError('Unable to start microphone.');
        setIsListening(false);
      }
    },
    [SpeechRecognition]
  );

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    error,
    startListening,
    stopListening,
    closeModal: () => {
      stopListening();
      setError(null);
      setTranscript('');
    },
  };
}
