import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, Bell, ClipboardList, Award, FileText, Star, CheckSquare, Users, ArrowRight, GraduationCap, Presentation, Menu, X,
} from 'lucide-react';

/** Adds `is-visible` to `.reveal` elements as they scroll into view. */
function useReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/** Counts from 0 to `to` once it scrolls into view. */
function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      if (reduce) { setValue(to); return; }
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 1200);
        setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{value}{suffix}</span>;
}

const features = [
  { icon: BookOpen, title: 'Classes', text: 'Lecturers create classes; students browse and enroll in one click.' },
  { icon: Bell, title: 'Announcements', text: 'Post updates with priority levels so nothing important gets missed.' },
  { icon: FileText, title: 'Notes', text: 'Share lecture notes and files securely with enrolled students only.' },
  { icon: ClipboardList, title: 'Assignments', text: 'Set work with due dates, collect submissions and files in one place.' },
  { icon: Award, title: 'Grades & feedback', text: 'Mark submissions and give feedback; students see it instantly.' },
  { icon: Star, title: 'Class ratings', text: 'Anonymous evaluations help lecturers see what is working.' },
  { icon: CheckSquare, title: 'To-do list', text: 'Students keep their own prioritised task list next to their classes.' },
  { icon: Users, title: 'Class roster', text: 'See who is enrolled and who has handed in their work.' },
];

const marquee = ['Enroll', 'Announce', 'Share notes', 'Set assignments', 'Submit work', 'Grade', 'Give feedback', 'Rate classes', 'Stay organised'];

export default function Landing() {
  useReveal();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { href: '#features', label: 'Features' },
    { href: '#how', label: 'How it works' },
    { href: '#roles', label: 'For you' },
  ];

  return (
    <div className="bg-white text-gray-800">
      {/* Sticky nav */}
      <header className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${scrolled ? 'bg-white/90 backdrop-blur shadow-sm' : 'bg-transparent'}`}>
        <nav className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
          <a href="#top" className="flex items-center gap-2 font-bold text-xl text-primary-700"><GraduationCap /> MyClassroom</a>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium">
            {navLinks.map((l) => <a key={l.href} href={l.href} className="text-gray-600 hover:text-primary-700 transition">{l.label}</a>)}
            <Link to="/login" className="text-gray-700 hover:text-primary-700">Sign in</Link>
            <Link to="/register" className="px-4 py-2 rounded-full bg-primary-600 text-white hover:bg-primary-700 transition">Get started</Link>
          </div>
          <button className="md:hidden p-2" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu">{menuOpen ? <X /> : <Menu />}</button>
        </nav>
        {menuOpen && (
          <div className="md:hidden bg-white border-t px-6 py-4 space-y-3 shadow">
            {navLinks.map((l) => <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)} className="block text-gray-700">{l.label}</a>)}
            <Link to="/login" className="block text-gray-700">Sign in</Link>
            <Link to="/register" className="block text-center px-4 py-2 rounded-full bg-primary-600 text-white">Get started</Link>
          </div>
        )}
      </header>

      {/* Hero */}
      <section id="top" className="relative overflow-hidden pt-32 pb-20 bg-gradient-to-b from-primary-50 to-white">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary-100 blur-3xl opacity-60 float" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="reveal inline-block px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-sm font-medium mb-6">Built for lecturers and students</p>
            <h1 className="reveal reveal-delay-1 text-4xl md:text-6xl font-extrabold leading-tight text-gray-900">Your whole class, <span className="text-primary-600">in one place.</span></h1>
            <p className="reveal reveal-delay-2 mt-6 text-lg text-gray-600 max-w-xl">Announcements, notes, assignments, grades and feedback — organised for every class you teach or take.</p>
            <div className="reveal reveal-delay-3 mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary-600 text-white font-semibold hover:bg-primary-700 transition">Create a free account <ArrowRight size={18} className="transition group-hover:translate-x-1" /></Link>
              <Link to="/login" className="px-6 py-3 rounded-full border border-gray-300 font-semibold hover:border-primary-600 hover:text-primary-700 transition">Sign in</Link>
            </div>
          </div>
          <div className="reveal reveal-delay-2 relative">
            <div className="rounded-2xl bg-white shadow-xl border p-6 space-y-4 float">
              <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700"><Bell size={18} /></div><div><p className="font-semibold">Exam moved to Friday</p><p className="text-sm text-gray-500">Algorithms · CS201 · high priority</p></div></div>
              <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700"><ClipboardList size={18} /></div><div><p className="font-semibold">Essay 1 submitted</p><p className="text-sm text-gray-500">Web Development · due Mon</p></div></div>
              <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700"><Award size={18} /></div><div><p className="font-semibold">Graded: 18/20</p><p className="text-sm text-gray-500">"Strong argument, cite more sources"</p></div></div>
            </div>
          </div>
        </div>

        <div className="relative max-w-6xl mx-auto px-6 mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[{ n: 8, s: '', l: 'tools in one app' }, { n: 2, s: '', l: 'roles: lecturer & student' }, { n: 20, s: ' MB', l: 'per uploaded file' }, { n: 24, s: '/7', l: 'access from any device' }].map((stat, i) => (
            <div key={stat.l} className={`reveal reveal-delay-${i % 4} rounded-xl bg-white/70 border p-4`}>
              <p className="text-3xl font-extrabold text-primary-700"><CountUp to={stat.n} suffix={stat.s} /></p>
              <p className="text-sm text-gray-500 mt-1">{stat.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Marquee */}
      <div className="marquee overflow-hidden border-y bg-primary-700 text-white py-4" aria-hidden>
        <div className="marquee-track gap-10 text-lg font-semibold">
          {[...marquee, ...marquee].map((word, i) => <span key={i} className="flex items-center gap-10 px-5">{word}<span className="opacity-50">•</span></span>)}
        </div>
      </div>

      {/* Features */}
      <section id="features" className="py-24">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="reveal text-3xl md:text-4xl font-bold text-center">Everything a class needs</h2>
          <p className="reveal reveal-delay-1 text-center text-gray-600 mt-4 max-w-2xl mx-auto">No more scattered WhatsApp groups and email threads. Each class gets its own space.</p>
          <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <div key={f.title} className={`reveal reveal-delay-${i % 4} group rounded-2xl border p-6 hover:-translate-y-1 hover:shadow-lg hover:border-primary-200 transition duration-300`}>
                <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center group-hover:bg-primary-600 group-hover:text-white transition"><f.icon size={22} /></div>
                <h3 className="mt-4 font-semibold text-lg">{f.title}</h3>
                <p className="mt-2 text-sm text-gray-600">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-24 bg-gray-50">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="reveal text-3xl md:text-4xl font-bold text-center">How it works</h2>
          <div className="mt-14 grid md:grid-cols-3 gap-8">
            {[
              { n: '01', t: 'Create your account', d: 'Sign up as a lecturer or a student in under a minute.' },
              { n: '02', t: 'Set up or join classes', d: 'Lecturers create classes; students browse and enroll.' },
              { n: '03', t: 'Teach, learn, track', d: 'Share notes, post updates, submit work and see grades.' },
            ].map((step, i) => (
              <div key={step.n} className={`reveal reveal-delay-${i + 1} relative rounded-2xl bg-white border p-8`}>
                <span className="text-5xl font-extrabold text-primary-100">{step.n}</span>
                <h3 className="mt-2 font-semibold text-xl">{step.t}</h3>
                <p className="mt-2 text-gray-600">{step.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="py-24">
        <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-8">
          <div className="reveal rounded-2xl border p-8 hover:shadow-lg transition">
            <Presentation className="text-primary-600" size={32} />
            <h3 className="mt-4 text-2xl font-bold">For lecturers</h3>
            <ul className="mt-4 space-y-2 text-gray-600">
              <li>• Create and manage classes</li><li>• Post announcements and notes</li><li>• Set, collect and grade assignments</li><li>• See your roster and anonymous ratings</li>
            </ul>
          </div>
          <div className="reveal reveal-delay-1 rounded-2xl border p-8 hover:shadow-lg transition">
            <GraduationCap className="text-primary-600" size={32} />
            <h3 className="mt-4 text-2xl font-bold">For students</h3>
            <ul className="mt-4 space-y-2 text-gray-600">
              <li>• Enroll in classes</li><li>• Read updates and download notes</li><li>• Submit work and track grades</li><li>• Keep a personal to-do list</li>
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-r from-primary-700 to-primary-500 text-white">
        <div className="reveal max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold">Ready to bring your class together?</h2>
          <p className="mt-4 text-primary-100">It's free. Create an account and set up your first class today.</p>
          <Link to="/register" className="mt-8 inline-flex items-center gap-2 px-8 py-3 rounded-full bg-white text-primary-700 font-semibold hover:bg-primary-50 transition">Get started <ArrowRight size={18} /></Link>
        </div>
      </section>

      <footer className="py-10 border-t">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-2 font-semibold text-primary-700"><GraduationCap size={18} /> MyClassroom</span>
          <div className="flex gap-6">{navLinks.map((l) => <a key={l.href} href={l.href} className="hover:text-primary-700">{l.label}</a>)}</div>
          <span>© {new Date().getFullYear()} MyClassroom</span>
        </div>
      </footer>
    </div>
  );
}
