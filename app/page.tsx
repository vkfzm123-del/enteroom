import { Header } from "@/components/landing/Header";
import { HeroBanner } from "@/components/landing/HeroBanner";
import { GameFeed } from "@/components/landing/GameFeed";

export default function HomePage() {
  return (
    <div className="min-h-full bg-slate-950">
      <Header />
      <HeroBanner />
      <GameFeed />
    </div>
  );
}
