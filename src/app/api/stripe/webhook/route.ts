import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

const APP_NAME = 'word-unwind-daily';

export async function POST(request: NextRequest) {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!stripeSecretKey) {
    console.warn('Stripe not configured');
    return NextResponse.json({ received: true });
  }

  const stripe = new Stripe(stripeSecretKey, {
    apiVersion: '2024-06-20',
  });

  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    let event: Stripe.Event;

    // Verify signature if webhook secret is present
    if (webhookSecret && signature) {
      try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      } catch (err) {
        console.error('Webhook signature verification failed:', err);
        return NextResponse.json(
          { error: 'Invalid signature' },
          { status: 400 }
        );
      }
    } else {
      // Parse without verification (dev mode)
      event = JSON.parse(body) as Stripe.Event;
    }

    // Initialize Supabase client for data updates
    let supabase = null;
    if (supabaseUrl && supabaseServiceKey) {
      supabase = createClient(supabaseUrl, supabaseServiceKey);
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const metadata = session.metadata || {};

        // Only process events for this app
        if (metadata.app_name !== APP_NAME) {
          break;
        }

        const userId = metadata.user_id;
        if (!userId) {
          console.warn('No user_id in session metadata');
          break;
        }

        if (supabase) {
          // Record entitlement
          await supabase.from('entitlements').upsert({
            user_id: userId,
            product_id: 'premium_library',
            type: 'one_time',
            status: 'active',
            stripe_session_id: session.id,
            created_at: new Date().toISOString(),
          });

          // Also record in subscriptions table for compatibility
          await supabase.from('subscriptions').upsert({
            user_id: userId,
            stripe_customer_id: session.customer as string,
            stripe_session_id: session.id,
            status: 'active',
            type: 'one_time',
            created_at: new Date().toISOString(),
          });
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const metadata = subscription.metadata || {};

        if (metadata.app_name !== APP_NAME) {
          break;
        }

        if (supabase && metadata.user_id) {
          await supabase
            .from('subscriptions')
            .update({
              status: subscription.status,
              updated_at: new Date().toISOString(),
            })
            .eq('stripe_subscription_id', subscription.id);

          // Update entitlement status
          const status = subscription.status === 'active' ? 'active' : 'cancelled';
          await supabase
            .from('entitlements')
            .update({ status })
            .eq('user_id', metadata.user_id)
            .eq('product_id', 'premium_library');
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const metadata = subscription.metadata || {};

        if (metadata.app_name !== APP_NAME) {
          break;
        }

        if (supabase && metadata.user_id) {
          await supabase
            .from('subscriptions')
            .update({
              status: 'cancelled',
              updated_at: new Date().toISOString(),
            })
            .eq('stripe_subscription_id', subscription.id);

          await supabase
            .from('entitlements')
            .update({ status: 'cancelled' })
            .eq('user_id', metadata.user_id)
            .eq('product_id', 'premium_library');
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    // Always return 200 to prevent retries
    return NextResponse.json({ received: true });
  }
}
