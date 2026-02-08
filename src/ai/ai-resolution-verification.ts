'use server';

/**
 * @fileOverview Implements an AI-powered resolution verification flow.
 *
 * This flow uses a multimodal AI model to visually compare "before" and "after" images
 * to determine if a community issue has been successfully resolved.
 *
 * - verifyResolution - A function to verify a resolution.
 * - VerifyResolutionInput - The input type for the function.
 * - VerifyResolutionOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const VerifyResolutionInputSchema = z.object({
  title: z.string().describe('The title of the original issue post.'),
  description: z.string().describe('The description of the original issue.'),
  originalImage: z.string().describe("A public URL to the 'before' image of the issue."),
  resolvedImage: z
    .string()
    .describe(
      "The 'after' image provided by the user, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type VerifyResolutionInput = z.infer<typeof VerifyResolutionInputSchema>;

const VerifyResolutionOutputSchema = z.object({
  isResolved: z
    .boolean()
    .describe(
      'Whether the AI determines that the "after" image shows a successful resolution of the "before" image and description.'
    ),
  reason: z.string().describe('The reasoning for the verification decision.'),
});
export type VerifyResolutionOutput = z.infer<typeof VerifyResolutionOutputSchema>;

export async function verifyResolution(input: VerifyResolutionInput): Promise<VerifyResolutionOutput> {
  return verifyResolutionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'verifyResolutionPrompt',
  input: {schema: VerifyResolutionInputSchema},
  output: {schema: VerifyResolutionOutputSchema},
  config: {
    safetySettings: [
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_LOW_AND_ABOVE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
    ],
  },
  prompt: `You are an AI assistant tasked with verifying community-submitted issue resolutions.

  Your goal is to determine if the "after" image genuinely shows a successful resolution of the problem described in the text and shown in the "before" image.

  - A successful resolution means the problem (e.g., trash, pothole, graffiti) is gone or fixed in the "after" picture.
  - Be critical. The "after" image must clearly show the same location. Lighting might be different, but the core location should match.
  - If the "after" image is blurry, irrelevant, or doesn't show the issue as resolved, you must set isResolved to false.

  Issue Title: {{{title}}}
  Issue Description: {{{description}}}

  "Before" Image:
  {{media url=originalImage}}

  "After" Image (for verification):
  {{media url=resolvedImage}}

  Analyze the images and determine if the issue is resolved. Respond with a JSON object.`,
});

const verifyResolutionFlow = ai.defineFlow(
  {
    name: 'verifyResolutionFlow',
    inputSchema: VerifyResolutionInputSchema,
    outputSchema: VerifyResolutionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
