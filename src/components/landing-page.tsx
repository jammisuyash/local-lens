'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from './ui/button';
import {
  ShieldCheck,
  MapPin,
  Users,
  HeartHandshake,
  ArrowRight,
} from 'lucide-react';
import { Logo } from './icons';

const features = [
  {
    icon: <MapPin className="h-8 w-8 text-primary" />,
    title: 'Discover Local Issues',
    description: 'See what’s happening in your area, from potholes to park cleanups.',
  },
  {
    icon: <ShieldCheck className="h-8 w-8 text-primary" />,
    title: 'AI-Powered Urgency',
    description: 'Our AI helps prioritize the most critical issues so they get attention faster.',
  },
  {
    icon: <Users className="h-8 w-8 text-primary" />,
    title: 'Build Community',
    description: 'Connect with neighbors, upvote important posts, and see real-time progress.',
  },
  {
    icon: <HeartHandshake className="h-8 w-8 text-primary" />,
    title: 'Volunteer & Help Out',
    description: 'Join teams or simply lend a hand to resolve issues and make a tangible impact.',
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-[calc(100vh-56px)]">
      <main className="flex-1">
        {/* Hero Section */}
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tighter font-headline sm:text-5xl xl:text-6xl/none">
                    Connecting Communities, One Post at a Time
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    LocalLens is your window into the neighborhood. Report
                    issues, discover events, and collaborate with neighbors to
                    make your community a better place.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                  <Button asChild size="lg">
                    <Link href="/login">
                      Get Started <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                </div>
              </div>
              <Image
                src="https://picsum.photos/seed/locallens-hero/1200/800"
                width="1200"
                height="800"
                alt="Hero"
                data-ai-hint="community people working"
                className="mx-auto aspect-video overflow-hidden rounded-xl object-cover sm:w-full lg:order-last"
              />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="w-full py-12 md:py-24 lg:py-32 bg-muted">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-secondary px-3 py-1 text-sm">
                  Key Features
                </div>
                <h2 className="text-3xl font-bold tracking-tighter font-headline sm:text-5xl">
                  Everything You Need to Make a Difference
                </h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  From reporting a problem to organizing a volunteer event,
                  LocalLens provides the tools to improve your community.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 sm:grid-cols-2 md:gap-12 lg:max-w-none lg:grid-cols-4 mt-12">
              {features.map((feature) => (
                <div key={feature.title} className="grid gap-4 p-4 rounded-lg bg-card shadow-sm hover:shadow-lg transition-shadow">
                  {feature.icon}
                  <div className="grid gap-1">
                    <h3 className="text-lg font-bold">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="w-full py-12 md:py-24 lg:py-32">
          <div className="container grid items-center justify-center gap-4 px-4 text-center md:px-6">
            <div className="space-y-3">
              <h2 className="text-3xl font-bold tracking-tighter font-headline md:text-4xl/tight">
                Ready to Improve Your Neighborhood?
              </h2>
              <p className="mx-auto max-w-[600px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                Create an account today and join a growing network of neighbors
                working together for a better community.
              </p>
            </div>
            <div className="mx-auto w-full max-w-sm space-y-2">
              <Button asChild size="lg">
                <Link href="/login">Join the Community</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t">
        <div className="flex items-center gap-2">
          <Logo className="h-6 w-6" />
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} LocalLens. All rights reserved.
          </p>
        </div>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link
            href="#features"
            className="text-xs hover:underline underline-offset-4"
          >
            Features
          </Link>
          <Link
            href="/login"
            className="text-xs hover:underline underline-offset-4"
          >
            Sign In
          </Link>
        </nav>
      </footer>
    </div>
  );
}
