'use client';

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/icons";
import { useEffect, useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { useAuth, useUser } from "@/firebase";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { Loader, MailCheck, Phone as PhoneIcon } from "lucide-react";

const GoogleIcon = () => (
  <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039L38.802 8.94C34.336 4.996 29.606 3 24 3C12.955 3 4 11.955 4 23s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"></path>
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 11 24 11c3.059 0 5.842 1.154 7.961 3.039L3-8.802 8.94C34.336 4.996 29.606 3 24 3C16.318 3 9.656 6.656 6.306 14.691z"></path>
    <path fill="#4CAF50" d="M24 43c5.606 0 10.335-1.996 14.802-5.94l-6.918-5.338C29.411 35.896 26.863 37 24 37c-5.04 0-9.345-3.892-11.127-9.481l-6.571 4.819C9.656 36.344 16.318 43 24 43z"></path>
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.918 5.338C42.07 36.533 44 32.135 44 27c0-2.305-.322-4.522-.89-6.685C43.832 20.266 43.722 20.175 43.611 20.083z"></path>
  </svg>
);

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isEmailLinkSent, setIsEmailLinkSent] = useState(false);

  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/welcome');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    if (!auth) return;

    // Check for Email Link sign-in
    if (isSignInWithEmailLink(auth, window.location.href)) {
      let storedEmail = window.localStorage.getItem('emailForSignIn');
      if (!storedEmail) {
        storedEmail = window.prompt('Please provide your email for confirmation');
      }
      if (storedEmail) {
        setIsLoading(true);
        signInWithEmailLink(auth, storedEmail, window.location.href)
          .then(() => {
            toast({ title: "Success", description: "Signed in with email link." });
          })
          .catch((error) => toast({ variant: "destructive", title: "Sign In Failed", description: error.message }))
          .finally(() => setIsLoading(false));
      }
    }

    // Initialize reCAPTCHA - Visible for better stability
    if (!recaptchaVerifierRef.current) {
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'normal',
        callback: () => {
          console.log('reCAPTCHA resolved');
        },
        'expired-callback': () => {
          toast({ variant: "destructive", title: "Security Check Expired", description: "Please solve the reCAPTCHA again." });
        }
      });
      recaptchaVerifierRef.current.render().catch(console.error);
    }

    return () => {
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
      }
    }
  }, [auth, toast]);

  const handleEmailSignIn = async () => {
    if (!auth || !email) return;
    setIsLoading(true);
    try {
      await sendSignInLinkToEmail(auth, email, { url: `${window.location.origin}/login`, handleCodeInApp: true });
      window.localStorage.setItem('emailForSignIn', email);
      setIsEmailLinkSent(true);
      toast({ title: "Check Your Email", description: "Sign-in link sent." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Sign In Failed", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneSignIn = async () => {
    if (!auth || !phone || !recaptchaVerifierRef.current) return;
    
    setIsLoading(true);
    try {
      const result = await signInWithPhoneNumber(auth, phone, recaptchaVerifierRef.current);
      setConfirmationResult(result);
      setIsOtpSent(true);
      toast({ title: "OTP Sent", description: "Please check your phone for the code." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Failed to Send OTP", description: error.message });
      // Reset reCAPTCHA if it fails
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'normal' });
        recaptchaVerifierRef.current.render();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async () => {
    if (!confirmationResult || !otp) return;
    setIsLoading(true);
    try {
      await confirmationResult.confirm(otp);
      toast({ title: "Success", description: "You have been signed in." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Invalid Code", description: "The verification code you entered is incorrect." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!auth) return;
    setIsLoading(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error: any) {
      toast({ variant: "destructive", title: "Login Failed", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  if (isUserLoading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <Loader className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 text-2xl font-semibold font-headline mb-2">
            <Logo className="h-8 w-8 text-primary" />
            LocalLens
          </div>
          <CardTitle>Welcome Back</CardTitle>
          <CardDescription>Sign in to connect with your community.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Button variant="outline" onClick={handleGoogleSignIn} disabled={isLoading}>
            {isLoading ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <GoogleIcon />}
            Sign in with Google
          </Button>
          <div className="relative">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or</span>
            </div>
          </div>
          <Tabs defaultValue="phone" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="phone" disabled={isLoading}>Phone</TabsTrigger>
              <TabsTrigger value="email" disabled={isLoading}>Email</TabsTrigger>
            </TabsList>
            <TabsContent value="email" className="pt-4">
              {isEmailLinkSent ? (
                <div className="flex flex-col items-center justify-center text-center p-4">
                  <MailCheck className="h-12 w-12 text-green-500 mb-4" />
                  <p className="text-sm">We've sent a magic link to your email. Click it to log in!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading} placeholder="jane@example.com" />
                  </div>
                  <Button onClick={handleEmailSignIn} className="w-full" disabled={isLoading || !email}>Send Magic Link</Button>
                </div>
              )}
            </TabsContent>
            <TabsContent value="phone" className="pt-4">
              {!isOtpSent ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <PhoneIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input id="phone" type="tel" placeholder="+1 555 000 0000" value={phone} onChange={e => setPhone(e.target.value)} disabled={isLoading} className="pl-9" />
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground bg-muted p-2 rounded-md">
                    Note: Please use your full international phone number (e.g., +1 for USA).
                  </div>
                  <div id="recaptcha-container" className="flex justify-center my-4 overflow-hidden border rounded-md p-2 bg-card"></div>
                  <Button className="w-full" onClick={handlePhoneSignIn} disabled={isLoading || !phone}>Send Verification Code</Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="otp">Verification Code</Label>
                    <Input id="otp" type="text" placeholder="123456" value={otp} onChange={e => setOtp(e.target.value)} disabled={isLoading} className="text-center text-2xl tracking-widest" maxLength={6} />
                  </div>
                  <Button className="w-full" onClick={handleOtpSubmit} disabled={isLoading || !otp}>Verify Code</Button>
                  <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setIsOtpSent(false)} disabled={isLoading}>
                    Wait, that's not my number / Resend
                  </Button>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
