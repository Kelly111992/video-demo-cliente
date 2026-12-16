# video-demo-cliente

*[Leer en español](README.md)*

A Claude Code skill that turns your web app into a client-ready demo video: the real app in use, with a visible pointer, highlight boxes on what matters, Spanish voice-over, subtitles and a cover slide. You say what you want to explain; Claude writes the script, records the app and assembles a 1080p MP4.

Built for freelance developers and agencies who need to show a client what was delivered, or train the client's team on how to use it. The narration and on-screen text are in Spanish, aimed at Latin American clients.

## What it does

1. **Asks first** what you want to explain, who will watch it, where the app runs, length, voice, mascot and branding.
2. **Shows you a visual script** (`guion.html`) with screenshots of every scene to approve before anything is recorded. Changing a line here costs nothing.
3. **Rehearses** the recording with placeholder silence, so timing and highlights are checked for free.
4. **Generates the voice** with Google Gemini text-to-speech (free API key) and checks the audio against the script.
5. **Delivers the MP4** in the video's `salida/` folder.

## Safety by design

- Records only on `localhost` or on an environment you explicitly declare as a demo, because the scenes really create, edit and delete data. It refuses to record anywhere else.
- Your Google API key is entered by you in your own terminal and saved to a local `.env` with restricted permissions. It never goes into the chat.
- Reminds you that with a free Gemini key, Google may use what it receives, so no personal or confidential data goes in the script.
- Never sends or publishes the video on its own.

## Install

```
git clone https://github.com/Kelly111992/video-demo-cliente.git ~/.claude/skills/video-demo-cliente
```

Then open a new Claude Code session. Requires Node 20.12+ and git; the recording browser (Playwright) and ffmpeg are installed per video if missing.

## Use

In Claude Code, in your own words:

> Make a video showing the client how to register an order. The app is in ~/projects/orders.

## Try it

```
node ~/.claude/skills/video-demo-cliente/scripts/iniciar.mjs ~/video-test --ejemplo
cd ~/video-test
node app.mjs                     # sample app; leave it running and open another terminal here
node motor/voz.mjs borrador      # no API quota used
node partes/pedidos.mjs && node motor/componer.mjs && node motor/unir.mjs
```

This produces a 25-second sample video, without voice, in `salida/`.

## License

[MIT](LICENSE)
