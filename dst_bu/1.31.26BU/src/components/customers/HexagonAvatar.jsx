import React from "react";

const avatarColors = [
  '#047857', // dark green
  '#0891B2', // blue-green
  '#F97316', // orange
  '#EC4899', // pink
  '#3B82F6', // light blue
  '#9333EA', // purple
  '#EA580C', // orange-brown
  '#DC2626', // red
  '#7C3AED', // violet
  '#059669', // emerald
];

export default function HexagonAvatar({ name, size = 48 }) {
  const getInitials = (name) => {
    if (!name) return 'NA';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getColorForName = (name) => {
    if (!name) return avatarColors[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return avatarColors[Math.abs(hash) % avatarColors.length];
  };

  const initials = getInitials(name);
  const backgroundColor = getColorForName(name);

  return (
    <div 
      className="flex items-center justify-center font-bold text-white"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor,
        clipPath: 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)',
        fontSize: `${size * 0.35}px`,
      }}
    >
      {initials}
    </div>
  );
}