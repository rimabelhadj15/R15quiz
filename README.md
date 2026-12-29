# R15quiz

**Create quizzes. Bring the whole room into the game.**

R15quiz is a lightweight, self-hosted quiz game for classrooms. Your Windows PC runs the server and creates a Wi-Fi hotspot. Players connect their phones to that hotspot and open the local player page.

## The important part: it works without internet during the game

- The host PC runs the Node.js server.
- Phones connect to the PC's Windows Mobile Hotspot.
- The host and players communicate over the local Wi-Fi network.
- Questions, answers, timers and scores stay on the local network.
- No cloud account, external API or internet connection is used by the game.

The first `npm install` needs internet to download the two server packages. After that, the quiz can run offline. The browser files and Socket.IO client are served by your PC.

## Requirements

- Windows 10 PC
- Node.js LTS installed
- VS Code (optional, for editing)

## First-time setup

1. Install Node.js LTS from https://nodejs.org/ if it is not already installed.
2. Open the R15quiz folder in VS Code.
3. Open Terminal → New Terminal.
4. Run `npm install`.
5. Double-click `start.bat`, or run `npm start` in the terminal.
6. On the PC, open **http://localhost:3000**.

You only need to install the packages once. Do not close the server terminal while a game is running.

## Start a classroom game

1. On Windows, turn on **Mobile hotspot** in Settings → Network & Internet → Mobile hotspot.
2. Start R15quiz on the PC.
3. Open **http://localhost:3000** on the PC.
4. Create a quiz or select the included R15quiz Demo.
5. Share the six-digit PIN with the class.
6. Players connect to the PC hotspot and open the local address shown on the host screen, followed by `/play`.
7. Start the game when everyone has joined.

### Finding the phone address

R15quiz tries to detect the PC's local IPv4 address automatically. If the shown address does not work, open Command Prompt and run:

```bat
ipconfig
```

Find the **Wireless LAN adapter Local Area Connection*** used by Mobile Hotspot and check its IPv4 address. On many Windows 10 setups it is `192.168.137.1`, but use the address shown on your PC rather than assuming it.

If phones cannot open the page, check that:
- The phone is connected to the PC hotspot, not another Wi-Fi network.
- The R15quiz server is still running.
- Windows Firewall allows Node.js on **Private networks**.
- The hotspot allows connected devices to communicate with the PC.

## Current features

- Create and save quizzes locally as JSON files.
- 2–4 answer options per question.
- Per-question timer.
- Six-digit room PIN.
- Live player list.
- Locked player answers.
- Live answer count and answer distribution.
- Correct-answer reveal and leaderboard.
- Mobile-friendly player interface.

## Project structure

```text
R15quiz/
├── quizzes/             # Saved quiz data (JSON)
├── public/
│   ├── css/style.css
│   ├── js/host.js
│   ├── js/player.js
│   ├── index.html
│   └── player.html
├── server.js
├── package.json
└── start.bat
```

## Notes

- GitHub stores the source code; it does not host the live game.
- GitHub Pages is not used for the live quiz because this project needs a local Node.js server.
- Keep the server window open during play.
