"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-16">
      <div className="max-w-2xl w-full text-center">
        <h1 className="text-4xl font-bold text-foreground mb-6">
          Event Management
        </h1>

        <p className="text-muted-foreground text-lg mb-4 leading-relaxed">
          Discover upcoming events tailored to your interests. Browse a curated
          list of conferences, workshops, and social gatherings happening near
          you.
        </p>

        <p className="text-muted-foreground text-lg mb-4 leading-relaxed">
          Register and book tickets seamlessly. Secure your spot with a few
          clicks and receive instant confirmation with all the details you need.
        </p>

        <p className="text-muted-foreground text-lg mb-8 leading-relaxed">
          Organizers can create and manage events from a dedicated dashboard.
          Track registrations, communicate with attendees, and analyze event
          performance.
        </p>

        <Link href="/events">
          <Button size="lg" className="w-full sm:w-auto">
            View events
          </Button>
        </Link>
      </div>
    </div>
  );
}
