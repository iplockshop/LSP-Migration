import React, { useState, useRef } from 'react';
import { LineChart, Line, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, CreditCard, Calendar } from 'lucide-react';

/**
 * MetricCarousel - Mobile-only horizontal swipeable metric cards
 * Shows key dashboard metrics with sparkline trend graphs
 */
export default function MetricCarousel({ metrics = {} }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef(null);

  const cards = [
    {
      id: 'month',
      title: 'This Month',
      value: metrics.monthPaid || 0,
      icon: Calendar,
      color: '#D4AF37',
      trend: 'up',
      data: metrics.monthTrend || generateMockData('up')
    },
    {
      id: 'year',
      title: 'This Year',
      value: metrics.yearPaid || 0,
      icon: DollarSign,
      color: '#0B1F3F',
      trend: 'up',
      data: metrics.yearTrend || generateMockData('up')
    },
    {
      id: 'payment',
      title: 'Payments',
      value: Object.values(metrics.paymentBreakdown || {}).reduce((a, b) => a + b, 0),
      icon: CreditCard,
      color: '#2C3E50',
      trend: 'stable',
      data: metrics.paymentTrend || generateMockData('stable')
    }
  ];

  const handleScroll = () => {
    if (scrollRef.current) {
      const scrollLeft = scrollRef.current.scrollLeft;
      const cardWidth = scrollRef.current.offsetWidth;
      const newIndex = Math.round(scrollLeft / cardWidth);
      setActiveIndex(newIndex);
    }
  };

  const formatValue = (value) => {
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}k`;
    }
    return `$${value.toFixed(0)}`;
  };

  return (
    <div className="md:hidden w-full">
      {/* Carousel Container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide gap-3 px-4 pb-2"
        style={{ scrollSnapType: 'x mandatory' }}
      >
        {cards.map((card) => {
          const Icon = card.icon;
          const isPositive = card.trend === 'up';
          const TrendIcon = isPositive ? TrendingUp : TrendingDown;

          return (
            <div
              key={card.id}
              className="flex-shrink-0 w-[85vw] max-w-[320px] snap-center bg-white rounded-2xl p-4 shadow-sm border border-gray-100"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${card.color}15` }}
                  >
                    <Icon className="w-4 h-4" style={{ color: card.color }} strokeWidth={2.5} />
                  </div>
                  <span className="text-xs font-medium text-gray-500">{card.title}</span>
                </div>
                <TrendIcon
                  className={`w-4 h-4 ${isPositive ? 'text-green-500' : 'text-red-500'}`}
                  strokeWidth={2}
                />
              </div>

              <div className="flex items-end justify-between mb-2">
                <p className="text-2xl font-bold" style={{ color: '#1A2332' }}>
                  {formatValue(card.value)}
                </p>
              </div>

              {/* Sparkline */}
              <div className="h-12 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={card.data}>
                    <defs>
                      <linearGradient id={`gradient-${card.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={card.color}
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="95%"
                          stopColor={card.color}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={card.color}
                      strokeWidth={2}
                      fillOpacity={1}
                      fill={`url(#gradient-${card.id})`}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Dots */}
      <div className="flex justify-center gap-2 mt-2">
        {cards.map((_, index) => (
          <button
            key={index}
            onClick={() => {
              if (scrollRef.current) {
                const cardWidth = scrollRef.current.offsetWidth;
                scrollRef.current.scrollTo({
                  left: index * cardWidth,
                  behavior: 'smooth'
                });
              }
            }}
            className={`w-2 h-2 rounded-full transition-all ${
              activeIndex === index ? 'w-6' : 'bg-gray-300'
            }`}
            style={{
              backgroundColor: activeIndex === index ? '#D4AF37' : '#D1D5DB'
            }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Generate mock sparkline data for demo
 */
function generateMockData(trend = 'up') {
  const base = trend === 'up' ? 1000 : 5000;
  const data = [];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  
  for (let i = 0; i < 6; i++) {
    const variance = Math.random() * 0.2 - 0.1;
    const trendFactor = trend === 'up' ? 1.1 : trend === 'down' ? 0.9 : 1;
    const value = base * Math.pow(trendFactor, i) * (1 + variance);
    data.push({
      month: months[i],
      value: Math.round(value)
    });
  }
  
  return data;
}
