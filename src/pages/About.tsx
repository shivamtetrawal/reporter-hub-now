import { ArrowLeft, Video, Users, Shield, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import appLogo from "@/assets/logo.png";

export default function About() {
  const navigate = useNavigate();

  return (
    <AppLayout headerTitle="About" showSearch={false}>
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex flex-col items-center mb-8">
          <img src={appLogo} alt="MSS Newz" className="w-20 h-20 rounded-2xl mb-4" />
          <h1 className="font-headline text-4xl gradient-text">MSS NEWZ</h1>
          <p className="text-muted-foreground text-sm mt-1">Your Breaking News Platform</p>
          <p className="text-xs text-muted-foreground mt-1">Version 1.0.0</p>
        </div>

        <div className="space-y-4 mb-8">
          <p className="text-muted-foreground text-sm leading-relaxed">
            MSS Newz is India's hyperlocal video news platform connecting reporters, bureau chiefs, and citizens across every state and district. We empower citizen journalism by providing tools for reporters to upload, share, and monetize news content.
          </p>
        </div>

        <h2 className="font-headline text-xl text-foreground mb-4">What We Offer</h2>
        <div className="grid grid-cols-2 gap-3 mb-8">
          {[
            { icon: Video, label: "Video News", desc: "Short-form news videos from ground reporters" },
            { icon: Users, label: "Community", desc: "Follow reporters, like, comment and share" },
            { icon: Shield, label: "Verified", desc: "Multi-tier approval from Bureau Chiefs" },
            { icon: MapPin, label: "Hyperlocal", desc: "District & state level news coverage" },
          ].map((item) => (
            <Card key={item.label} className="border-border">
              <CardContent className="p-4 text-center">
                <item.icon className="w-8 h-8 mx-auto mb-2 text-primary" />
                <p className="font-semibold text-sm">{item.label}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{item.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <h2 className="font-headline text-xl text-foreground mb-3">Our Team</h2>
        <p className="text-muted-foreground text-sm mb-6">
          MSS Newz is built and operated by a dedicated team committed to bringing authentic, verified news to every corner of India.
        </p>

        <div className="text-center text-xs text-muted-foreground">
          <p>© 2026 MSS Newz. All rights reserved.</p>
          <p className="mt-1">Made with ❤️ in India</p>
        </div>
      </div>
    </AppLayout>
  );
}
