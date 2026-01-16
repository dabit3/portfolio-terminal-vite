import type { Config, TerminalLine, ThemeName } from '../types/config';
import { themeNames } from '../themes';

type CommandContext = {
  config: Config;
  currentTheme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  clearTerminal: () => void;
  setHackerMode: (enabled: boolean) => void;
  hackerMode: boolean;
};

type CommandResult = {
  lines: Omit<TerminalLine, 'id'>[];
  action?: 'clear' | 'rickroll' | 'hacker-mode';
};

type CommandHandler = (args: string[], ctx: CommandContext) => CommandResult;

const generateId = () => Math.random().toString(36).substr(2, 9);

const createLine = (type: TerminalLine['type'], content: string, href?: string): Omit<TerminalLine, 'id'> => ({
  type,
  content,
  href,
});

const helpCommand: CommandHandler = () => ({
  lines: [
    createLine('output', ''),
    createLine('output', 'Available commands:'),
    createLine('output', ''),
    createLine('output', '  help        Show this help message'),
    createLine('output', '  banner      Display the ASCII banner'),
    createLine('output', '  about       Learn about me'),
    createLine('output', '  projects    View my projects'),
    createLine('output', '  social      Get my social links'),
    createLine('output', '  whoami      Display current user'),
    createLine('output', '  ls          List available sections'),
    createLine('output', '  cat <file>  Open a link (try: cat github)'),
    createLine('output', '  theme       List available themes'),
    createLine('output', '  theme <n>   Switch to a theme'),
    createLine('output', '  repo        View this site\'s source code'),
    createLine('output', '  clear       Clear the terminal'),
    createLine('output', '  exit        Exit the terminal'),
    createLine('output', '  sudo        Run with elevated privileges'),
    createLine('output', ''),
  ],
});

const bannerCommand: CommandHandler = (_, ctx) => ({
  lines: [
    createLine('output', ''),
    ...ctx.config.ascii.map((line) => createLine('ascii', line)),
    createLine('output', ''),
    createLine('output', `Welcome to ${ctx.config.name}'s terminal portfolio.`),
    createLine('output', ''),
  ],
});

const aboutCommand: CommandHandler = (_, ctx) => ({
  lines: [
    createLine('output', ''),
    ...ctx.config.aboutGreeting.split('\n').map((line) => createLine('output', line)),
    createLine('output', ''),
  ],
});

const projectsCommand: CommandHandler = (_, ctx) => ({
  lines: [
    createLine('output', ''),
    createLine('output', 'My Projects:'),
    createLine('output', ''),
    ...ctx.config.projects.flatMap((project, i) => [
      createLine('output', `  ${i + 1}. ${project.name}`),
      createLine('output', `     ${project.description}`),
      createLine('link', `     → ${project.link}`, project.link),
      createLine('output', ''),
    ]),
  ],
});

const socialCommand: CommandHandler = (_, ctx) => ({
  lines: [
    createLine('output', ''),
    createLine('output', 'Connect with me:'),
    createLine('output', ''),
    createLine('link', `  📧 Email: ${ctx.config.social.email}`, `mailto:${ctx.config.social.email}`),
    createLine('link', `  🐙 GitHub: github.com/${ctx.config.social.github}`, `https://github.com/${ctx.config.social.github}`),
    createLine('link', `  💼 LinkedIn: linkedin.com/in/${ctx.config.social.linkedin}`, `https://linkedin.com/in/${ctx.config.social.linkedin}`),
    createLine('output', ''),
  ],
});

const whoamiCommand: CommandHandler = (_, ctx) => ({
  lines: [createLine('output', ctx.config.username)],
});

const lsCommand: CommandHandler = () => ({
  lines: [
    createLine('output', ''),
    createLine('output', 'about.txt    projects.txt    social.txt    github    linkedin    email'),
    createLine('output', ''),
  ],
});

const catCommand: CommandHandler = (args, ctx) => {
  const target = args[0]?.toLowerCase();
  
  if (!target) {
    return { lines: [createLine('error', 'Usage: cat <file>. Try: cat github')] };
  }

  const links: Record<string, { url: string; label: string }> = {
    github: { url: `https://github.com/${ctx.config.social.github}`, label: 'Opening GitHub...' },
    linkedin: { url: `https://linkedin.com/in/${ctx.config.social.linkedin}`, label: 'Opening LinkedIn...' },
    email: { url: `mailto:${ctx.config.social.email}`, label: 'Opening email client...' },
    'about.txt': { url: '', label: '' },
    'projects.txt': { url: '', label: '' },
    'social.txt': { url: '', label: '' },
  };

  // Handle project links by index or name
  const projectIndex = parseInt(target) - 1;
  if (!isNaN(projectIndex) && ctx.config.projects[projectIndex]) {
    const project = ctx.config.projects[projectIndex];
    window.open(project.link, '_blank');
    return { lines: [createLine('output', `Opening ${project.name}...`)] };
  }

  const projectByName = ctx.config.projects.find(
    (p) => p.name.toLowerCase().includes(target)
  );
  if (projectByName) {
    window.open(projectByName.link, '_blank');
    return { lines: [createLine('output', `Opening ${projectByName.name}...`)] };
  }

  if (target === 'about.txt') {
    return aboutCommand([], ctx);
  }
  if (target === 'projects.txt') {
    return projectsCommand([], ctx);
  }
  if (target === 'social.txt') {
    return socialCommand([], ctx);
  }

  const link = links[target];
  if (link && link.url) {
    window.open(link.url, '_blank');
    return { lines: [createLine('output', link.label)] };
  }

  return { lines: [createLine('error', `cat: ${target}: No such file or directory`)] };
};

const themeCommand: CommandHandler = (args, ctx) => {
  const themeName = args[0]?.toLowerCase() as ThemeName;

  if (!themeName) {
    return {
      lines: [
        createLine('output', ''),
        createLine('output', 'Available themes:'),
        createLine('output', ''),
        ...themeNames.map((name) =>
          createLine('output', `  ${name === ctx.currentTheme ? '● ' : '  '}${name}`)
        ),
        createLine('output', ''),
        createLine('output', 'Usage: theme <name>'),
        createLine('output', ''),
      ],
    };
  }

  if (!themeNames.includes(themeName)) {
    return {
      lines: [createLine('error', `Unknown theme: ${themeName}. Type 'theme' to see available themes.`)],
    };
  }

  ctx.setTheme(themeName);
  return { lines: [createLine('output', `Theme switched to: ${themeName}`)] };
};

const repoCommand: CommandHandler = (_, ctx) => {
  window.open(ctx.config.repoLink, '_blank');
  return { lines: [createLine('output', 'Opening repository...')] };
};

const clearCommand: CommandHandler = () => ({
  lines: [],
  action: 'clear',
});

const exitCommand: CommandHandler = () => ({
  lines: [createLine('output', 'Goodbye! Redirecting...')],
  action: 'rickroll',
});

let sudoAttempts = 0;

const sudoCommand: CommandHandler = (args, ctx) => {
  const password = args[0];

  if (!password) {
    return {
      lines: [
        createLine('output', ''),
        createLine('output', '[sudo] password required for elevated access'),
        createLine('output', 'Usage: sudo <password>'),
        createLine('output', ''),
      ],
    };
  }

  if (password === ctx.config.password) {
    return {
      lines: [
        createLine('output', ''),
        createLine('system', '█▀▀ █▀█ █▀█ █▀▀ █▀ █▀   █▀▀ █▀█ ▄▀█ █▄░█ ▀█▀ █▀▀ █▀▄'),
        createLine('system', '█▀░ █▀▄ █▄█ █▄▄ ██▄ ▄█   █▄█ █▀▄ █▀█ █░▀█ ░█░ ██▄ █▄▀'),
        createLine('output', ''),
        createLine('system', 'INITIATING HACKER MODE...'),
        createLine('output', ''),
      ],
      action: 'hacker-mode',
    };
  }

  sudoAttempts++;
  const messages = [
    'Access denied. Nice try though.',
    'Still wrong. Keep guessing!',
    'Nope. Maybe try "help" for hints?',
    'Incorrect. Are you sure you\'re a hacker?',
    'Access denied. The password is definitely not "password".',
  ];

  return {
    lines: [
      createLine('error', messages[sudoAttempts % messages.length]),
    ],
  };
};

const commands: Record<string, CommandHandler> = {
  help: helpCommand,
  banner: bannerCommand,
  about: aboutCommand,
  projects: projectsCommand,
  social: socialCommand,
  whoami: whoamiCommand,
  ls: lsCommand,
  cat: catCommand,
  theme: themeCommand,
  repo: repoCommand,
  clear: clearCommand,
  exit: exitCommand,
  sudo: sudoCommand,
};

export const executeCommand = (
  input: string,
  ctx: CommandContext
): CommandResult => {
  const trimmed = input.trim();
  if (!trimmed) {
    return { lines: [] };
  }

  const [cmd, ...args] = trimmed.split(/\s+/);
  const command = commands[cmd.toLowerCase()];

  if (!command) {
    return {
      lines: [
        createLine('error', `Command not found: ${cmd}. Type 'help' for available commands.`),
      ],
    };
  }

  return command(args, ctx);
};

export const addLineId = (line: Omit<TerminalLine, 'id'>): TerminalLine => ({
  ...line,
  id: generateId(),
});
