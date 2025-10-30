/**
 * API Route: Smart Gift Detection
 * Endpoint for the Telegram bot to send messages for AI-powered gift detection
 */
import { NextRequest, NextResponse } from 'next/server';
import { giftDetectionAgent } from '@/agents/gift-detection-agent';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const { message, messageId, channelName } = await req.json();
    
    if (!message) {
      return NextResponse.json(
        { error: 'Message text is required' },
        { status: 400 }
      );
    }
    
    // Run the gift detection agent
    const result = await giftDetectionAgent.generate({
      prompt: `Analyze this Telegram message for gift codes:
      
      Message: "${message}"
      Channel: ${channelName || 'Unknown'}
      Message ID: ${messageId || 'Unknown'}
      
      Detect any gift codes, assess confidence, and provide recommendations.`,
    });
    
    return NextResponse.json({
      success: true,
      detection: result.output,
      usage: {
        inputTokens: result.usage?.promptTokens,
        outputTokens: result.usage?.completionTokens,
        totalTokens: result.usage?.totalTokens,
      },
    });
    
  } catch (error) {
    console.error('Gift detection error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to detect gifts',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Example request:
// POST /api/ai/detect-gifts
// {
//   "message": "Hey everyone! Claim this gift code TGPREMIUM2024 for free premium!",
//   "messageId": "12345",
//   "channelName": "Telegram Giveaways"
// }
