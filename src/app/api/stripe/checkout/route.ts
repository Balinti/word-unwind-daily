import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getSharedAuthClient } from '@/lib/supabase-auth';

const APP_NAME = 'word-unwind-daily';

export async function POST(request: NextRequest) {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

  if (!stripeSecretKey) {
    return NextResponse.json(
      { error: 'Stripe not configured' },
      { status: 503 }
    );
  }

  try {
    const { priceId } = await request.json();

    if (!priceId) {
      return NextResponse.json(
        { error: 'Price ID required' },
        { status: 400 }
      );
    }

    // Get current user from auth
    const supabase = getSharedAuthClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2024-06-20',
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://word-unwind-daily.vercel.app';

    const session = await stripe.checkout.sessions.create({
      mode: 'payment', // One-time purchase
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      customer_email: user.email,
      metadata: {
        app_name: APP_NAME,
        user_id: user.id,
      },
      success_url: `${appUrl}/rituals?success=true`,
      cancel_url: `${appUrl}/rituals?cancelled=true`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
