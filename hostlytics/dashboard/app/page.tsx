import Link from 'next/link';
import { ArrowRight, BarChart2, ShieldCheck, Zap } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <nav className="flex justify-between items-center px-8 py-6 max-w-7xl mx-auto">
        <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
          Hostlytics
        </div>
        <div className="space-x-8 text-sm font-medium text-gray-600">
          <Link href="#features" className="hover:text-gray-900 transition">Features</Link>
          <Link href="#pricing" className="hover:text-gray-900 transition">Pricing</Link>
          <Link href="/dashboard" className="px-5 py-2.5 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition">
            Go to Dashboard
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-20 pb-32">
        {/* Hero */}
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-6xl font-extrabold tracking-tight mb-6 leading-tight">
            Stop Overpaying for <br />
            <span className="text-indigo-600">Hosting & Domains</span>
          </h1>
          <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
            Track prices in real-time. Get AI-powered "Buy" or "Wait" recommendations.
            Save hundreds on your digital infrastructure.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-full font-semibold hover:bg-indigo-700 hover:scale-105 transition transform shadow-lg shadow-indigo-200">
              Launch App <ArrowRight size={20} />
            </Link>
            <button className="px-8 py-4 bg-white text-gray-700 border border-gray-200 rounded-full font-semibold hover:bg-gray-50 transition">
              Download Extension
            </button>
          </div>
        </div>

        {/* Features Grid */}
        <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-32">
          <FeatureCard
            icon={<Zap className="text-yellow-500" size={32} />}
            title="Real-time Tracking"
            desc="Instantly detect price changes on GoDaddy, Hostinger, and more."
          />
          <FeatureCard
            icon={<BarChart2 className="text-blue-500" size={32} />}
            title="Price History"
            desc="Visualize price trends over time to identify sale cycles."
          />
          <FeatureCard
            icon={<ShieldCheck className="text-green-500" size={32} />}
            title="Smart Alerts"
            desc="Get notified when prices drop below your target threshold."
          />
        </div>
      </main>

      <footer className="bg-white border-t border-gray-100 py-12 text-center text-gray-500 text-sm">
        © 2026 Hostlytics Inc. All rights reserved.
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="p-8 bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
      <div className="mb-4 bg-gray-50 w-16 h-16 rounded-xl flex items-center justify-center">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-3">{title}</h3>
      <p className="text-gray-600 leading-relaxed">{desc}</p>
    </div>
  );
}
