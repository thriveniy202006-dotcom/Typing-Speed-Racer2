# Typing Speed Racer — Eclipse-ready website

A responsive typing-practice website built with Java 8+ (built-in `HttpServer`), HTML, CSS and vanilla JavaScript. The project keeps the simple Eclipse structure and does not require Maven or external Java libraries.

## Import and run in Eclipse
1. Extract `TypingSpeedRacer-Redesigned.zip`.
2. Open Eclipse → **File → Import → General → Existing Projects into Workspace**.
3. Select the extracted `TypingSpeedRacer` folder and finish.
4. Make sure the project uses a **JDK 8 or newer**.
5. Open `src/main/java/app/Main.java`.
6. Right-click inside the file → **Run As → Java Application**.
7. Open `http://localhost:8080` in Chrome or Edge.
8. To stop the website, click the red **Terminate** button in Eclipse's Console.

## What's included
- Redesigned responsive interface with a green/blue colour palette, colourful feature cards, rounded panels, mobile navigation and a learning page.
- Editable profile name. A profile name is requested before practice so completed sessions can be stored under a player.
- Quick Practice: random word or sentence.
- Levels: Easy, Medium and Hard sentence practice.
- Ranking Test: 15-second, 30-second, 1-minute and 2-minute rounds.
- Custom Text practice.
- Live green/red character feedback, next-character underline, live CPM, accuracy and mistake counters.
- Elapsed timers and ranking countdown timer.
- Result boards with WPM, CPM, accuracy, time and mistakes.
- Local leaderboard for each ranking duration, sorted by WPM and then accuracy.
- Progress dashboard with CPM, accuracy and WPM tabs, 14-day trend chart and recent records.
- Results and profile persist in the `data/` folder after the server is stopped and restarted.
- Ranking round text is stored by date and duration. Participants using the same running installation receive the same text for that round. Text lengths are 6, 15, 27 and 65 words for the four durations.

## Storage and leaderboard scope
This is a **local website with a local leaderboard**. Data is stored in plain files under `data/` (`profile.txt`, `results.csv`, and `rounds.properties`). It is not an online multi-computer leaderboard. To share rankings between different computers, the application must be deployed on a shared server with shared database storage and user authentication.

Back up the `data/` folder if you want to preserve the profile and practice history. Do not expose this development server directly to the public internet.

## Calculation rules
- CPM = total characters typed / elapsed minutes.
- WPM = CPM / 5.
- Accuracy = correctly matched typed characters / total characters typed × 100.
- Mistakes include every typed character that does not match the target at the same position, including extra characters typed beyond the target.
- Untyped trailing target characters are ignored.

## Project structure
```
TypingSpeedRacer/
  .project
  .classpath
  src/main/java/app/Main.java
  src/main/resources/web/index.html
  src/main/resources/web/style.css
  src/main/resources/web/app.js
  data/   (created automatically when the server runs)
  README.md
```

Google Fonts are used when an internet connection is available; system-font fallbacks are included for offline use.
