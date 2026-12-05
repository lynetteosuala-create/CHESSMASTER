import { GoogleGenAI, Type } from '@google/genai';
import type { TutorLevel, TutorResponse } from '../src/types/chess';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function askChessTutor(params: {
  message: string;
  fen: string;
  pgn: string;
  turn: 'w' | 'b';
  legalMoves: string[];
  level: TutorLevel;
  history: Array<{ role: 'user' | 'tutor'; text: string }>;
}): Promise<TutorResponse> {
  const ai = getAiClient();

  const levelGuidance =
    params.level === 'beginner'
      ? 'Use warm, encouraging, crystal-clear everyday language. Avoid heavy jargon without defining it first. Focus on piece safety, center control, and basic rules.'
      : params.level === 'intermediate'
      ? 'Focus on tactical motifs (forks, pins, skewers, discovered attacks), piece activity, king safety, and concrete move calculation.'
      : 'Provide concise grandmaster-level strategic & positional evaluation: pawn structure, weak squares, prophylaxis, initiative, and concrete variations.';

  const systemInstruction = `You are the ChessMaster Interactive AI Chess Tutor.
${levelGuidance}
Always give accurate chess rules and analysis based strictly on the provided FEN position and legal moves list.
If suggesting a move or demonstration sequence on the board, ONLY include legal SAN moves starting from the current FEN (especially the first move in demoMoves and recommendedMove MUST be in the provided legalMoves list if a move is recommended).
Highlight relevant squares (standard algebraic squares like "e4", "d5", "f7") in highlightSquares (max 6 squares).
Keep explanations focused, structured, and genuinely helpful (around 80-180 words).`;

  const conversationSnippet = params.history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Student' : 'Tutor'}: ${h.text}`)
    .join('\n');

  const prompt = `Current Board FEN: ${params.fen}
Current PGN: ${params.pgn || '(Opening position)'}
Side to Move: ${params.turn === 'w' ? 'White' : 'Black'}
Sample Legal Moves (${params.legalMoves.length} total): ${params.legalMoves.slice(0, 45).join(', ')}

Recent Conversation:
${conversationSnippet || '(New session)'}

Student Question:
${params.message}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          explanation: {
            type: Type.STRING,
            description: 'Clear, accurate chess tutor response tailored to the learner level.',
          },
          recommendedMove: {
            type: Type.STRING,
            description: 'Best or illustrative next move in SAN from the current legalMoves list, or empty string if conceptual.',
          },
          highlightSquares: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Algebraic squares to highlight on the chessboard (e.g. ["e4", "f7"]).',
          },
          demoMoves: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Short 1-4 move SAN demonstration sequence starting from the current FEN.',
          },
          conceptTag: {
            type: Type.STRING,
            description: 'Short 1-3 word chess concept label (e.g. "Fork", "Center Control", "En Passant").',
          },
        },
        required: ['explanation', 'highlightSquares', 'demoMoves', 'conceptTag'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw) as Partial<TutorResponse>;

  const validSquare = (sq: string) => /^[a-h][1-8]$/.test(sq);
  return {
    explanation: parsed.explanation || 'Let us examine the active pieces and center squares in this position.',
    recommendedMove: parsed.recommendedMove ? parsed.recommendedMove : null,
    highlightSquares: Array.isArray(parsed.highlightSquares)
      ? parsed.highlightSquares.filter(validSquare).slice(0, 6)
      : [],
    demoMoves: Array.isArray(parsed.demoMoves) ? parsed.demoMoves.slice(0, 6) : [],
    conceptTag: parsed.conceptTag || 'Chess Principle',
  };
}
