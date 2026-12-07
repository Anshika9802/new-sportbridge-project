import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isDevCommand =
  process.env.NODE_ENV === 'development' ||
  process.env.npm_lifecycle_event === 'dev' ||
  process.execArgv.some((arg) => arg.includes('tsx'));
const isProduction =
  process.env.NODE_ENV === 'production' ||
  Boolean(process.env.K_SERVICE) ||
  process.env.npm_lifecycle_event === 'start' ||
  !isDevCommand;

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

function isUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('503') || msg.includes('UNAVAILABLE');
}

function extractHttpError(err: unknown, prefix: string): { status: number; error: string } {
  const message = err instanceof Error ? err.message : 'Unknown error';
  if (message === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable AI features.',
    };
  }
  if (message.includes('503') || message.includes('UNAVAILABLE')) {
    return {
      status: 503,
      error: `${prefix}: Gemini AI model is temporarily experiencing high demand (503 UNAVAILABLE). Please try again shortly.`,
    };
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      error: `${prefix}: AI request quota temporarily exceeded (429). Please wait a moment and try again.`,
    };
  }
  return {
    status: 500,
    error: `${prefix}: ${message}`,
  };
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: string;
    config: NonNullable<Parameters<GoogleGenAI['models']['generateContent']>[0]['config']>;
  }
) {
  try {
    return await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: params.contents,
        config: params.config,
      })
    );
  } catch (primaryErr) {
    if (!isUnavailableError(primaryErr)) {
      throw primaryErr;
    }
    return await withRetry(
      () =>
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: params.contents,
          config: params.config,
        }),
      1
    );
  }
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
  experienceLevelsServed?: string[];
  ageGroups?: string[];
  coachingCategory?: string;
  specialisations?: string[];
  skillLevelsServed: string[];
  qualifications: string;
  programmes: string[];
  monthlyFee: number;
  timings: string[];
  contactEmail?: string;
  contactPhone?: string;
  verificationStatus: string;
  isSampleDemo: boolean;
  isDemo?: boolean;
  dataType?: string;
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
  contactInfo?: string;
  verificationStatus: string;
  isSampleDemo: boolean;
  isDemo?: boolean;
  dataType?: string;
}

interface CatalogOpportunity {
  id: string;
  eventName: string;
  sport: string;
  category: string;
  organiser: string;
  venue?: string;
  area: string;
  eventDate: string;
  registrationDeadline: string;
  eligibility: string;
  fees: string;
  feeAmount: number;
  applicationInstructions?: string;
  verificationStatus: string;
  isSampleDemo: boolean;
  isDemo?: boolean;
  dataType?: string;
}

interface CatalogAthleteProfile {
  id: string;
  fullName: string;
  age: number;
  area: string;
  preferredSport: string;
  experienceLevel: string;
  skillLevel: string;
  trainingGoals: string;
  monthlyBudget: number;
  preferredTimings: string;
  previousAchievements?: string;
  isDemo?: boolean;
  dataType?: string;
}

interface CatalogPayload {
  coachesAndAcademies: CatalogCoach[];
  facilities: CatalogFacility[];
  opportunities: CatalogOpportunity[];
  athleteProfiles?: CatalogAthleteProfile[];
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

      const rawAge = typeof body.athlete.age === 'number' ? body.athlete.age : 18;
      const rawBudget = typeof body.athlete.monthlyBudget === 'number' ? body.athlete.monthlyBudget : 2500;
      if (Number.isNaN(rawAge) || rawAge < 6 || rawAge > 75) {
        res.status(400).json({ error: 'Athlete age must be between 6 and 75.' });
        return;
      }
      if (Number.isNaN(rawBudget) || rawBudget < 0) {
        res.status(400).json({ error: 'Monthly budget cannot be negative.' });
        return;
      }

      const coaches = Array.isArray(body.catalog.coachesAndAcademies)
        ? body.catalog.coachesAndAcademies.slice(0, 60)
        : [];
      const facilities = Array.isArray(body.catalog.facilities)
        ? body.catalog.facilities.slice(0, 60)
        : [];
      const opportunities = Array.isArray(body.catalog.opportunities)
        ? body.catalog.opportunities.slice(0, 60)
        : [];

      if (coaches.length === 0 && facilities.length === 0 && opportunities.length === 0) {
        res.json({
          summary:
            'No live coaches, academies, facilities, or opportunities are currently available in the SportBridge AI database.',
          insufficientDataNote:
            'Because SportBridge AI never invents providers or trials, no recommendations can be generated until listings are added or Sample Preview Mode is enabled.',
          recommendedCoaches: [],
          recommendedFacilities: [],
          recommendedOpportunities: [],
        });
        return;
      }

      const ai = getGenAIClient();

      const athleteSummary = {
        fullName: sanitizeString(body.athlete.fullName, 80) || 'Athlete',
        age: Math.round(rawAge),
        area: sanitizeString(body.athlete.area, 60) || 'Ahmedabad',
        preferredSport: sanitizeString(body.athlete.preferredSport, 30) || 'Football',
        experienceLevel: sanitizeString(body.athlete.experienceLevel, 40) || 'Beginner',
        skillLevel: sanitizeString(body.athlete.skillLevel, 40) || 'Developing',
        trainingGoals: sanitizeString(body.athlete.trainingGoals, 400) || 'Improve core skills',
        monthlyBudget: Math.round(rawBudget),
        preferredTimings: sanitizeString(body.athlete.preferredTimings, 60) || 'Evening (4:30–7:00 PM)',
      };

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
3. Prefer genuine "verified" listings ahead of "pending" and "sample_demo" (DEMO) listings. Whenever a recommended item has "isDemo": true or "dataType": "DEMO", explicitly state [DEMO] in its reasoning and NEVER present it as a genuine verified business.
4. Calculate a realistic matchPercentage (0-100) based on sport match, age group / experience / skill fit, monthlyBudget compatibility, Ahmedabad locality proximity, and timings overlap.
5. For every recommended item, provide 2-4 crisp bullet reasons explaining specifically WHY it matches the athlete's requirements (budget, locality, age/experience, timings, or goals).
6. If few or no listings fit the budget or sport well, clearly state that in "summary" and "insufficientDataNote" rather than forcing poor matches or inventing listings.`;

      const response = await generateWithFallback(ai, {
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
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        summary?: string;
        insufficientDataNote?: string;
        recommendedCoaches?: Array<{ id: string; matchPercentage: number; reasons: string[] }>;
        recommendedFacilities?: Array<{ id: string; matchPercentage: number; reasons: string[] }>;
        recommendedOpportunities?: Array<{ id: string; matchPercentage: number; reasons: string[] }>;
      };

      const coachIds = new Set(coaches.map((c) => c.id));
      const facIds = new Set(facilities.map((f) => f.id));
      const oppIds = new Set(opportunities.map((o) => o.id));

      const sanitizeItems = (
        items: Array<{ id: string; matchPercentage: number; reasons: string[] }> | undefined,
        validIds: Set<string>
      ) =>
        (Array.isArray(items) ? items : [])
          .filter((item) => item && typeof item.id === 'string' && validIds.has(item.id))
          .map((item) => ({
            id: item.id,
            matchPercentage: Math.min(100, Math.max(0, Math.round(Number(item.matchPercentage) || 0))),
            reasons: Array.isArray(item.reasons)
              ? item.reasons.map((r) => String(r).trim()).filter(Boolean).slice(0, 5)
              : [],
          }));

      res.json({
        summary: parsed.summary || 'Recommendation analysis completed.',
        insufficientDataNote: parsed.insufficientDataNote || '',
        recommendedCoaches: sanitizeItems(parsed.recommendedCoaches, coachIds),
        recommendedFacilities: sanitizeItems(parsed.recommendedFacilities, facIds),
        recommendedOpportunities: sanitizeItems(parsed.recommendedOpportunities, oppIds),
      });
    } catch (err: unknown) {
      console.error('AI Recommend error:', err);
      const { status, error } = extractHttpError(err, 'Recommendation service error');
      res.status(status).json({ error });
    }
  });

  // SportBridge Assistant Chatbot grounded strictly in platform database records (coaches, academies, facilities, opportunities, and sample athlete profiles)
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

      const rawCoaches = Array.isArray(body.catalog?.coachesAndAcademies)
        ? body.catalog.coachesAndAcademies.slice(0, 80)
        : [];
      const rawFacilities = Array.isArray(body.catalog?.facilities)
        ? body.catalog.facilities.slice(0, 80)
        : [];
      const rawOpportunities = Array.isArray(body.catalog?.opportunities)
        ? body.catalog.opportunities.slice(0, 80)
        : [];
      const rawAthletes = Array.isArray(body.catalog?.athleteProfiles)
        ? body.catalog.athleteProfiles.slice(0, 80)
        : [];

      // Sanitize payloads explicitly (never allow private guardian PII or arbitrary prompt-injection blobs)
      const coaches = rawCoaches
        .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string')
        .map((c) => ({
          id: sanitizeString(c.id, 60),
          listingType: sanitizeString(c.listingType, 20),
          name: sanitizeString(c.name, 100),
          sport: sanitizeString(c.sport, 30),
          area: sanitizeString(c.area, 60),
          experienceYears: Number(c.experienceYears) || 0,
          coachingCategory: sanitizeString(c.coachingCategory, 80),
          specialisations: Array.isArray(c.specialisations) ? c.specialisations.slice(0, 5).map((s) => sanitizeString(s, 50)) : [],
          ageGroups: Array.isArray(c.ageGroups) ? c.ageGroups.slice(0, 6).map((s) => sanitizeString(s, 20)) : [],
          experienceLevelsServed: Array.isArray(c.experienceLevelsServed) ? c.experienceLevelsServed.slice(0, 5).map((s) => sanitizeString(s, 30)) : [],
          skillLevelsServed: Array.isArray(c.skillLevelsServed) ? c.skillLevelsServed.slice(0, 5).map((s) => sanitizeString(s, 30)) : [],
          qualifications: sanitizeString(c.qualifications, 120),
          programmes: Array.isArray(c.programmes) ? c.programmes.slice(0, 4).map((p) => sanitizeString(p, 80)) : [],
          monthlyFee: Number(c.monthlyFee) || 0,
          timings: Array.isArray(c.timings) ? c.timings.slice(0, 3).map((t) => sanitizeString(t, 40)) : [],
          contactEmail: sanitizeString(c.contactEmail, 80),
          verificationStatus: sanitizeString(c.verificationStatus, 20),
          isDemo: Boolean(c.isDemo || c.dataType === 'DEMO' || c.isSampleDemo),
          dataType: c.dataType === 'DEMO' || c.isDemo || c.isSampleDemo ? 'DEMO' : 'LIVE',
        }));

      const facilities = rawFacilities
        .filter((f) => f && typeof f.id === 'string' && typeof f.name === 'string')
        .map((f) => ({
          id: sanitizeString(f.id, 60),
          name: sanitizeString(f.name, 100),
          sport: sanitizeString(f.sport, 30),
          facilityType: sanitizeString(f.facilityType, 60),
          area: sanitizeString(f.area, 60),
          pricingLabel: sanitizeString(f.pricingLabel, 80),
          priceAmount: Number(f.priceAmount) || 0,
          timings: sanitizeString(f.timings, 80),
          amenities: Array.isArray(f.amenities) ? f.amenities.slice(0, 6).map((a) => sanitizeString(a, 50)) : [],
          contactInfo: sanitizeString(f.contactInfo, 100),
          verificationStatus: sanitizeString(f.verificationStatus, 20),
          isDemo: Boolean(f.isDemo || f.dataType === 'DEMO' || f.isSampleDemo),
          dataType: f.dataType === 'DEMO' || f.isDemo || f.isSampleDemo ? 'DEMO' : 'LIVE',
        }));

      const opportunities = rawOpportunities
        .filter((o) => o && typeof o.id === 'string' && typeof o.eventName === 'string')
        .map((o) => ({
          id: sanitizeString(o.id, 60),
          eventName: sanitizeString(o.eventName, 120),
          sport: sanitizeString(o.sport, 30),
          category: sanitizeString(o.category, 60),
          organiser: sanitizeString(o.organiser, 100),
          venue: sanitizeString(o.venue, 100),
          area: sanitizeString(o.area, 60),
          eventDate: sanitizeString(o.eventDate, 40),
          registrationDeadline: sanitizeString(o.registrationDeadline, 40),
          eligibility: sanitizeString(o.eligibility, 140),
          fees: sanitizeString(o.fees, 60),
          feeAmount: Number(o.feeAmount) || 0,
          applicationInstructions: sanitizeString(o.applicationInstructions, 180),
          verificationStatus: sanitizeString(o.verificationStatus, 20),
          isDemo: Boolean(o.isDemo || o.dataType === 'DEMO' || o.isSampleDemo),
          dataType: o.dataType === 'DEMO' || o.isDemo || o.isSampleDemo ? 'DEMO' : 'LIVE',
        }));

      const athleteProfiles = rawAthletes
        .filter((a) => a && typeof a.id === 'string' && typeof a.fullName === 'string')
        .map((a) => ({
          id: sanitizeString(a.id, 60),
          fullName: sanitizeString(a.fullName, 80),
          age: Number(a.age) || 0,
          area: sanitizeString(a.area, 60),
          preferredSport: sanitizeString(a.preferredSport, 30),
          experienceLevel: sanitizeString(a.experienceLevel, 40),
          skillLevel: sanitizeString(a.skillLevel, 40),
          trainingGoals: sanitizeString(a.trainingGoals, 220),
          monthlyBudget: Number(a.monthlyBudget) || 0,
          preferredTimings: sanitizeString(a.preferredTimings, 50),
          previousAchievements: sanitizeString(a.previousAchievements, 120),
          isDemo: Boolean(a.isDemo || a.dataType === 'DEMO'),
          dataType: a.dataType === 'DEMO' || a.isDemo ? 'DEMO' : 'LIVE',
        }));

      if (
        coaches.length === 0 &&
        facilities.length === 0 &&
        opportunities.length === 0 &&
        athleteProfiles.length === 0
      ) {
        res.json({
          reply:
            'There are currently 0 active coaches, academies, facilities, opportunities, or demo athlete profiles in the active SportBridge AI catalog. Enable Public Demo Mode in the top banner to search all 61 fictional Ahmedabad demonstration records.',
          matchedCoachIds: [],
          matchedFacilityIds: [],
          matchedOpportunityIds: [],
          matchedAthleteIds: [],
        });
        return;
      }

      const ai = getGenAIClient();

      const recentHistory = Array.isArray(body.history)
        ? body.history
            .slice(-6)
            .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${sanitizeString(m.text, 450)}`)
            .join('\n')
        : '';

      const signedInContext = body.athlete
        ? {
            age: Number(body.athlete.age) || undefined,
            area: sanitizeString(body.athlete.area, 60),
            preferredSport: sanitizeString(body.athlete.preferredSport, 30),
            experienceLevel: sanitizeString(body.athlete.experienceLevel, 40),
            skillLevel: sanitizeString(body.athlete.skillLevel, 40),
            trainingGoals: sanitizeString(body.athlete.trainingGoals, 200),
            monthlyBudget: Number(body.athlete.monthlyBudget) || undefined,
            preferredTimings: sanitizeString(body.athlete.preferredTimings, 50),
          }
        : null;

      const prompt = `CONVERSATION HISTORY:
${recentHistory || '(New conversation)'}

CURRENT USER QUESTION:
${userMessage}

SIGNED-IN ATHLETE PREFERENCES (if signed in):
${signedInContext ? JSON.stringify(signedInContext) : 'Public website visitor'}

SPORTBRIDGE AI CATALOG (Ahmedabad Football & Athletics):
1. Coaches & Academies (${coaches.length}):
${JSON.stringify(coaches)}

2. Sports Facilities (${facilities.length}):
${JSON.stringify(facilities)}

3. Competitions, Trials, Scholarships & Training Camps (${opportunities.length}):
${JSON.stringify(opportunities)}

4. Sample Athlete Profiles (${athleteProfiles.length}):
${JSON.stringify(athleteProfiles)}

RESPONSE GUIDELINES:
1. Answer naturally and concisely, directly addressing the user's question (academies, coaches, facilities, competitions/trials, scholarships/camps, or sample athlete profiles).
2. Recommend ONLY records present in the JSON lists above, giving clear explanations of WHY each recommendation fits (e.g., sport, fee/budget, area, age bracket, eligibility, specialisations, or athlete goals).
3. ALWAYS copy fees, dates, deadlines, areas, and organiser/provider names accurately from the JSON. NEVER invent phone numbers, email addresses, fees, discounts, or organisations not in the dataset.
4. Clearly distinguish fictional demo data vs verified real-world data: label any record with "isDemo": true or "dataType": "DEMO" as [DEMO DATA] (fictional demonstration sample) and only label "verificationStatus": "verified" with isDemo: false as [VERIFIED]. Note clearly when real-world verified contact details are unavailable because a record is fictional demo data.
5. If requested sport/feature/data does not exist in the catalog (e.g., Cricket, Swimming, or a missing detail), clearly state it is unavailable in the current dataset.
6. Return the exact matching record IDs in matchedCoachIds, matchedFacilityIds, matchedOpportunityIds, and matchedAthleteIds so the UI can display interactive cards alongside your answer (max 5 IDs per array).`;

      const response = await generateWithFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            'You are SportBridge Assistant, an AI sports advisor for SportBridge AI in Ahmedabad, Gujarat (Football & Athletics only). You strictly ground every answer in the provided JSON dataset, explain why recommendations match, never hallucinate fees or contact details, never expose private guardian info, and always distinguish [DEMO DATA] fictional records from [VERIFIED] real-world listings.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  'Natural language answer grounded in the dataset with clear explanations, exact fees/dates, [DEMO DATA] vs [VERIFIED] labels, and honest unavailability notes.',
              },
              matchedCoachIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exact IDs of recommended coaches or academies cited in the reply.',
              },
              matchedFacilityIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exact IDs of recommended sports facilities cited in the reply.',
              },
              matchedOpportunityIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Exact IDs of competitions, trials, scholarships, or training camps cited in the reply.',
              },
              matchedAthleteIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exact IDs of sample athlete profiles cited in the reply.',
              },
            },
            required: [
              'reply',
              'matchedCoachIds',
              'matchedFacilityIds',
              'matchedOpportunityIds',
              'matchedAthleteIds',
            ],
          },
        },
      });

      const coachIds = new Set(coaches.map((c) => c.id));
      const facilityIds = new Set(facilities.map((f) => f.id));
      const opportunityIds = new Set(opportunities.map((o) => o.id));
      const athleteIds = new Set(athleteProfiles.map((a) => a.id));

      const rawText = (response.text ?? '{}').trim();
      let parsed: {
        reply?: string;
        matchedCoachIds?: string[];
        matchedFacilityIds?: string[];
        matchedOpportunityIds?: string[];
        matchedAthleteIds?: string[];
      };

      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { reply: rawText || 'I could not generate a response right now.' };
      }

      const filterIds = (ids: unknown, allowed: Set<string>) =>
        Array.isArray(ids)
          ? Array.from(new Set(ids.filter((id): id is string => typeof id === 'string' && allowed.has(id)))).slice(0, 6)
          : [];

      res.json({
        reply: sanitizeString(parsed.reply, 4000) || 'I could not generate a response right now.',
        matchedCoachIds: filterIds(parsed.matchedCoachIds, coachIds),
        matchedFacilityIds: filterIds(parsed.matchedFacilityIds, facilityIds),
        matchedOpportunityIds: filterIds(parsed.matchedOpportunityIds, opportunityIds),
        matchedAthleteIds: filterIds(parsed.matchedAthleteIds, athleteIds),
        groundedCounts: {
          coachesAndAcademies: coaches.length,
          facilities: facilities.length,
          opportunities: opportunities.length,
          athleteProfiles: athleteProfiles.length,
        },
      });
    } catch (err: unknown) {
      console.error('AI Chat error:', err);
      const { status, error } = extractHttpError(err, 'Assistant error');
      res.status(status).json({ error });
    }
  });

  if (!isProduction) {
    app.use('/new-sportbridge-project', express.static(path.resolve(__dirname, 'public')));
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use('/new-sportbridge-project', express.static(distPath));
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
