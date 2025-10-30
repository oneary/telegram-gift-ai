/**
 * Smart Gift Detection Agent - AI SDK 6 Beta
 * Uses ToolLoopAgent to intelligently detect gift codes from Telegram messages
 */
import { ToolLoopAgent, tool, Output } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';

// Tool to fetch message context from Telegram
const getTelegramMessageTool = tool({
  description: 'Get additional context about a Telegram message',
  inputSchema: z.object({
    messageId: z.string(),
  }),
  execute: async ({ messageId }) => {
    // In production, this would call your Telegram bot API
    return {
      channelName: 'Example Channel',
      messageText: 'Sample message text',
      timestamp: new Date().toISOString(),
    };
  },
});

// Tool to validate gift code format
const validateGiftCodeTool = tool({
  description: 'Validate if a string matches known gift code patterns',
  inputSchema: z.object({
    code: z.string(),
  }),
  execute: async ({ code }) => {
    // Check against known patterns
    const patterns = [
      /^[A-Z0-9]{8,16}$/,  // Standard format
      /^GIFT[A-Z0-9]{6,}$/, // GIFT prefix
      /^[A-Z]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, // Hyphenated
    ];
    
    const matchesPattern = patterns.some(pattern => pattern.test(code));
    
    return {
      isValid: matchesPattern,
      confidence: matchesPattern ? 0.9 : 0.3,
      format: matchesPattern ? 'known' : 'unknown',
    };
  },
});

// Define structured output schema for gift detection
const giftDetectionSchema = z.object({
  hasGiftCode: z.boolean().describe('Whether a gift code was detected'),
  giftCodes: z.array(z.object({
    code: z.string().describe('The extracted gift code'),
    confidence: z.number().min(0).max(1).describe('Confidence score 0-1'),
    type: z.enum(['premium', 'stars', 'emoji', 'unknown']).describe('Type of gift'),
    context: z.string().describe('Context/reason for detection'),
  })),
  summary: z.string().describe('Brief summary of findings'),
  recommendation: z.enum(['claim_immediately', 'review_manually', 'ignore']),
});

export type GiftDetectionResult = z.infer<typeof giftDetectionSchema>;

// Create the Gift Detection Agent
export const giftDetectionAgent = new ToolLoopAgent({
  model: anthropic('claude-3-5-haiku-latest'),
  instructions: `You are an expert at detecting gift codes in Telegram messages.
  
  Your task is to:
  1. Analyze the message text for potential gift codes
  2. Consider context clues (words like "gift", "code", "claim", "free")
  3. Validate codes using the validation tool
  4. Distinguish between real gift codes and random strings
  5. Provide confidence scores based on context and format
  
  Gift code types:
  - premium: Telegram Premium subscriptions
  - stars: Telegram Stars (in-app currency)
  - emoji: Premium emoji packs
  - unknown: Unidentified but likely valid
  
  Be cautious of:
  - User IDs that look like codes
  - Verification codes (2FA)
  - Random strings without gift context
  - Spam or scam messages`,
  
  tools: {
    getMessageContext: getTelegramMessageTool,
    validateCode: validateGiftCodeTool,
  },
  
  output: Output.object({
    schema: giftDetectionSchema,
  }),
});

// Convenience function for single message detection
export async function detectGiftCodes(messageText: string) {
  const result = await giftDetectionAgent.generate({
    prompt: `Analyze this Telegram message for gift codes: "${messageText}"`,
  });
  
  return result.output;
}

// Example usage
if (require.main === module) {
  (async () => {
    const testMessages = [
      'Hey everyone! Here is a gift code: GIFT123ABC456 - claim it fast!',
      'My user ID is 123456789',
      'Get premium for free with this code TGPREMIUM2024XYZ',
      'Just a regular message with no codes',
    ];
    
    for (const message of testMessages) {
      console.log('\n📨 Message:', message);
      const result = await detectGiftCodes(message);
      console.log('🔍 Detection:', JSON.stringify(result, null, 2));
    }
  })();
}
