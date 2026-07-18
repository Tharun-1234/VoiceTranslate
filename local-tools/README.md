# Local no-key speech pipeline

This backend does not use Gemini, OpenAI, Deepgram, or any other API key.

Place your local tool files here, or update `.env` to point at their real paths.

Expected default layout:

```text
local-tools/
  whisper/
    whisper-cli.exe
    ggml-base.bin
  ffmpeg/
    ffmpeg.exe
  piper/
    piper.exe
    voices/
      en_US-lessac-medium.onnx
```

Translation uses the `argos-translate` command from Argos Translate. Make sure the language packages you need are installed locally.

For a fast response, use a small STT model such as `ggml-base.bin` or `ggml-small.bin`, and keep the app's recording chunks short.
