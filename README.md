# Takipsilim — Philippine Folklore Social Deduction Game

A spooky-comedic Mafia / Werewolf web party game featuring Philippine mythological creatures, custom tarot illustrations, multi-device rooms (Room Code + QR Code), and Smart AI Bots.

## Features
- **3 Play Modes in One Engine:** Solo vs AI Bots, Friends + AI Bots, or Full Party (5–12 players)
- **10 Illustrated Folklore Roles:**
  - **Kampon ng Dilim (Monsters):** Manananggal, Tiktik, Sigbin
  - **Taumbayan (Barrio):** Babaylan, Albularyo, Marites, Barangay Tanod, Taumbayan
  - **Mga Ligaw (Neutrals):** Tikbalang, Mangkukulam
- **Auto-Moderator:** No human Game Master required—everyone plays!
- **Smart AI Bots:** Track clues, react when mentioned in Day chat, bluff as monsters, and bait votes as Tikbalang.

## Run Locally (Same Wi-Fi Multi-Device)
```bash
npm install
npm run dev
```
Open `http://localhost:3030` on your computer. When you create a party room, the Lobby automatically generates a QR code pointing to your local Wi-Fi IP (`http://<your-lan-ip>:3030/room/<CODE>`) so friends on the same Wi-Fi can scan and join on their phones.

## Deploy to Render
Includes `render.yaml`:
- **Build Command:** `npm install --include=dev && npm run build`
- **Start Command:** `npm start`
