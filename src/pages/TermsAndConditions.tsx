import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";

export default function TermsAndConditions() {
  const navigate = useNavigate();

  return (
    <AppLayout headerTitle="Terms & Conditions" showSearch={false}>
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <h1 className="font-headline text-3xl text-foreground mb-6">Terms & Conditions</h1>

        <div className="prose prose-sm dark:prose-invert space-y-6 text-muted-foreground">
          <section>
            <h2 className="font-headline text-xl text-foreground">1. Acceptance of Terms</h2>
            <p>By accessing and using MSS Newz, you agree to be bound by these Terms and Conditions. If you do not agree, please do not use the platform.</p>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">2. User Accounts</h2>
            <p>You must provide accurate and complete information during registration. You are responsible for maintaining the confidentiality of your account credentials.</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Free users can browse news content with advertisements.</li>
              <li>Supporters (₹560/year) enjoy an ad-free experience.</li>
              <li>Reporters (₹3,000/year) can upload news videos and earn commissions.</li>
              <li>Bureau Chiefs and State Bureau Chiefs are appointed by admin.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">3. Content Guidelines</h2>
            <p>All uploaded content must comply with Indian laws. Prohibited content includes:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Hate speech, violence, or illegal activities</li>
              <li>False or misleading information</li>
              <li>Copyrighted material without permission</li>
              <li>Content that violates privacy rights</li>
            </ul>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">4. Payments & Subscriptions</h2>
            <p>All payments are processed securely through Razorpay. Subscriptions are annual and non-refundable once activated. Ad boost payments (₹560) are one-time per video.</p>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">5. Referral Program</h2>
            <p>Referral commissions are earned when referred users complete their registration and payment. Payouts are processed by the admin team after verification.</p>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">6. Termination</h2>
            <p>MSS Newz reserves the right to suspend or terminate accounts that violate these terms without prior notice.</p>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">7. Contact</h2>
            <p>For queries, reach out to <span className="text-primary">support@mssnewz.com</span></p>
          </section>

          <p className="text-xs text-muted-foreground pt-4">Last updated: March 2026</p>
        </div>
      </div>
    </AppLayout>
  );
}
