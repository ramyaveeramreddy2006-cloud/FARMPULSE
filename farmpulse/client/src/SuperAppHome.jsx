import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Mic, MapPin, ShoppingCart, User, Home, Store, LayoutGrid, Package, ChevronDown } from 'lucide-react';

const SECTIONS = [
  {
    title: 'Fresh Produce & Farm Inputs',
    items: [
      { label: 'Vegetables', to: '/catalog?tab=vegetables', emoji: '🥦', bg: '#ecfdf5' },
      { label: 'Fruits', to: '/catalog?tab=fruits', emoji: '🍎', bg: '#fef2f2' },
      { label: 'Seeds & Inputs', to: '/inputs', emoji: '🌱', bg: '#f0fdf4' },
      { label: 'Fertilizers', to: '/inputs', emoji: '🧪', bg: '#eff6ff' },
      { label: 'AI Crop Doctor', to: '/crop-doctor', emoji: '🩺', bg: '#fef3c7' },
      { label: 'Soil Analyzer', to: '/soil-analyzer', emoji: '🔬', bg: '#f3e8ff' },
      { label: 'Farm Planner', to: '/farm-planner', emoji: '🗓️', bg: '#dcfce7' },
      { label: 'Live Weather', to: '/weather', emoji: '🌦️', bg: '#e0f2fe' }
    ]
  },
  {
    title: 'Smart Mandi & Supply Chain',
    items: [
      { label: 'Mandi Predictor', to: '/mandi-intel', emoji: '📈', bg: '#ecfdf5' },
      { label: 'Marketplace', to: '/marketplace', emoji: '🛒', bg: '#fff7ed' },
      { label: 'Cold Storage', to: '/cold-storage', emoji: '❄️', bg: '#e0f2fe' },
      { label: 'Smart Logistics', to: '/smart-logistics', emoji: '🚚', bg: '#fef9c3' },
      { label: 'Order Tracking', to: '/tracking', emoji: '📦', bg: '#ede9fe' },
      { label: 'QR Traceability', to: '/trace', emoji: '🔍', bg: '#dcfce7' },
      { label: 'Profit Calc', to: '/profit-calculator', emoji: '💰', bg: '#fef3c7' },
      { label: 'IoT Simulator', to: '/iot-simulator', emoji: '📡', bg: '#f1f5f9' }
    ]
  },
  {
    title: 'Voice, Officer & Farmer Services',
    items: [
      { label: 'Voice Assistant', to: '/voice-assistant', emoji: '🎙️', bg: '#f3e8ff' },
      { label: 'Officer Monitor', to: '/officer-monitoring', emoji: '🏛️', bg: '#e0f2fe' },
      { label: 'Offline Sync', to: '/offline-sync', emoji: '📶', bg: '#dcfce7' },
      { label: 'Govt Schemes', to: '/schemes', emoji: '📜', bg: '#fff7ed' },
      { label: 'Rentals & FPO', to: '/services', emoji: '🚜', bg: '#f0fdf4' },
      { label: 'Bulk Auctions', to: '/supply-pro', emoji: '🔨', bg: '#fef2f2' },
      { label: 'Dashboard', to: '/dashboard', emoji: '📊', bg: '#e0e7ff' },
      { label: '108 Help', to: '/emergency', emoji: '🚨', bg: '#fee2e2' }
    ]
  }
];

export function SuperAppHome({ user, t, cartCount = 0 }) {
  const nav = useNavigate();
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState(user?.district || 'Hyderabad');

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SECTIONS;
    return SECTIONS.map(sec => ({
      ...sec,
      items: sec.items.filter(it => it.label.toLowerCase().includes(q))
    })).filter(sec => sec.items.length > 0);
  }, [query]);

  const startVoiceSearch = () => {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) return;
    const rec = new Speech();
    rec.lang = 'en-IN';
    rec.onresult = e => {
      const txt = e.results?.[0]?.[0]?.transcript || '';
      if (txt) setQuery(txt);
    };
    rec.start();
  };

  return (
    <div style={{ paddingBottom: '86px' }}>
      {/* Blinkit-style Top Header */}
      <div style={{
        background: 'linear-gradient(135deg, #fde047 0%, #bef264 55%, #86efac 100%)',
        borderRadius: '20px',
        padding: '18px 18px 16px',
        marginBottom: '18px',
        boxShadow: '0 8px 24px rgba(15, 56, 34, 0.12)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#14532d' }}>FarmPulse Express</div>
            <div style={{ fontSize: '26px', fontWeight: 900, color: '#0f3822', lineHeight: 1.15 }}>
              {t?.welcome ? t.welcome.replace('Welcome to ', '') : 'FarmPulse'} Super App
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '4px', fontSize: '13px', fontWeight: 700, color: '#14532d', cursor: 'pointer' }}>
              <MapPin size={14} />
              <select
                value={district}
                onChange={e => setDistrict(e.target.value)}
                style={{ border: 'none', background: 'transparent', fontWeight: 800, color: '#0f3822', padding: 0, cursor: 'pointer', outline: 'none' }}
              >
                {['Hyderabad', 'Rangareddy', 'Warangal', 'Nalgonda', 'Karimnagar', 'Nizamabad', 'Khammam', 'Suryapet'].map(d => (
                  <option key={d} value={d}>{d} · Telangana</option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Link
              to="/cart"
              style={{ background: '#ffffff', color: '#0f3822', borderRadius: '999px', padding: '8px 12px', display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 800, textDecoration: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
            >
              <ShoppingCart size={16} />
              <span>{cartCount}</span>
            </Link>
            <Link
              to={user ? '/accounts' : '/login'}
              style={{ background: '#ffffff', color: '#0f3822', borderRadius: '999px', width: '38px', height: '38px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
              aria-label="Account"
            >
              <User size={18} />
            </Link>
          </div>
        </div>

        {/* Rounded Search Bar with Voice Mic */}
        <form
          onSubmit={e => { e.preventDefault(); if (query.trim()) nav('/catalog'); }}
          style={{
            marginTop: '14px',
            background: '#ffffff',
            borderRadius: '14px',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
          }}
        >
          <Search size={18} color="#4b5563" />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder='Search "tomato", "crop doctor", "mandi", "soil"...'
            style={{ border: 'none', outline: 'none', flex: 1, fontSize: '14px', background: 'transparent', padding: 0, boxShadow: 'none' }}
          />
          <button
            type="button"
            onClick={startVoiceSearch}
            title="Voice Search"
            style={{ border: 'none', background: '#f0fdf4', borderRadius: '999px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#12834d' }}
          >
            <Mic size={16} />
          </button>
        </form>
      </div>

      {/* Category Tile Grids (4 columns desktop / responsive mobile) */}
      {filteredSections.map(sec => (
        <section key={sec.title} style={{ marginBottom: '22px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#0f3822', margin: '0 0 12px 2px' }}>{sec.title}</h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))',
            gap: '12px'
          }}>
            {sec.items.map(it => (
              <Link
                key={it.label}
                to={it.to}
                style={{
                  textDecoration: 'none',
                  color: '#111827',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: '7px'
                }}
              >
                <div style={{
                  width: '100%',
                  aspectRatio: '1 / 1',
                  background: it.bg,
                  borderRadius: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '38px',
                  boxShadow: '0 3px 10px rgba(15, 56, 34, 0.06)',
                  border: '1px solid rgba(15, 56, 34, 0.06)'
                }}>
                  {it.emoji}
                </div>
                <span style={{ fontSize: '12.5px', fontWeight: 700, lineHeight: 1.25, color: '#1f2937' }}>{it.label}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function FloatingBottomNav({ pathname, cartCount = 0 }) {
  const tabs = [
    { to: '/', label: 'Home', Icon: Home },
    { to: '/marketplace', label: 'Market', Icon: Store },
    { to: '/catalog', label: 'Categories', Icon: LayoutGrid },
    { to: '/orders', label: 'Orders', Icon: Package },
    { to: '/cart', label: `Cart${cartCount ? ` (${cartCount})` : ''}`, Icon: ShoppingCart }
  ];
  return (
    <nav
      aria-label="App quick navigation"
      style={{
        position: 'fixed',
        bottom: '12px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 60,
        background: 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(10px)',
        border: '1px solid #e5e7eb',
        borderRadius: '999px',
        padding: '6px 10px',
        display: 'flex',
        gap: '4px',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.14)',
        maxWidth: '94vw'
      }}
    >
      {tabs.map(({ to, label, Icon }) => {
        const active = pathname === to;
        return (
          <Link
            key={to}
            to={to}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6px 13px',
              borderRadius: '999px',
              textDecoration: 'none',
              fontSize: '10.5px',
              fontWeight: active ? 800 : 600,
              color: active ? '#0f3822' : '#4b5563',
              background: active ? '#dcfce7' : 'transparent',
              whiteSpace: 'nowrap'
            }}
          >
            <Icon size={18} />
            <span style={{ marginTop: '2px' }}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
