// Tâche planifiée de Vercel (voir vercel.json) : chaque jour vers 20 h, heure de Madagascar.
// Pour chaque compte abonné au rappel du soir, si aucune opération n'a été notée aujourd'hui,
// envoie « N'oublie pas d'enregistrer les opérations d'aujourd'hui » à ses appareils.
//
// Réglages Vercel nécessaires (jamais dans le code) :
// - CRON_SECRET : mot de passe que Vercel envoie avec chaque appel de la tâche
// - FIREBASE_SERVICE_ACCOUNT : clé de service Firebase (le fichier JSON en entier), pour lire les comptes
// - VITE_VAPID_PUBLIC_KEY et VAPID_PRIVATE_KEY : la paire de clés Web Push
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import webpush from "web-push";
import { recordedOn, todayMG } from "../src/lib/finance.js";

const MESSAGE = {
  title: "Volako",
  body: "N'oublie pas d'enregistrer les opérations d'aujourd'hui.",
  url: "/",
};

export default async function handler(req, res) {
  // Seul Vercel (qui connaît CRON_SECRET) peut lancer la tâche
  if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: "Non autorisé" });
  }

  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  webpush.setVapidDetails("https://volako-app.vercel.app", process.env.VITE_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

  const today = todayMG();
  const users = await getFirestore().collection("users").get();
  const report = { today, accounts: 0, alreadyRecorded: 0, sent: 0, removed: 0 };

  for (const doc of users.docs) {
    const data = doc.data();
    const subscriptions = data.pushSubscriptions || [];
    if (subscriptions.length === 0) continue;
    report.accounts += 1;
    if (recordedOn(data.transactions || [], today)) {
      report.alreadyRecorded += 1;
      continue;
    }

    // Un abonnement refusé pour de bon (appli désinstallée, notifications coupées) est retiré
    const dead = [];
    await Promise.all(subscriptions.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(MESSAGE), { TTL: 4 * 3600 });
        report.sent += 1;
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) dead.push(s.endpoint);
        else console.error("Envoi impossible :", error.statusCode, error.body);
      }
    }));
    if (dead.length) {
      await doc.ref.update({ pushSubscriptions: subscriptions.filter(s => !dead.includes(s.endpoint)) });
      report.removed += dead.length;
    }
  }

  return res.status(200).json(report);
}
