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
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { Loader, Phone as PhoneIcon, Mail, Lock, AlertCircle } from "lucide-react";

const GoogleIcon = () => (
  <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039L38.802 8.94C34.336 4.996 29.606 3 24 3C12.955 3 4 11.955 4 23s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"></path>
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 11 24 11c3.059 0 5.842 1.154 7.961 3.039L3-8.802 8.94C34.336 4.996 29.606 3 24 3C16.318 3 9.656 6.656 6.306 14.691z"></path>
    <path fill="#4CAF50" d="M24 43c5.606 0 10.335-1.996 14.802-5.94l-6.918-5.338C29.411 35.896 26.863 37 24 37c-5.04 0-9.345-3.892-11.127-9.481l-6.571 4.819C9.656 36.344 16.318 43 24 43z"></path>
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.918 5.338C42.07 36.533 44 32.135 44 27c0-2.305-.322-4.522-.89-6.685C43.832 20.266 43.722 20.175 43.611 20.083z"></path>
  </svg>
);

export default function LoginPage() {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");

  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.replace('/welcome');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    if (!auth || recaptchaVerifierRef.current || authMethod !== "phone") return;

    const initRecaptcha = () => {
      try {
        const container = document.getElementById('recaptcha-container');
        if (!container) return;
        
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'normal',
          callback: () => {
             console.log("reCAPTCHA solved");
          }
        });
        recaptchaVerifierRef.current.render();
      } catch (error) {
        console.error("Error initializing reCAPTCHA:", error);
      }
    };

    initRecaptcha();

    return () => {
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
      }
    };
  }, [auth, authMethod]);

  const handlePhoneSignIn = async () => {
    if (!auth || !phone || !recaptchaVerifierRef.current) return;

    let formattedPhone = phone.trim();
    if (!formattedPhone.startsWith('+')) {
      toast({ 
        variant: "destructive", 
        title: "Invalid Format", 
        description: "Include country code (e.g., +15551234567)" 
      });
      return;
    }
    
    setIsLoading(true);
    try {
      const result = await signInWithPhoneNumber(auth, formattedPhone, recaptchaVerifierRef.current);
      setConfirmationResult(result);
      setIsOtpSent(true);
      toast({ title: "OTP Sent", description: "Check your phone for the code." });
    } catch (error: any) {
      console.error("Phone sign-in error:", error);
      let msg = "Could not send SMS.";
      if (error.code === 'auth/billing-not-enabled') {
        msg = "Phone Auth requires a Blaze plan. Please use Email login instead.";
      }
      toast({ variant: "destructive", title: "Sign-in failed", description: msg });
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
        // Trigger a re-render to re-init recaptcha if needed, but safer to switch to email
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
      toast({ title: "Welcome!", description: "Signed in successfully." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Invalid code", description: "Try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (type: 'login' | 'signup') => {
    if (!auth || !email || !password) return;
    setIsLoading(true);
    try {
      if (type === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
        toast({ title: "Account Created", description: "Welcome to LocalLens!" });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast({ title: "Welcome Back", description: "Signed in successfully." });
      }
    } catch (error: any) {
      toast({ variant: "destructive", title: "Authentication Failed", description: error.message });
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
      toast({ variant: "destructive", title: "Google login failed", description: error.message });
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
      <Card className="w-full max-w-sm shadow-xl">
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
              <span className="bg-background px-2 text-muted-foreground">Or choose method</span>
            </div>
          </div>
          <Tabs value={authMethod} onValueChange={(v) => setAuthMethod(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="email">Email</TabsTrigger>
              <TabsTrigger value="phone">Phone</TabsTrigger>
            </TabsList>
            
            <TabsContent value="email" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} disabled={isLoading} className="pl-9" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} disabled={isLoading} className="pl-9" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => handleEmailAuth('login')} disabled={isLoading || !email || !password}>Login</Button>
                <Button variant="outline" onClick={() => handleEmailAuth('signup')} disabled={isLoading || !email || !password}>Sign Up</Button>
              </div>
            </TabsContent>

            <TabsContent value="phone">
              {!isOtpSent ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <PhoneIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input id="phone" type="tel" placeholder="+15551234567" value={phone} onChange={e => setPhone(e.target.value)} disabled={isLoading} className="pl-9" />
                    </div>
                  </div>
                  <div className="flex justify-center my-4">
                     <div id="recaptcha-container"></div>
                  </div>
                  <Button className="w-full" onClick={handlePhoneSignIn} disabled={isLoading || !phone}>
                    {isLoading ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : "Send Code"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="otp">6-Digit Code</Label>
                    <Input id="otp" type="text" placeholder="123456" value={otp} onChange={e => setOtp(e.target.value)} disabled={isLoading} className="text-center text-2xl tracking-widest font-mono" maxLength={6} />
                  </div>
                  <Button className="w-full" onClick={handleOtpSubmit} disabled={isLoading || !otp}>Verify Code</Button>
                  <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setIsOtpSent(false)} disabled={isLoading}>
                    Back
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
