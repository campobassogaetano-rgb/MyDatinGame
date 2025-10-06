'use server';

/**
 * @fileOverview This flow validates if a user-submitted word is a valid word in either Italian or English.
 *
 * - validateUserWord - A function that validates the user submitted word.
 * - ValidateUserWordInput - The input type for the validateUserWord function.
 * - ValidateUserWordOutput - The return type for the validateUserWord function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ValidateUserWordInputSchema = z.object({
  word: z
    .string()
    .describe('The word submitted by the user to validate.'),
});
export type ValidateUserWordInput = z.infer<typeof ValidateUserWordInputSchema>;

const ValidateUserWordOutputSchema = z.object({
  isValid: z.boolean().describe('Whether the word is valid or not.'),
});
export type ValidateUserWordOutput = z.infer<typeof ValidateUserWordOutputSchema>;

export async function validateUserWord(input: ValidateUserWordInput): Promise<ValidateUserWordOutput> {
  return validateUserWordFlow(input);
}

const validateUserWordPrompt = ai.definePrompt({
  name: 'validateUserWordPrompt',
  input: {schema: ValidateUserWordInputSchema},
  output: {schema: ValidateUserWordOutputSchema},
  prompt: `You are a word validation expert, responsible for validating if a given word is a valid word in either Italian or English.\n\nDetermine if the word \"{{word}}\" is a valid word in either Italian or English. If it is, return true, otherwise return false.`,
});

const validateUserWordFlow = ai.defineFlow(
  {
    name: 'validateUserWordFlow',
    inputSchema: ValidateUserWordInputSchema,
    outputSchema: ValidateUserWordOutputSchema,
  },
  async input => {
    const {output} = await validateUserWordPrompt(input);
    return output!;
  }
);
