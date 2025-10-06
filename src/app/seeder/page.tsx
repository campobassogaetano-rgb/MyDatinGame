
"use client";

import React, { useState } from 'react';
import { getDatabase, ref, push, set, update } from "firebase/database";
import { initializeApp } from "firebase/app";

// Dati base
const cities = ["Roma","Milano","Napoli","Torino","Bologna","Firenze","Palermo","Genova","Verona","Bari","Padova","Trieste"];
const passions = ["musica","sport","lettura","arte","viaggi","cucina","tecnologia","fotografia","yoga","cinema","running","gaming","hiking"];
const interests = ["startup","film","libri","teatro","gaming","moda","psicologia","scienza","caffè","animali","fotografia","ecologia"];
const books = ["1984","Il piccolo principe","Harry Potter","Sapiens","Orgoglio e Pregiudizio","Born to Run","Il Nome della Rosa"];
const movies = ["Inception","Matrix","Fight Club","Titanic","La La Land","Interstellar","Amélie"];

const postTemplates = [
  "Bellissima giornata a {city}!",
  "Ho appena finito di leggere \"{book}\", ve lo consiglio.",
  "Weekend dedicato a {passion} ✨",
  "Qualcuno ha visto \"{movie}\"? Parliamone!",
  "Nuovo posto scoperto in città, foto presto!",
  "Allenamento fatto, energia al top 💪",
  "Una colazione perfetta e tanta voglia di leggere ☕📖",
  "Consigliatemi una serie da guardare!"
];

const nickPrefixes = ["luna","astro","neo","pixel","vibe","echo","flash","myst","kero","alto","soul","drift","nova","skye","wave","loki","zeph","rivy","brix","zen"];
const nickSuffixes = ["_x","_23","_99","88","on","_official","_ita","y","_life","_club","_zone","er","_vibes","_co"];

function profilePicUrl(index: number){
  const id = (index % 70) + 1;
  return `https://i.pravatar.cc/150?img=${id}`;
}
function postImageUrl(seed: number){
  const id = (seed % 1000) + 1;
  return `https://picsum.photos/seed/${id}/600/400`;
}

function randomInt(min: number,max: number){ return Math.floor(Math.random()*(max-min+1))+min; }
function randomItem(arr: any[]){ return arr[Math.floor(Math.random()*arr.length)]; }
function shuffle(arr: any[]){ return arr.sort(()=>Math.random()-0.5); }

function genNickname(existing: Set<string>){
  for (let i=0;i<300;i++){
    const p = randomItem(nickPrefixes);
    const s = Math.random() < 0.5 ? randomItem(nickSuffixes) : "";
    const num = Math.random() < 0.5 ? "" : String(randomInt(1,999));
    const nick = `${p}${s}${num}`.toLowerCase();
    if (!existing.has(nick)){
      existing.add(nick);
      return nick;
    }
  }
  let fb;
  do { fb = "user"+Date.now()+"_"+randomInt(1,9999); } while (existing.has(fb));
  existing.add(fb);
  return fb;
}

function genBio(nick: string, city: string){
  const templates = [
    `${nick} ama ${randomItem(passions)} e i piccoli piaceri della vita.`,
    `Vive a ${city} e si interessa di ${randomItem(interests)}.`,
    `Appassionat* di ${randomItem(passions)}, sempre alla ricerca di nuove avventure.`,
    `Lettore/trice curioso/a, l'ultimo libro era "${randomItem(books)}".`,
    `Cinefilo/a dichiarato/a: non perdo un film di ${randomItem(movies)}.`
  ];
  return randomItem(templates);
}

function genPostText(city: string){
  const t = randomItem(postTemplates);
  return t.replace("{city}", city)
          .replace("{book}", randomItem(books))
          .replace("{passion}", randomItem(passions))
          .replace("{movie}", randomItem(movies));
}

export default function SeederPage() {
  const [logs, setLogs] = useState<string[]>(["Pronto. Premi 'Genera 100 utenti & contenuti (full)'."]);
  const [isRunning, setIsRunning] = useState(false);

  const log = (...args: any[]) => {
    const line = args.map(a => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ");
    setLogs(prev => [...prev, line]);
    console.log(...args);
  };

  const handleSeeding = async () => {
    setIsRunning(true);
    setLogs(["Avvio seeding completo... (Attendi, potrebbe servire qualche secondo)"]);

    try {
        const firebaseConfig = {
            apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
            authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
            databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
            projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
            storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
            messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
            appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
        };

        const app = initializeApp(firebaseConfig, "seederApp");
        const db = getDatabase(app);

      const existingNick = new Set<string>();
      const usersMeta: { uid: string, nickname: string, sesso: string }[] = [];
      const total = 100;
      const half = 50;

      log("Creazione 50 utenti maschi...");
      for (let i = 0; i < half; i++) {
        const nickname = genNickname(existingNick);
        const city = randomItem(cities);
        const age = randomInt(18, 50);
        const userObj = {
          nickname,
          sesso: "Maschile",
          città: city,
          età: age,
          bio: genBio(nickname, city),
          passioni: shuffle([...passions]).slice(0, 2),
          interessi: shuffle([...interests]).slice(0, 2),
          libri: [randomItem(books)],
          film: [randomItem(movies)],
          profilePic: profilePicUrl(i),
          followersCount: randomInt(0, 1200),
          followingCount: randomInt(0, 800),
          createdAt: Date.now()
        };
        const newUserRef = push(ref(db, "users"));
        const uid = newUserRef.key!;
        await set(newUserRef, userObj);
        usersMeta.push({ uid, nickname, sesso: "Maschile" });
        if ((i + 1) % 10 === 0) log(`Maschi creati: ${i + 1}/${half}`);
      }

      log("Creazione 50 utenti femmine...");
      for (let i = 0; i < half; i++) {
        const nickname = genNickname(existingNick);
        const city = randomItem(cities);
        const age = randomInt(18, 50);
        const userObj = {
          nickname,
          sesso: "Femminile",
          città: city,
          età: age,
          bio: genBio(nickname, city),
          passioni: shuffle([...passions]).slice(0, 2),
          interessi: shuffle([...interests]).slice(0, 2),
          libri: [randomItem(books)],
          film: [randomItem(movies)],
          profilePic: profilePicUrl(half + i),
          followersCount: randomInt(0, 1200),
          followingCount: randomInt(0, 800),
          createdAt: Date.now()
        };
        const newUserRef = push(ref(db, "users"));
        const uid = newUserRef.key!;
        await set(newUserRef, userObj);
        usersMeta.push({ uid, nickname, sesso: "Femminile" });
        if ((i + 1) % 10 === 0) log(`Femmine creati: ${i + 1}/${half}`);
      }

      log("Utenti creati:", usersMeta.length);

      log("Creazione posts per ogni utente (1-4 post ciascuno)...");
      let totalPosts = 0;
      const shuffledUsers = shuffle([...usersMeta]);

      for (const u of shuffledUsers) {
        const numPosts = randomInt(1, 4);
        for (let p = 0; p < numPosts; p++) {
          const cityForPost = randomItem(cities);
          const post: any = {
            uid: u.uid,
            nickname: u.nickname,
            text: genPostText(cityForPost),
            images: [],
            createdAt: Date.now(),
            likeCount: 0,
            likes: {},
            commentCount: 0,
            comments: {}
          };

          const imgNum = Math.random() < 0.5 ? 0 : randomInt(1, 2);
          for (let im = 0; im < imgNum; im++) {
            post.images.push(postImageUrl(totalPosts + im + randomInt(1, 200)));
          }

          const newPostRef = push(ref(db, "posts"));
          const postKey = newPostRef.key!;

          const possibleLikers = usersMeta.filter(x => x.uid !== u.uid);
          shuffle(possibleLikers);
          const likeNum = randomInt(0, Math.min(12, possibleLikers.length));
          const likers = possibleLikers.slice(0, likeNum);
          if (likers.length > 0) {
            post.likeCount = likers.length;
            likers.forEach(liker => {
                post.likes[liker.uid] = true;
            });
          }

          const commentNum = randomInt(0, Math.min(6, possibleLikers.length));
          if (commentNum > 0) {
            const commenters = possibleLikers.slice(0, commentNum);
            const commentTemplates = ["Grande!", "Bellissimo post 😊", "Mi piace molto!", "Interessante, raccontami di più", "Ahahaha troppo vero", "Consigliatissimo!"];
            post.commentCount = commenters.length;
            commenters.forEach(c => {
                const commentKey = push(ref(db, `posts/${postKey}/comments`)).key;
                post.comments[commentKey!] = {
                    uid: c.uid,
                    nickname: c.nickname,
                    text: randomItem(commentTemplates),
                    createdAt: Date.now()
                }
            });
          }
          
          await set(newPostRef, post);
          totalPosts++;

          if (totalPosts % 50 === 0) log(`Post creati: ${totalPosts}`);
        }
      }

      log(`Seeding completato ✅ Utenti: ${usersMeta.length}, Post: ~${totalPosts}`);
      alert(`Seeding completato ✅ Utenti: ${usersMeta.length}, Post: ${totalPosts}`);
    } catch (err: any) {
      log("Errore:", err.message || err);
      alert("Errore: vedi console/log.");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial', maxWidth: '1000px', margin: '20px auto', padding: '18px' }}>
      <header style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <h1>Seeder Realtime DB — Full 100 utenti</h1>
        <button onClick={handleSeeding} disabled={isRunning} style={{ padding: '10px 14px', fontSize: '16px', borderRadius: '8px', cursor: 'pointer' }}>
          {isRunning ? 'Generazione in corso...' : 'Genera 100 utenti & contenuti (full)'}
        </button>
      </header>
      <p><small>Lo script popolerà <code>/users</code> e <code>/posts</code> nel tuo Realtime Database.</small></p>
      <div style={{ whiteSpace: 'pre-wrap', background: '#f6f8fa', padding: '12px', borderRadius: '8px', minHeight: '160px', maxHeight: '480px', overflow: 'auto' }}>
        {logs.join('\n')}
      </div>
    </div>
  );
}

    