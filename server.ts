import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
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

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      if (!isTransient || attempt === retries) break;
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastErr;
}

interface AthleteContext {
  fullName?: string;
  age?: number;
  area?: string;
  preferredSport?: string;
  experienceLevel?: string;
  skillLevel?: string;
  trainingGoals?: string;
  monthlyBudget?: number;
  preferredTimings?: string;
}

interface CatalogCoach {
  id: string;
  listingType: string;
  name: string;
  sport: string;
  area: string;
  experienceYears: number;
  skillLevelsServed: string[];
  qualifications: string;
  programmes: string[];
  monthlyFee: number;
  timings: string[];
  verificationStatus: string;
  isSampleDemo: boolean;
}

interface CatalogFacility {
  id: string;
  name: string;
  sport: string;
  facilityType: string;
  area: string;
  pricingLabel: string;
  priceAmount: number;
  timings: string;
  amenities: string[];
  verificationStatus: string;
  isSampleDemo: boolean;
}

interface CatalogOpportunity {
  id: string;
  eventName: string;
  sport: string;
  category: string;
  organiser: string;
  area: string;
  eventDate: string;
  registrationDeadline: string;
  eligibility: string;
  fees: string;
  feeAmount: number;
  verificationStatus: string;
  isSampleDemo: boolean;
}

interface CatalogPayload {
  coachesAndAcademies: CatalogCoach[];
  facilities: CatalogFacility[];
  opportunities: CatalogOpportunity[];
}

function sanitizeString(val: unknown, maxLen = 400): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'sportbridge-ai', timestamp: new Date().toISOString() });
  });

  // AI-Powered Recommendation Engine grounded strictly in platform database records
  app.post('/api/ai/recommend', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        athlete?: AthleteContext;
        catalog?: CatalogPayload;
      };

      if (!body || !body.athlete || !body.catalog) {
        res.status(400).json({ error: 'Missing athlete profile or platform catalog context.' });
        return;
      }

      const ai = getGenAIClient();

      const athleteSummary = {
        fullName: sanitizeString(body.athlete.fullName, 80) || 'Athlete',
        age: typeof body.athlete.age === 'number' ? body.athlete.age : 18,
        area: sanitizeString(body.athlete.area, 60) || 'Ahmedabad',
        preferredSport: sanitizeString(body.athlete.preferredSport, 30) || 'Football',
        experienceLevel: sanitizeString(body.athlete.experienceLevel, 40) || 'Beginner',
        skillLevel: sanitizeString(body.athlete.skillLevel, 40) || 'Developing',
        trainingGoals: sanitizeString(body.athlete.trainingGoals, 400) || 'Improve core skills',
        monthlyBudget: typeof body.athlete.monthlyBudget === 'number' ? body.athlete.monthlyBudget : 2500,
        preferredTimings: sanitizeString(body.athlete.preferredTimings, 60) || 'Evening (4:30–7:00 PM)',
      };

      const coaches = Array.isArray(body.catalog.coachesAndAcademies)
        ? body.catalog.coachesAndAcademies.slice(0, 40)
        : [];
      const facilities = Array.isArray(body.catalog.facilities)
        ? body.catalog.facilities.slice(0, 40)
        : [];
      const opportunities = Array.isArray(body.catalog.opportunities)
        ? body.catalog.opportunities.slice(0, 40)
        : [];

      const prompt = `Analyze this Ahmedabad athlete's profile and recommend ONLY matching entries from the provided platform database JSON.

ATHLETE PROFILE:
${JSON.stringify(athleteSummary, null, 2)}

PLATFORM DATABASE RECORDS:
Coaches & Academies:
${JSON.stringify(coaches, null, 2)}

Facilities:
${JSON.stringify(facilities, null, 2)}

Opportunities (Competitions, Trials, Camps, Scholarships):
${JSON.stringify(opportunities, null, 2)}

STRICT GROUNDING RULES:
1. You MUST ONLY recommend items whose exact "id" exists in the PLATFORM DATABASE RECORDS above.
2. NEVER invent, fabricate, or extrapolate any coach, academy, facility, or event that is not in the provided JSON.
3. Calculate a realistic matchPercentage (0-100) based on sport match, monthlyBudget compatibility, Ahmedabad area proximity, skill/experience fit, and timings overlap.
4. If few or no listings fit the budget or sport well, clearly state that in "summary" and "insufficientDataNote" rather than forcing poor matches or inventing listings.
5. Keep reasons concise, factual, and directly tied to the athlete's profile and the listing's actual fields.`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are the SportBridge AI Recommendation Engine for Football and Athletics in Ahmedabad. You strictly match athletes to existing database records and never hallucinate organizations.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: {
                  type: Type.STRING,
                  description: '2-3 sentence personalized summary of matches for this athlete.',
                },
                insufficientDataNote: {
                  type: Type.STRING,
                  description: 'Clear explanation if any category lacks affordable or exact-fit listings.',
                },
                recommendedCoaches: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      matchPercentage: { type: Type.INTEGER },
                      reasons: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ['id', 'matchPercentage', 'reasons'],
                  },
                },
                recommendedFacilities: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      matchPercentage: { type: Type.INTEGER },
                      reasons: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ['id', 'matchPercentage', 'reasons'],
                  },
                },
                recommendedOpportunities: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      matchPercentage: { type: Type.INTEGER },
                      reasons: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ['id', 'matchPercentage', 'reasons'],
                  },
                },
              },
              required: [
                'summary',
                'insufficientDataNote',
                'recommendedCoaches',
                'recommendedFacilities',
                'recommendedOpportunities',
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      if (message === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable AI recommendations.',
        });
        return;
      }
      console.error('AI Recommend error:', err);
      res.status(500).json({ error: `Recommendation service error: ${message}` });
    }
  });

  // SportBridge Assistant Chatbot grounded strictly in platform database records
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        message?: string;
        history?: Array<{ role: string; text: string }>;
        athlete?: AthleteContext | null;
        catalog?: CatalogPayload;
      };

      const userMessage = sanitizeString(body?.message, 600);
      if (!userMessage) {
        res.status(400).json({ error: 'Please enter a question for SportBridge Assistant.' });
        return;
      }

      const ai = getGenAIClient();

      const coaches = Array.isArray(body.catalog?.coachesAndAcademies)
        ? body.catalog.coachesAndAcademies.slice(0, 40)
        : [];
      const facilities = Array.isArray(body.catalog?.facilities)
        ? body.catalog.facilities.slice(0, 40)
        : [];
      const opportunities = Array.isArray(body.catalog?.opportunities)
        ? body.catalog.opportunities.slice(0, 40)
        : [];

      const recentHistory = Array.isArray(body.history)
        ? body.history
            .slice(-6)
            .map((m) => `${m.role === 'user' ? 'Athlete' : 'Assistant'}: ${sanitizeString(m.text, 400)}`)
            .join('\n')
        : '';

      const prompt = `CONVERSATION HISTORY:
${recentHistory || '(New conversation)'}

CURRENT USER QUESTION:
${userMessage}

SIGNED-IN ATHLETE PROFILE (if any):
${body.athlete ? JSON.stringify(body.athlete) : 'Guest visitor'}

ACTUAL PLATFORM DATABASE (Ahmedabad Football & Athletics only):
Coaches & Academies: ${JSON.stringify(coaches)}
Facilities: ${JSON.stringify(facilities)}
Opportunities: ${JSON.stringify(opportunities)}

Respond clearly and concisely. Only cite entities that appear in the ACTUAL PLATFORM DATABASE above. Clearly mention if a listing is marked as sample/demo data ("isSampleDemo": true) and never claim sample listings are verified. If no listing matches the user's constraints (e.g., budget or area), state clearly that no matching listings are currently available in the platform database.`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are SportBridge Assistant, the AI sports guide for SportBridge AI in Ahmedabad, Gujarat. You only cover Football and Athletics. You must NEVER invent businesses, fees, timings, or tournaments. Base every factual claim strictly on the JSON database provided in the prompt.',
          },
        })
      );

      res.json({ reply: response.text ?? 'I could not generate a response right now.' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      if (message === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to use SportBridge Assistant.',
        });
        return;
      }
      console.error('AI Chat error:', err);
      res.status(500).json({ error: `Assistant error: ${message}` });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SportBridge AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
