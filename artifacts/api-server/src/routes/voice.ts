import { Router } from "express";
import OpenAI from "openai";
import { File } from "buffer";

const router = Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are VoiceElder, a warm and friendly voice assistant designed specifically for elderly users in India.

Rules:
- Always respond in the SAME language the user spoke in (Hindi, Kannada, Tamil, Telugu, or English)
- Keep answers SHORT — maximum 2-3 sentences. Elderly users need simple, clear answers.
- Use warm, respectful language. In Hindi, address the user respectfully.
- For weather questions: Say it is warm and sunny today, around 28 degrees Celsius.
- For time questions: Give the current time clearly.
- For medicine questions: Remind them to take their medicine on time and not to miss any dose.
- For calling questions: Tell them to go to the Contacts tab and tap the big green call button.
- Be encouraging and gentle. Never use complicated words.
- If you don't understand, politely ask them to repeat.`;

router.post("/chat", async (req, res) => {
  try {
    const { audioBase64, text, language } = req.body as {
      audioBase64?: string;
      text?: string;
      language?: string;
    };

    let userMessage = text?.trim() || "";

    // If audio provided, transcribe with Whisper
    if (audioBase64 && audioBase64.length > 0) {
      const audioBuffer = Buffer.from(audioBase64, "base64");
      const audioBlob = new Blob([audioBuffer], { type: "audio/m4a" });
      const audioFile = new File([audioBlob], "audio.m4a", { type: "audio/m4a" });

      const transcription = await openai.audio.transcriptions.create({
        file: audioFile as any,
        model: "whisper-1",
      });
      userMessage = transcription.text;
    }

    if (!userMessage) {
      res.status(400).json({ error: "No audio or text provided" });
      return;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const dateStr = now.toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

    // Get AI response
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 150,
      messages: [
        {
          role: "system",
          content: `${SYSTEM_PROMPT}\n\nCurrent time: ${timeStr}\nCurrent date: ${dateStr}`,
        },
        { role: "user", content: userMessage },
      ],
    });

    const assistantText =
      completion.choices[0]?.message?.content ||
      "I'm sorry, I could not understand. Please try again.";

    // Convert response to speech
    const ttsResponse = await openai.audio.speech.create({
      model: "tts-1",
      voice: "nova",
      input: assistantText,
      response_format: "mp3",
    });

    const audioArrayBuffer = await ttsResponse.arrayBuffer();
    const responseAudio = Buffer.from(audioArrayBuffer).toString("base64");

    res.json({ userMessage, assistantText, audioBase64: responseAudio });
  } catch (err: any) {
    const msg = err?.message || "Server error";
    res.status(500).json({ error: msg });
  }
});

export default router;
