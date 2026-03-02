import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";

export default function PrivacyPolicy() {
  const navigate = useNavigate();

  return (
    <AppLayout headerTitle="Privacy Policy" showSearch={false}>
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <h1 className="font-headline text-3xl text-foreground mb-6">Privacy Policy</h1>

        <div className="prose prose-sm dark:prose-invert space-y-6 text-muted-foreground">
          <section>
            <h2 className="font-headline text-xl text-foreground">1. Information We Collect</h2>
            <p>We collect the following information:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Personal Information:</strong> Name, email, phone number, state, district</li>
              <li><strong>Reporter Information:</strong> Aadhar number, Aadhar front/back images, date of birth, qualification</li>
              <li><strong>Usage Data:</strong> News views, likes, comments, and interaction patterns</li>
              <li><strong>Payment Data:</strong> Transaction details processed via Razorpay</li>
            </ul>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">2. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>To provide and improve the MSS Newz platform</li>
              <li>To verify reporter identity using Aadhar details</li>
              <li>To process payments and referral commissions</li>
              <li>To send notifications about news and account updates</li>
              <li>To display location-relevant news content</li>
            </ul>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">3. Data Security</h2>
            <p>Aadhar documents are stored in encrypted, private storage buckets. Payment information is processed through Razorpay's PCI-DSS compliant infrastructure. We do not store credit card or debit card details.</p>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">4. Data Sharing</h2>
            <p>We do not sell your personal data. Information may be shared with:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Bureau Chiefs and State Bureau Chiefs for content moderation</li>
              <li>Razorpay for payment processing</li>
              <li>Law enforcement if required by law</li>
            </ul>
          </section>

          <section>
            <h2 className="font-headline text-xl text-foreground">5. Your Rights</h2>
            <p>You can request access, correction, or deletion of your data by contacting <span className="text-primary">support@mssnewz.com</span>.</p>
          </section>

          <p className="text-xs text-muted-foreground pt-4">Last updated: March 2026</p>
        </div>
      </div>
    </AppLayout>
  );
}
