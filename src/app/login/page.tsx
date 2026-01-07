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
import { useRouter, useSearchParams } from "next/navigation";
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
import { Loader, MailCheck } from "lucide-react";

const GoogleIcon = () => (
  <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039L38.802 8.94C34.336 4.996 29.606 3 24 3C12.955 3 4 11.955 4 23s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"></path>
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 11 24 11c3.059 0 5.842 1.154 7.961 3.039L3-8.802 8.94C34.336 4.996 29.606 3 24 3C16.318 3 9.656 6.656 6.306 14.691z"></path>
    <path fill="#4CAF50" d="M24 43c5.606 0 10.335-1.996 14.802-5.94l-6.918-5.338C29.411 35.896 26.863 37 24 37c-5.04 0-9.345-3.892-11.127-9.481l-6.571 4.819C9.656 36.344 16.318 43 24 43z"></path>
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.918 5.338C42.07 36.533 44 32.135 44 27c0-2.305-.322-4.522-.89-6.685C43.832 20.266 43.722 20.175 43.611 20.083z"></path>
  </svg>
);


export default function LoginPage() {
  const [isClient, setIsClient] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [confirmationResult, setConfirmationResult] =
    useState<ConfirmationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isEmailLinkSent, setIsEmailLinkSent] = useState(false);

  // We use a ref to hold the verifier instance. It's important this is not in state.
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // This effect runs once on the client to set up the page.
  useEffect(() => {
    setIsClient(true);
  }, []);

  // This effect handles the magic link sign-in flow.
  useEffect(() => {
    if (!isClient || !auth || !window.location.href.includes('apiKey')) return;

    const emailLink = window.location.href;
    if (isSignInWithEmailLink(auth, emailLink)) {
      let storedEmail = window.localStorage.getItem('emailForSignIn');
      if (!storedEmail) {
        storedEmail = window.prompt('Please provide your email for confirmation');
        if (!storedEmail) {
            toast({
                variant: 'destructive',
                title: 'Sign-in failed',
                description: 'Email address is required to complete the sign-in.'
            });
            router.push('/login');
            return;
        }
      }

      setIsLoading(true);
      signInWithEmailLink(auth, storedEmail, emailLink)
        .then(() => {
          window.localStorage.removeItem('emailForSignIn');
          // On successful sign-in, Firebase will redirect automatically via onAuthStateChanged
        })
        .catch((error) => {
          toast({
            variant: 'destructive',
            title: 'Sign In Failed',
            description: error.message,
          });
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [isClient, auth, router, toast]);

  // Redirect if user is already logged in
  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/welcome');
    }
  }, [user, isUserLoading, router]);

  // Set up the reCAPTCHA verifier once the auth service is available.
  useEffect(() => {
      if (!auth || recaptchaVerifierRef.current) return;
      // The container MUST be visible for this to work.
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
          'size': 'normal', // 'invisible' was causing issues, 'normal' is more reliable.
          'callback': () => {
              // This callback is executed when the reCAPTCHA is solved.
              // We can now proceed with phone sign-in.
          },
          'expired-callback': () => {
              toast({
                  variant: 'destructive',
                  title: 'reCAPTCHA Expired',
                  description: 'Please solve the reCAPTCHA again.',
              });
          }
      });
      // Explicitly render the reCAPTCHA widget.
      recaptchaVerifierRef.current.render();
      
      // Cleanup on unmount
      return () => {
        recaptchaVerifierRef.current?.clear();
      };
  }, [auth, toast]);


  const handleEmailSignIn = async () => {
    if (!auth) return;
    setIsLoading(true);
    const actionCodeSettings = {
      url: window.location.href, // Use the current URL
      handleCodeInApp: true,
    };

    try {
      await sendSignInLinkToEmail(auth, email, actionCodeSettings);
      window.localStorage.setItem('emailForSignIn', email);
      setIsEmailLinkSent(true);
      toast({
        title: 'Check Your Email',
        description: 'We sent you a link to sign in.',
      });
    } catch (error: any) {
      toast({
          variant: 'destructive',
          title: 'Sign In Failed',
          description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneSignIn = async () => {
    if (!auth || !recaptchaVerifierRef.current) {
        toast({
            variant: "destructive",
            title: "reCAPTCHA not ready",
            description: "Please wait a moment for the security check to load.",
        });
        return;
    }
    setIsLoading(true);
    
    try {
        const result = await signInWithPhoneNumber(auth, phone, recaptchaVerifierRef.current);
        setConfirmationResult(result);
        setIsOtpSent(true);
        toast({
            title: "Verification Code Sent",
            description: "Check your phone for the OTP.",
        });
    } catch (error: any) {
        console.error("Phone Sign-In Error:", error);
        toast({
            variant: "destructive",
            title: "Failed to send code",
            description: "Please check the phone number and solve the reCAPTCHA again.",
        });
        // Reset reCAPTCHA for the user to try again
        recaptchaVerifierRef.current.render().then(widgetId => {
            if (typeof widgetId === 'number' && (window as any).grecaptcha) {
                (window as any).grecaptcha.reset(widgetId);
            }
        });
    } finally {
        setIsLoading(false);
    }
  };

  const handleOtpSubmit = async () => {
    if (!confirmationResult) return;
    setIsLoading(true);
    try {
      await confirmationResult.confirm(otp);
      // Successful login will be handled by the onAuthStateChanged listener
      // which will trigger the redirect to /welcome.
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Invalid OTP",
        description: "The code you entered is incorrect. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!auth) return;
    setIsLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      // Successful login will be handled by the onAuthStateChanged listener
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Google Sign-In Failed",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // This shows a loader while waiting for auth state or if a magic link is being processed.
  if (isUserLoading || (isClient && window.location.href.includes('apiKey'))) {
    return (
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
            <Loader className="h-12 w-12 animate-spin text-primary" />
        </div>
    )
  }

  // If we are on the client but the user is already logged in, they will be redirected.
  // This empty state prevents the login form from flashing.
  if (!isClient || user) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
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
            <CardTitle>Welcome</CardTitle>
            <CardDescription>Sign in to continue to your community.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
           <Button variant="outline" onClick={handleGoogleSignIn} disabled={isLoading}>
            {isLoading ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <GoogleIcon />}
            Sign in with Google
          </Button>
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>
          <Tabs defaultValue="phone" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="phone" disabled={isLoading}>Phone</TabsTrigger>
              <TabsTrigger value="email" disabled={isLoading}>Email</TabsTrigger>
            </TabsList>
            <TabsContent value="email" className="pt-4">
               {isEmailLinkSent ? (
                <div className="flex flex-col items-center justify-center text-center p-4 min-h-[140px]">
                    <MailCheck className="h-12 w-12 text-green-500 mb-4" />
                    <p className="text-muted-foreground text-sm">A sign-in link has been sent. Please check your inbox and click the link to sign in.</p>
                </div>
               ) : (
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading} />
                    </div>
                    <Button onClick={handleEmailSignIn} className="w-full" disabled={isLoading || !email}>
                        {isLoading ? <Loader className="animate-spin mr-2" /> : null} Send Sign-In Link
                    </Button>
                </div>
               )}
            </TabsContent>
            <TabsContent value="phone" className="pt-4">
               {!isOtpSent ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input id="phone" type="tel" placeholder="+1 555-123-4567" value={phone} onChange={e => setPhone(e.target.value)} disabled={isLoading}/>
                    </div>
                    {/* This div is the container for the visible reCAPTCHA widget */}
                    <div id="recaptcha-container" className="flex justify-center"></div>
                    <Button className="w-full" onClick={handlePhoneSignIn} disabled={isLoading || !phone}>
                      {isLoading ? <Loader className="animate-spin mr-2" /> : null} Send Code
                    </Button>
                  </div>
              ) : (
                <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="otp">Verification Code</Label>
                      <Input id="otp" type="text" placeholder="123456" value={otp} onChange={e => setOtp(e.target.value)} disabled={isLoading} />
                    </div>
                    <Button className="w-full" onClick={handleOtpSubmit} disabled={isLoading || !otp}>
                      {isLoading ? <Loader className="animate-spin mr-2" /> : null} Verify & Sign In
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

    