import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { Toaster } from "@/components/ui/toaster";
import React from "react";

export default function Layout({children} : Readonly<{children: React.ReactNode}>) {
    return (
        // The navbar used to sit *inside* <main>, so "skip to main content"
        // had nowhere meaningful to land and the landmark included the site
        // chrome. <main> now wraps only the page itself.
        <div className="font-work-sans min-h-dvh flex flex-col">
            <a href="#main-content" className="skip-link">
                Skip to main content
            </a>
            <Navbar />
            {/* tabIndex -1 lets the skip link move focus here, not just scroll. */}
            <main id="main-content" tabIndex={-1} className="outline-none">
                {children}
            </main>
            <Footer />
            <Toaster />
        </div>
    )
}
