I want this app to be a Customizable Terminal Styled Website for someone's personal portfolio.

The idea is that instead of offering a bland, vanilla website for someone to show off their work, as a developer it would be much more cool to offer an actual terminal interface that the user can interact with and learn about the user.

The UI should be very terminal-native in the sense of how the UX is, but we can experiment with the design elements that might not normally be seen in a terminal, it should be cool and fun and nice to look at.

Most of the configuration should be done in the config.json file.

```
{
  "ascii": [
    "██████╗ ██╗   ██╗ ██████╗",
    "██╔══██╗██║   ██║██╔════╝",
    "██║  ██║██║   ██║██║  ███╗",
    "██║  ██║██║   ██║██║   ██║",
    "██████╔╝╚██████╔╝╚██████╔╝",
    "╚═════╝  ╚═════╝  ╚═════╝",
  ],
  "title": "Dug's Terminal",
  "username": "guest",
  "hostname": "dug.dev",
  "password": "squirrel",
  "repoLink": "https://github.com/nasan016/webshell",
  "social": {
    "email": "dug@pixar.com",
    "github": "dugfromup",
    "linkedin": "dugthedog"
  },
  "aboutGreeting": "My name is Dug. I have just met you.",
  "projects": [
    [
      "Project Name",
      "Project Description",
      "Project Link"
    ],
    [
      "Another Project Name",
      "Another Project Description",
      "Another Project Link"
    ]
  ],
  "colors": {
      ...
  }
}
```