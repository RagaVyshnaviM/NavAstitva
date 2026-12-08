import React from 'react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, 
  PolarRadiusAxis, ResponsiveContainer, Tooltip 
} from 'recharts';
import { TrustScore } from '../../types';

interface TrustScoreRadarProps {
  trustScore: TrustScore;
}

export const TrustScoreRadar: React.FC<TrustScoreRadarProps> = ({ trustScore }) => {
  const data = [
    { subject: 'AI Assessment (25%)', score: (trustScore.assessment_score / 25) * 100, fullMark: 100 },
    { subject: 'Verified Proof (20%)', score: (trustScore.evidence_score / 20) * 100, fullMark: 100 },
    { subject: 'Work History (20%)', score: (trustScore.work_history_score / 20) * 100, fullMark: 100 },
    { subject: 'Peer Vouch (10%)', score: (trustScore.peer_score / 10) * 100, fullMark: 100 },
    { subject: 'Ratings (15%)', score: (trustScore.rating_score / 15) * 100, fullMark: 100 },
    { subject: 'Profile (10%)', score: (trustScore.profile_completion_score / 10) * 100, fullMark: 100 },
  ];

  return (
    <div className="w-full h-64 sm:h-72">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="75%" data={data}>
          <PolarGrid stroke="#e2e8f0" strokeDasharray="3 3" />
          <PolarAngleAxis 
            dataKey="subject" 
            tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} 
          />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} stroke="#cbd5e1" />
          <Radar
            name="Trust Factor Proficiency"
            dataKey="score"
            stroke="#15803d"
            fill="#22c55e"
            fillOpacity={0.45}
          />
          <Tooltip 
            formatter={(value: any) => [`${Math.round(value)}%`, 'Proficiency']}
            contentStyle={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};
