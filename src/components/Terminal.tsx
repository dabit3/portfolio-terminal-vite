import { useState, useEffect, useRef, useCallback } from 'react';
import type { Config, TerminalLine, ThemeName, ThemeColors } from '../types/config';
import { executeCommand, addLineId } from '../commands';
import { getTheme, themeNames } from '../themes';
import './Terminal.css';

interface TerminalProps {
  config: Config;
}

const RICKROLL_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

const bootSequence = [
  { text: '[OK] Mounting filesystem...', delay: 150 },
  { text: '[OK] Starting network services...', delay: 200 },
  { text: '[OK] Loading custom prompt and command registry...', delay: 250 },
  { text: '[OK] Initializing terminal interface...', delay: 200 },
  { text: '', delay: 100 },
  { text: 'Boot sequence complete.', delay: 300 },
  { text: '', delay: 100 },
];

// Typing speed for output animation (ms per line)
const LINE_DELAY = 35;

export const Terminal: React.FC<TerminalProps> = ({ config }) => {
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [currentTheme, setCurrentTheme] = useState<ThemeName>(() => {
    const saved = localStorage.getItem('terminal-theme');
    return (saved && themeNames.includes(saved as ThemeName)) ? saved as ThemeName : 'default';
  });
  const [hackerMode, setHackerMode] = useState(false);
  const [booting, setBooting] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);
  const typingCancelledRef = useRef(false);

  const themeColors: ThemeColors = hackerMode
    ? {
        background: '#000000',
        foreground: '#00ff00',
        prompt: '#ff0000',
        accent: '#ff00ff',
        error: '#ffff00',
        link: '#00ffff',
      }
    : getTheme(currentTheme, config.colors);

  // Apply theme as CSS variables
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--bg-color', themeColors.background);
    root.style.setProperty('--fg-color', themeColors.foreground);
    root.style.setProperty('--prompt-color', themeColors.prompt);
    root.style.setProperty('--accent-color', themeColors.accent);
    root.style.setProperty('--error-color', themeColors.error);
    root.style.setProperty('--link-color', themeColors.link);
  }, [themeColors]);

  // Save theme preference
  useEffect(() => {
    localStorage.setItem('terminal-theme', currentTheme);
  }, [currentTheme]);

  const addLines = useCallback((newLines: Omit<TerminalLine, 'id'>[]) => {
    setLines((prev) => [...prev, ...newLines.map(addLineId)]);
  }, []);

  // Animated line-by-line output
  const addLinesAnimated = useCallback(async (newLines: Omit<TerminalLine, 'id'>[]) => {
    if (newLines.length === 0) return;
    
    setIsTyping(true);
    typingCancelledRef.current = false;
    
    for (const line of newLines) {
      if (typingCancelledRef.current) break;
      setLines((prev) => [...prev, addLineId(line)]);
      await new Promise((r) => setTimeout(r, LINE_DELAY));
    }
    
    setIsTyping(false);
    // Refocus input after typing completes
    inputRef.current?.focus();
  }, []);

  const prompt = `${config.username}@${config.hostname}:~$`;

  // Boot sequence - runs once when component mounts
  useEffect(() => {
    if (!booting) return;
    
    let cancelled = false;
    const bootLines: Omit<TerminalLine, 'id'>[] = [];
    
    const runBoot = async () => {
      for (const step of bootSequence) {
        if (cancelled) return;
        if (step.text) {
          bootLines.push({ type: 'system', content: step.text });
          setLines(bootLines.map(addLineId));
        }
        await new Promise((r) => setTimeout(r, step.delay));
      }

      if (cancelled) return;
      
      // Add banner
      const bannerLines: Omit<TerminalLine, 'id'>[] = [
        { type: 'output', content: '' },
        ...config.ascii.map((line) => ({ type: 'ascii' as const, content: line })),
        { type: 'output', content: '' },
        { type: 'output', content: `Welcome to ${config.name}'s terminal portfolio.` },
        { type: 'output', content: '' },
        { type: 'system', content: "Type 'help' to explore available commands." },
        { type: 'output', content: '' },
      ];

      if (cancelled) return;
      setLines([...bootLines, ...bannerLines].map(addLineId));
      setBooting(false);
    };

    runBoot();
    
    return () => { cancelled = true; };
  }, [booting, config.ascii, config.name]);

  // Auto-scroll
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [lines]);

  // Focus input on click
  const handleTerminalClick = () => {
    inputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processCommand();
  };

  const processCommand = useCallback(async () => {
    if (booting || isTyping) return;

    const trimmedInput = input.trim();
    
    // Add the input line to terminal (instant)
    addLines([{ type: 'input', content: trimmedInput, prompt }]);
    setInput('');

    if (trimmedInput) {
      setHistory((prev) => [...prev, trimmedInput]);
      setHistoryIndex(-1);
    }

    // Execute command
    const result = executeCommand(trimmedInput, {
      config,
      currentTheme,
      setTheme: setCurrentTheme,
      clearTerminal: () => {
        typingCancelledRef.current = true;
        setLines([]);
        setIsTyping(false);
      },
      setHackerMode,
      hackerMode,
    });

    if (result.action === 'clear') {
      // Clear is instant - no animation
      typingCancelledRef.current = true;
      setLines([]);
      setIsTyping(false);
    } else if (result.action === 'rickroll') {
      await addLinesAnimated(result.lines);
      setTimeout(() => {
        window.location.href = RICKROLL_URL;
      }, 800);
    } else if (result.action === 'hacker-mode') {
      await addLinesAnimated(result.lines);
      setTimeout(() => {
        setHackerMode(true);
      }, 300);
    } else {
      // Animate output for all other commands
      await addLinesAnimated(result.lines);
    }
  }, [addLines, addLinesAnimated, booting, config, currentTheme, hackerMode, input, isTyping, prompt]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      processCommand();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const newIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(newIndex);
      setInput(history[newIndex]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;
      const newIndex = historyIndex + 1;
      if (newIndex >= history.length) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        setHistoryIndex(newIndex);
        setInput(history[newIndex]);
      }
    }
  };

  const renderLine = (line: TerminalLine) => {
    switch (line.type) {
      case 'input':
        return (
          <div key={line.id} className="terminal-line input-line">
            <span className="prompt">{line.prompt}</span>
            <span className="input-text">{line.content}</span>
          </div>
        );
      case 'output':
        return (
          <div key={line.id} className="terminal-line output-line">
            {line.content}
          </div>
        );
      case 'error':
        return (
          <div key={line.id} className="terminal-line error-line">
            {line.content}
          </div>
        );
      case 'system':
        return (
          <div key={line.id} className="terminal-line system-line">
            {line.content}
          </div>
        );
      case 'ascii':
        return (
          <div key={line.id} className="terminal-line ascii-line">
            {line.content}
          </div>
        );
      case 'link':
        return (
          <div key={line.id} className="terminal-line link-line">
            <a href={line.href} target="_blank" rel="noopener noreferrer">
              {line.content}
            </a>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`terminal-container ${hackerMode ? 'hacker-mode' : ''}`}
      onClick={handleTerminalClick}
    >
      <div className="crt-effect" />
      <div className="scanlines" />
      {hackerMode && <div className="matrix-rain" />}
      
      <div className="terminal-header">
        <div className="terminal-buttons">
          <span className="btn close" />
          <span className="btn minimize" />
          <span className="btn maximize" />
        </div>
        <div className="terminal-title">{config.title}</div>
        <div className="terminal-spacer" />
      </div>

      <div className="terminal-body" ref={terminalRef}>
        {lines.map(renderLine)}
        
        {!booting && (
          <form onSubmit={handleSubmit} className="input-form">
            <span className="prompt">{prompt}</span>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="terminal-input"
              autoFocus
              spellCheck={false}
              autoComplete="off"
            />
          </form>
        )}
      </div>
    </div>
  );
};
