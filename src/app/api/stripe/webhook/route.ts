
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import * as admin from 'firebase-admin';
import getRawBody from 'raw-body';

// Inizializza Firebase Admin SDK qui, solo in questo file server-side.
const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
if (!admin.apps.length && serviceAccountKey) {
  try {
    const serviceAccount = JSON.parse(serviceAccountKey);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
    });
  } catch (error) {
    console.error('Firebase admin initialization error in webhook:', error);
  }
}

const db = admin.apps.length ? admin.database() : null;

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(req: NextRequest) {
  const signature = req.headers.get('stripe-signature');
  const signingSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

  if (!signature) {
    return new NextResponse('No signature', { status: 400 });
  }

  if (!db) {
    console.error('Firebase Admin SDK is not initialized. Cannot process webhook.');
    return new NextResponse('Internal Server Error: Firebase Admin not configured', { status: 500 });
  }

  let event: Stripe.Event;

  try {
    const rawBody = await getRawBody(req.body as any);
    event = stripe.webhooks.constructEvent(rawBody, signature, signingSecret);
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return new NextResponse(`Webhook Error: ${err.message}`, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;

    const userId = session?.metadata?.userId;
    const productAmount = session?.metadata?.productAmount;

    if (!userId || !productAmount) {
      console.error('Missing metadata in Stripe session');
      return new NextResponse('Missing metadata', { status: 400 });
    }

    try {
      const userRef = db.ref(`users/${userId}`);

      if (productAmount === 'reset_lp') {
        await userRef.child('lp').set(0);
      } else {
        const coinsToAdd = parseInt(productAmount, 10);
        if (!isNaN(coinsToAdd)) {
            await userRef.child('coins').transaction((currentCoins) => {
                return (currentCoins || 0) + coinsToAdd;
            });
        }
      }
    } catch (error) {
      console.error('Error updating user data from webhook:', error);
      return new NextResponse('Webhook handler failed', { status: 500 });
    }
  }

  return new NextResponse('OK', { status: 200 });
}
