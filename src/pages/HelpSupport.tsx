import { ArrowLeft, Mail, Phone, MessageSquare, HelpCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function HelpSupport() {
  const navigate = useNavigate();

  const faqs = [
    { q: "How do I become a Reporter?", a: "Sign up and select 'Reporter' plan. Pay the ₹3,000/year registration fee, provide your Aadhar details, and wait for approval from your district Bureau Chief." },
    { q: "How does the referral system work?", a: "Reporters, Bureau Chiefs, and State Bureau Chiefs get unique referral codes. When someone signs up using your code, you earn commissions based on the referral type and your role." },
    { q: "What is an Ad Boost?", a: "For ₹560, your news video gets priority placement and a Featured badge. Reporters can boost up to 10 videos per month." },
    { q: "How do I get paid?", a: "Your earnings accumulate as pending payouts. The admin team processes payouts periodically. You can track your earnings on your profile page." },
    { q: "How is my Aadhar information secured?", a: "Aadhar documents are stored in encrypted, private storage buckets. Only you and authorized admins can access them." },
    { q: "Can I change my subscription plan?", a: "Free users can upgrade to Supporter (₹560/year). To become a Reporter, sign up with the Reporter plan. Contact admin for role changes." },
    { q: "Why was my news rejected?", a: "News goes through a multi-tier approval process. Your Bureau Chief reviews content for accuracy and guideline compliance. You can re-upload corrected content." },
    { q: "How do I cancel my subscription?", a: "Subscriptions are annual and non-refundable. Your access continues until the subscription expiry date." },
  ];

  return (
    <AppLayout headerTitle="Help & Support" showSearch={false}>
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <h1 className="font-headline text-3xl text-foreground mb-6">Help & Support</h1>

        {/* Contact Cards */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          <Card className="border-border">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Mail className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Email</p>
                <p className="text-xs text-muted-foreground">support@mssnewz.com</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-sm font-medium">WhatsApp</p>
                <p className="text-xs text-muted-foreground">+91 98765 43210</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* FAQs */}
        <h2 className="font-headline text-xl text-foreground mb-4 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-primary" />
          Frequently Asked Questions
        </h2>

        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="border border-border rounded-xl px-4">
              <AccordionTrigger className="text-sm font-medium text-left hover:no-underline">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </AppLayout>
  );
}
