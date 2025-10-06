
import { NextResponse } from 'next/server';

const MUSIC_URL = 'https://firebasestorage.googleapis.com/v0/b/lettrix-duel-2-11861071-19ec6.firebasestorage.app/o/Labyrinth%20Groove.mp3?alt=media&token=7dbdba81-5bb7-45cf-8a8f-b223c94e2f83';

export async function GET() {
  try {
    const response = await fetch(MUSIC_URL);

    if (!response.ok) {
      return new NextResponse('Failed to fetch music file', { status: response.status });
    }

    const musicBuffer = await response.arrayBuffer();

    return new NextResponse(musicBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(musicBuffer.byteLength),
      },
    });
  } catch (error) {
    console.error('Error proxying music file:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
