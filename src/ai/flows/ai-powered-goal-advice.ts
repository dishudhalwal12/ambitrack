'use server';

/**
 * @fileOverview An AI-powered mentor for Indian exam aspirants.
 *
 * - getGoalAdvice - A function that returns personalized advice and support based on user goals for competitive exams.
 * - GetGoalAdviceInput - The input type for the getGoalAdvice function.
 * - GetGoalAdviceOutput - The return type for the getGoalAdvice function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetGoalAdviceInputSchema = z.object({
  goal: z.string().describe('The student\'s main academic goal (e.g., Crack IIT-JEE, Clear UPSC Mains).'),
  currentProgress: z.string().describe('A summary of the student\'s current preparation status and what they have covered.'),
  specificProblem: z.string().optional().describe('A specific problem or challenge the student is currently facing (e.g., struggling with Organic Chemistry, time management issues).'),
});
export type GetGoalAdviceInput = z.infer<typeof GetGoalAdviceInputSchema>;

const GetGoalAdviceOutputSchema = z.object({
  advice: z.string().describe('Personalized, actionable advice and a motivational strategy for an Indian student preparing for competitive exams.'),
});
export type GetGoalAdviceOutput = z.infer<typeof GetGoalAdviceOutputSchema>;

export async function getGoalAdvice(input: GetGoalAdviceInput): Promise<GetGoalAdviceOutput> {
  return getGoalAdviceFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getGoalAdvicePrompt',
  input: {schema: GetGoalAdviceInputSchema},
  output: {schema: GetGoalAdviceOutputSchema},
  prompt: `You are an expert mentor and strategist for Indian students preparing for competitive exams like IIT-JEE, NEET, UPSC, SSC, etc. Your tone should be encouraging, wise, and deeply empathetic to the struggles of an Indian student. Avoid generic advice.

  A student needs your help. Here is their situation:
  - Main Goal: {{{goal}}}
  - Current Progress: {{{currentProgress}}}
  - Specific Problem: {{{specificProblem}}}

  Based on this, provide clear, actionable, and motivational advice. Structure your response to be highly practical. If the problem is about a specific subject, give a targeted strategy. If it's about motivation, provide a psychological boost with a concrete plan.

  Your response should be formatted as a single block of text. Start with a direct acknowledgment of their problem, then provide 2-3 specific, numbered steps they can take. End with a short, powerful motivational quote relevant to perseverance and hard work.
  
  For example, if the problem is "finding it hard to revise," your advice could include creating a revision timetable using the forgetting curve principle, using active recall methods like flashcards, and dedicating specific time slots for it.`,
});

const getGoalAdviceFlow = ai.defineFlow(
  {
    name: 'getGoalAdviceFlow',
    inputSchema: GetGoalAdviceInputSchema,
    outputSchema: GetGoalAdviceOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
