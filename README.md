# R15quiz

**Create quizzes. Bring the whole room into the game.**

R15quiz is a free, self-hosted quiz game for classrooms. The same project supports a Windows PC host and an Android phone host. Players connect to the host device's Wi-Fi hotspot and join in their browser.

## Offline gameplay

- The host device runs the Node.js server.
- Players connect to the host device's hotspot or the same local Wi-Fi network.
- Questions, answers, timers and scores stay on the local network.
- No cloud account, paid service or internet connection is used during a game.
- Quizzes are saved as JSON files in the project's `quizzes/` folder and remain after the server is stopped.

The first dependency installation needs internet once. After that, hosting and playing on the local network works offline.

## Windows PC setup

Requirements: Windows 10/11 and Node.js LTS.

1. Install Node.js LTS if it is not already installed.
2. Open the project folder and run `npm install` once (or let `start.bat` do it).
3. Turn on Windows Mobile Hotspot if players will connect directly to the PC.
4. Double-click `start.bat`.
5. Open `http://localhost:3000` on the PC.
6. Players connect to the PC hotspot and open the local address shown on the host screen, followed by `/play`.

Keep the terminal window open during the game.

## Android phone setup

The phone runs the server through Termux. The browser is used for the host dashboard and the players' screens.

1. Install Termux from its official F-Droid or GitHub distribution. Avoid unofficial repackaged copies.
2. Open Termux and install Node.js:
   ```sh
   pkg update
   pkg install nodejs
   ```
3. Get the R15quiz project onto the phone (for example, download the repository ZIP and extract it, or clone it using Git).
4. In Termux, change directory into the extracted `R15quiz` project folder.
5. Install the project dependencies once:
   ```sh
   npm install
   ```
6. Turn on the phone's Wi-Fi hotspot. Keep mobile data/internet off if you want a fully offline game.
7. Start the server:
   ```sh
   bash start.sh
   ```
8. On the host phone, open `http://127.0.0.1:3000` in the browser.
9. Players connect to the phone's hotspot and open the local address shown on the host dashboard, followed by `/play`.

Keep Termux running while the game is active. Android may pause background apps, so keep Termux available and do not force-stop it.

## Host plays too

After creating a room, use **Join this quiz as a player** on the host dashboard. It opens the player screen with the room PIN filled in. Enter a nickname and join before starting the game. Keep the host dashboard open in its original tab to control the questions.

## Saved quizzes and backups

Quizzes are stored in the `quizzes/` folder on whichever device runs the server. Copy that folder to back up or transfer your quizzes. A quiz saved on the PC is not automatically copied to the phone, and vice versa.

## Current features

- Create and save quizzes locally.
- 2–4 answer options per question.
- Per-question timer.
- Six-digit room PIN.
- Live player list and answer progress.
- Locked player answers.
- Correct-answer reveal and leaderboard.
- Host can also join as a player from a second browser tab.
- Responsive player interface for phones.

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
├── start.bat            # Windows launcher
└── start.sh             # Android / Termux launcher
```

## Troubleshooting

- If players cannot connect, confirm they joined the host's hotspot and the server is still running.
- On Windows, allow Node.js through Windows Firewall on private networks.
- On Android, check that the phone hotspot allows connected devices to communicate with the host.
- The local address can vary by phone and hotspot configuration. Use the address displayed by R15quiz rather than assuming a fixed IP.
