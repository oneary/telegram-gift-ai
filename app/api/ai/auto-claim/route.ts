/**
 * API Route: Auto-Claim with Approval
 * Endpoint for the Telegram bot to request claiming decisions
 */
import { NextRequest, NextResponse } from 'next/server';
import { autoClaimAgent } from '@/agents/auto-claim-agent';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const { giftCode, context, userId } = await req.json();
    
    if (!giftCode) {
      return NextResponse.json(
        { error: 'Gift code is required' },
        { status: 400 }
      );
    }
    
    // Run the auto-claim agent
    const result = await autoClaimAgent.generate({
      prompt: `Should I claim this gift code?
      
      Gift Code: ${giftCode}
      Context: ${context || 'No additional context'}
      User ID: ${userId || 'default'}
      
      Analyze the gift, check user preferences, assess risks, and make a decision.`,
    });
    
    return NextResponse.json({
      success: true,
      decision: result.output,
      usage: {
        inputTokens: result.usage?.promptTokens,
        outputTokens: result.usage?.completionTokens,
        totalTokens: result.usage?.totalTokens,
      },
    });
    
  } catch (error) {
    console.error('Auto-claim decision error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to make claiming decision',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Example request:
// POST /api/ai/auto-claim
// {
//   "giftCode": "TGPREMIUM2024",
//   "context": "Official Telegram channel - 3 months premium",
//   "userId": "user123"
// }
