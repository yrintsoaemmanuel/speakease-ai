import React from 'react';
import Head from 'next/head';
import App from '../src/App';

export default function Home() {
  return (
    <>
      <Head>
        <title>SpeakEase AI - Advanced 2026 AI English Coach</title>
        <meta name="description" content="Immersive futuristic AI English speaking coach with a realistic male avatar, dynamic pronunciation, fluency tracking, and live microphone speech recognition." />
      </Head>
      <App />
    </>
  );
}
