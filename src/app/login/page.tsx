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
} from "firebase/auth";
import { Loader, Phone as PhoneIcon, AlertCircle } from "lucide-react";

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
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOtpSent, setIsOtpSent] = useState(false);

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
    if (!auth || recaptchaVerifierRef.current) return;

    const initRecaptcha = () => {
      try {
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'normal',
          callback: () => {
            console.log('reCAPTCHA solved');
          },
          'expired-callback': () => {
            toast({ 
              variant: "destructive", 
              title: "Security check expired", 
              description: "Please solve reCAPTCHA again." 
            });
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
  }, [auth, toast]);

  const handlePhoneSignIn = async () => {
    if (!auth || !phone || !recaptchaVerifierRef.current) {
      toast({ variant: "destructive", title: "Error", description: "Login system is not ready. Please refresh." });
      return;
    }

    let formattedPhone = phone.trim();
    if (!formattedPhone.startsWith('+')) {
      toast({ 
        variant: "destructive", 
        title: "Invalid Format", 
        description: "Please include the country code starting with '+' (e.g., +1 555 123 4567)" 
      });
      return;
    }
    
    setIsLoading(true);
    try {
      const result = await signInWithPhoneNumber(auth, formattedPhone, recaptchaVerifierRef.current);
      setConfirmationResult(result);
      setIsOtpSent(true);
      toast({ title: "OTP Sent", description: "Check your phone for the verification code." });
    } catch (error: any) {
      console.error("Phone sign-in error:", error);
      let msg = "Check the phone number format (+ country code first).";
      if (error.code === 'auth/invalid-phone-number') msg = "The phone number format is invalid. Use: +[country-code][number]";
      if (error.code === 'auth/network-request-failed') msg = "Network error. Please check your connection and try again.";
      
      toast({ variant: "destructive", title: "Sign-in failed", description: msg });
      
      // Reset reCAPTCHA on error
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
      toast({ title: "Welcome!", description: "You have been signed in successfully." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Invalid code", description: "Please check the code and try again." });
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
              <span className="bg-background px-2 text-muted-foreground">Or use Phone</span>
            </div>
          </div>
          <Tabs defaultValue="phone" className="w-full">
            <TabsContent value="phone" className="pt-2">
              {!isOtpSent ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <PhoneIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="phone" 
                        type="tel" 
                        placeholder="+1 555 123 4567" 
                        value={phone} 
                        onChange={e => setPhone(e.target.value)} 
                        disabled={isLoading} 
                        className="pl-9" 
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> Must include + and country code
                    </p>
                  </div>
                  <div id="recaptcha-container" className="flex justify-center my-4 overflow-hidden border rounded-md p-2 bg-card min-h-[100px]"></div>
                  <Button className="w-full" onClick={handlePhoneSignIn} disabled={isLoading || !phone}>
                    {isLoading ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : "Send Verification Code"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="otp">Verification Code</Label>
                    <Input id="otp" type="text" placeholder="123456" value={otp} onChange={e => setOtp(e.target.value)} disabled={isLoading} className="text-center text-2xl tracking-widest font-mono" maxLength={6} />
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
